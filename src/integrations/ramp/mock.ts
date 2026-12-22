import type { RampApprovalDecision, RampClient, RampTransaction } from "./client";

export interface RampMock extends RampClient {
  /** The decisions that the mock received, one for each idempotency key. */
  decisions(): RampApprovalDecision[];
}

const seed: readonly RampTransaction[] = [
  {
    id: "txn_mock_001",
    amountCents: 12_500,
    currency: "USD",
    merchantName: "Figma",
    cardHolderEmail: "requester@example.com",
    state: "CLEARED",
    userTransactionTime: "2026-12-01T15:00:00Z",
  },
  {
    id: "txn_mock_002",
    amountCents: 640_000,
    currency: "USD",
    merchantName: "Delta Air Lines",
    cardHolderEmail: "requester@example.com",
    state: "PENDING",
    userTransactionTime: "2026-12-10T09:30:00Z",
  },
  {
    id: "txn_mock_003",
    amountCents: 8_900,
    currency: "USD",
    merchantName: "Uber",
    cardHolderEmail: "approver@example.com",
    state: "DECLINED",
    userTransactionTime: "2026-12-12T22:10:00Z",
  },
];

// In-memory mock. INTEGRATIONS_MODE=mock selects it. It does not call the network.
export function createRampMock(): RampMock {
  const transactions = seed.map((t) => ({ ...t }));
  const decisions = new Map<string, RampApprovalDecision>();
  return {
    async ping() {
      return true;
    },
    async listTransactions(filter = {}) {
      return transactions.filter((t) => !filter.state || t.state === filter.state);
    },
    async getTransaction(id) {
      return transactions.find((t) => t.id === id) ?? null;
    },
    async sendApprovalDecision(input, idempotencyKey) {
      if (!decisions.has(idempotencyKey)) decisions.set(idempotencyKey, { ...input });
    },
    decisions() {
      return [...decisions.values()];
    },
  };
}
