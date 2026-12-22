import { verifyHmac } from "./hmac";
import type { IdempotencyStore } from "./idempotency";
import type { Integration, WebhookEvent } from "./types";

export interface WebhookSubscription {
  integration: string;
  /** Event type, or "*" for all events. */
  event: string;
  handle(event: WebhookEvent): Promise<void>;
}

export type WebhookResult =
  | { status: 200; body: { ok: true; duplicate: boolean } }
  | { status: 400 | 401 | 404; body: { ok: false; error: string } };

/** Verify the signature, drop duplicates, then send the event to each subscriber. */
export async function processWebhook(
  integration: Integration,
  rawBody: string,
  headers: Headers,
  subscriptions: readonly WebhookSubscription[],
  store: IdempotencyStore,
): Promise<WebhookResult> {
  const config = integration.webhook;
  if (!config) return { status: 404, body: { ok: false, error: "no webhook" } };
  if (!verifyHmac(config.secret(), rawBody, headers.get(config.signatureHeader))) {
    return { status: 401, body: { ok: false, error: "bad signature" } };
  }
  let event: WebhookEvent;
  try {
    event = config.parse(rawBody, headers);
  } catch {
    return { status: 400, body: { ok: false, error: "bad payload" } };
  }
  if (!(await store.recordOnce(integration.id, event))) {
    return { status: 200, body: { ok: true, duplicate: true } };
  }
  for (const sub of subscriptions) {
    if (sub.integration === integration.id && (sub.event === "*" || sub.event === event.type)) {
      await sub.handle(event);
    }
  }
  return { status: 200, body: { ok: true, duplicate: false } };
}
