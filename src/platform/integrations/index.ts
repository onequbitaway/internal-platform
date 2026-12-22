export { signHmac, verifyHmac } from "./hmac";
export {
  type IdempotencyStore,
  memoryIdempotencyStore,
  postgresIdempotencyStore,
} from "./idempotency";
export * from "./types";
export { processWebhook, type WebhookResult, type WebhookSubscription } from "./webhooks";

export function integrationMode(): "mock" | "live" {
  return process.env.INTEGRATIONS_MODE === "live" ? "live" : "mock";
}
