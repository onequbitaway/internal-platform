// Typed client for the Ramp API. Features must call this client. Features must not call the API.
// Mock mode replaces this client with mock.ts. Live mode is not tested yet.
// Do a check of the paths against the Ramp developer API before you use live mode.

export type RampTransactionState = "PENDING" | "CLEARED" | "DECLINED";

export interface RampTransaction {
  id: string;
  amountCents: number;
  currency: string;
  merchantName: string;
  cardHolderEmail: string;
  state: RampTransactionState;
  userTransactionTime: string;
}

export type RampDecision = "approve" | "reject";

export interface RampApprovalDecision {
  /** The ID of the external approval request that Ramp sent. */
  requestId: string;
  decision: RampDecision;
  /** Email of the human who made the decision. */
  decidedBy: string;
  comment?: string;
}

export interface RampClient {
  ping(): Promise<boolean>;
  listTransactions(filter?: { state?: RampTransactionState }): Promise<RampTransaction[]>;
  getTransaction(id: string): Promise<RampTransaction | null>;
  /** Send an approve or reject decision back to Ramp. Ramp drops a second call with the same key. */
  sendApprovalDecision(input: RampApprovalDecision, idempotencyKey: string): Promise<void>;
}

export interface RampClientOptions {
  baseUrl?: string;
  token?: string;
  fetch?: typeof fetch;
}

interface RampApiTransaction {
  id: string;
  amount: number;
  currency_code: string;
  merchant_name: string;
  card_holder: { email: string };
  state: RampTransactionState;
  user_transaction_time: string;
}

function toTransaction(t: RampApiTransaction): RampTransaction {
  return {
    id: t.id,
    amountCents: Math.round(t.amount * 100),
    currency: t.currency_code,
    merchantName: t.merchant_name,
    cardHolderEmail: t.card_holder.email,
    state: t.state,
    userTransactionTime: t.user_transaction_time,
  };
}

export function createRampClient(options: RampClientOptions = {}): RampClient {
  const baseUrl =
    options.baseUrl ?? process.env.RAMP_API_URL ?? "https://api.ramp.com/developer/v1";
  const doFetch = options.fetch ?? fetch;

  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    const token = options.token ?? process.env.RAMP_API_TOKEN;
    if (!token) throw new Error("RAMP_API_TOKEN is not set");
    const headers = new Headers(init.headers);
    headers.set("authorization", `Bearer ${token}`);
    headers.set("accept", "application/json");
    const res = await doFetch(`${baseUrl}${path}`, { ...init, headers });
    if (!res.ok && res.status !== 404) throw new Error(`Ramp API ${path}: HTTP ${res.status}`);
    return res;
  }

  return {
    async ping() {
      try {
        return (await call("/transactions?page_size=1")).ok;
      } catch {
        return false;
      }
    },
    async listTransactions(filter = {}) {
      const query = filter.state ? `?state=${encodeURIComponent(filter.state)}` : "";
      const body = (await (await call(`/transactions${query}`)).json()) as {
        data: RampApiTransaction[];
      };
      return body.data.map(toTransaction);
    },
    async getTransaction(id) {
      const res = await call(`/transactions/${encodeURIComponent(id)}`);
      if (res.status === 404) return null;
      return toTransaction((await res.json()) as RampApiTransaction);
    },
    async sendApprovalDecision(input, idempotencyKey) {
      await call(`/external-approvals/${encodeURIComponent(input.requestId)}/decision`, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({
          decision: input.decision === "approve" ? "APPROVED" : "REJECTED",
          decided_by: input.decidedBy,
          comment: input.comment,
        }),
      });
    },
  };
}
