import { describe, expect, test } from "bun:test";
import {
  memoryIdempotencyStore,
  processWebhook,
  runStep,
  signHmac,
  type WebhookSubscription,
} from "@/platform/integrations";
import type { Integration } from "@/platform/integrations/types";
import { createRampClient, type RampClient } from "./client";
import { createRampMock } from "./mock";
import { sendApprovalDecisionStep } from "./steps";
import {
  EXTERNAL_APPROVAL_REQUESTED,
  parseExternalApprovalRequest,
  RAMP_SIGNATURE_HEADER,
  rampWebhook,
} from "./webhook";

const approvalEvent = (id: string, data: Record<string, unknown> = {}) =>
  JSON.stringify({
    id,
    type: EXTERNAL_APPROVAL_REQUESTED,
    data: {
      request_id: "req_42",
      title: "Conference tickets",
      amount_cents: 120_000,
      currency: "USD",
      requester_email: "requester@example.com",
      ...data,
    },
  });

const signed = (body: string) =>
  new Headers({ [RAMP_SIGNATURE_HEADER]: signHmac(rampWebhook.secret(), body) });

function mockIntegration(client: RampClient): Integration<RampClient> {
  return {
    id: "ramp",
    name: "Ramp",
    mode: "mock",
    client,
    webhook: rampWebhook,
    healthCheck: async () => true,
  };
}

describe("ramp mock", () => {
  test("lists and filters transactions", async () => {
    const mock = createRampMock();
    expect((await mock.listTransactions()).length).toBe(3);
    expect((await mock.listTransactions({ state: "PENDING" })).map((t) => t.id)).toEqual([
      "txn_mock_002",
    ]);
    expect(await mock.getTransaction("txn_mock_001")).toMatchObject({ merchantName: "Figma" });
    expect(await mock.getTransaction("missing")).toBeNull();
  });

  test("records one decision for each idempotency key", async () => {
    const mock = createRampMock();
    const d = { requestId: "req_1", decision: "approve" as const, decidedBy: "a@example.com" };
    await mock.sendApprovalDecision(d, "k1");
    await mock.sendApprovalDecision({ ...d, decision: "reject" }, "k1");
    expect(mock.decisions()).toEqual([d]);
  });
});

describe("ramp live client", () => {
  test("sends the token and maps transactions", async () => {
    const calls: Request[] = [];
    const fakeFetch = (async (url: string, init: RequestInit) => {
      calls.push(new Request(url, init));
      return Response.json({
        data: [
          {
            id: "t1",
            amount: 12.34,
            currency_code: "USD",
            merchant_name: "Acme",
            card_holder: { email: "x@example.com" },
            state: "CLEARED",
            user_transaction_time: "2026-12-01T00:00:00Z",
          },
        ],
      });
    }) as unknown as typeof fetch;
    const client = createRampClient({
      baseUrl: "https://ramp.test",
      token: "tok",
      fetch: fakeFetch,
    });
    const txns = await client.listTransactions({ state: "CLEARED" });
    expect(txns[0]).toMatchObject({
      id: "t1",
      amountCents: 1234,
      cardHolderEmail: "x@example.com",
    });
    expect(calls[0]?.url).toBe("https://ramp.test/transactions?state=CLEARED");
    expect(calls[0]?.headers.get("authorization")).toBe("Bearer tok");
  });

  test("sends a decision with the idempotency key", async () => {
    const calls: Request[] = [];
    const fakeFetch = (async (url: string, init: RequestInit) => {
      calls.push(new Request(url, init));
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    const client = createRampClient({
      baseUrl: "https://ramp.test",
      token: "tok",
      fetch: fakeFetch,
    });
    await client.sendApprovalDecision(
      { requestId: "req_1", decision: "reject", decidedBy: "a@example.com" },
      "key-1",
    );
    expect(calls[0]?.method).toBe("POST");
    expect(calls[0]?.headers.get("idempotency-key")).toBe("key-1");
    expect(await calls[0]?.json()).toMatchObject({ decision: "REJECTED" });
  });

  test("ping returns false when the token is not set", async () => {
    const saved = process.env.RAMP_API_TOKEN;
    delete process.env.RAMP_API_TOKEN;
    expect(await createRampClient({ baseUrl: "https://ramp.test" }).ping()).toBe(false);
    if (saved) process.env.RAMP_API_TOKEN = saved;
  });
});

describe("ramp webhook", () => {
  test("rejects an external approval request with a bad payload", async () => {
    const body = approvalEvent("evt_bad", { amount_cents: -1 });
    const res = await processWebhook(
      mockIntegration(createRampMock()),
      body,
      signed(body),
      [],
      memoryIdempotencyStore(),
    );
    expect(res.status).toBe(400);
  });

  test("an external approval request leads to one decision in the Ramp mock", async () => {
    const mock = createRampMock();
    const integration = mockIntegration(mock);
    const store = memoryIdempotencyStore();
    // This subscriber has the role of the review feature. It decides at once.
    const reviewer: WebhookSubscription = {
      integration: "ramp",
      event: EXTERNAL_APPROVAL_REQUESTED,
      async handle(event) {
        const request = parseExternalApprovalRequest(event.payload);
        await runStep(
          sendApprovalDecisionStep(mock),
          { requestId: request.request_id, decision: "approve", decidedBy: "approver@example.com" },
          { integration: "ramp", idempotencyKey: `${event.id}:decision` },
        );
      },
    };
    const body = approvalEvent("evt_flow_1");
    expect((await processWebhook(integration, body, signed(body), [reviewer], store)).status).toBe(
      200,
    );
    await processWebhook(integration, body, signed(body), [reviewer], store);
    expect(mock.decisions()).toEqual([
      { requestId: "req_42", decision: "approve", decidedBy: "approver@example.com" },
    ]);
  });
});
