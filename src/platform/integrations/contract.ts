import { describe, expect, test } from "bun:test";
import { signHmac } from "./hmac";
import { memoryIdempotencyStore } from "./idempotency";
import type { Integration } from "./types";
import { processWebhook, type WebhookSubscription } from "./webhooks";

export interface ContractFixtures {
  /** A valid raw webhook body. Leave it out if the integration has no webhook. */
  webhookBody?: string;
}

/** The shared contract test suite. Every integration calls it from its own contract.test.ts. */
export function runIntegrationContract(create: () => Integration, fixtures: ContractFixtures = {}) {
  const integration = create();

  describe(`integration contract: ${integration.id}`, () => {
    test("has a lowercase ID and a name", () => {
      expect(integration.id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(integration.name.length).toBeGreaterThan(0);
    });

    test("uses mock mode when INTEGRATIONS_MODE is not live", () => {
      if (process.env.INTEGRATIONS_MODE !== "live") expect(integration.mode).toBe("mock");
    });

    test("health check passes in mock mode", async () => {
      if (integration.mode === "mock") expect(await integration.healthCheck()).toBe(true);
    });

    const webhook = integration.webhook;
    const body = fixtures.webhookBody;
    if (!webhook || !body) return;

    const signed = () =>
      new Headers({ [webhook.signatureHeader]: signHmac(webhook.secret(), body) });

    test("webhook: accepts a correct signature and sends the event to subscribers", async () => {
      const received: string[] = [];
      const sub: WebhookSubscription = {
        integration: integration.id,
        event: "*",
        handle: async (e) => void received.push(e.id),
      };
      const res = await processWebhook(
        integration,
        body,
        signed(),
        [sub],
        memoryIdempotencyStore(),
      );
      expect(res.status).toBe(200);
      expect(received).toHaveLength(1);
    });

    test("webhook: rejects a bad signature", async () => {
      const headers = new Headers({ [webhook.signatureHeader]: "00".repeat(32) });
      const res = await processWebhook(integration, body, headers, [], memoryIdempotencyStore());
      expect(res.status).toBe(401);
    });

    test("webhook: a duplicate event is not processed again", async () => {
      const store = memoryIdempotencyStore();
      let calls = 0;
      const sub: WebhookSubscription = {
        integration: integration.id,
        event: "*",
        handle: async () => void calls++,
      };
      await processWebhook(integration, body, signed(), [sub], store);
      const second = await processWebhook(integration, body, signed(), [sub], store);
      expect(second.body).toEqual({ ok: true, duplicate: true });
      expect(calls).toBe(1);
    });

    test("webhook: a retry is processed after a subscriber fails", async () => {
      const store = memoryIdempotencyStore();
      let calls = 0;
      const sub: WebhookSubscription = {
        integration: integration.id,
        event: "*",
        handle: async () => {
          calls++;
          if (calls === 1) throw new Error("subscriber down");
        },
      };
      const first = await processWebhook(integration, body, signed(), [sub], store);
      expect(first.status).toBe(500);
      const retry = await processWebhook(integration, body, signed(), [sub], store);
      expect(retry.body).toEqual({ ok: true, duplicate: false });
      expect(calls).toBe(2);
    });
  });
}
