/** A normalized inbound webhook event. */
export interface WebhookEvent<P = unknown> {
  id: string;
  type: string;
  payload: P;
}

export interface WebhookConfig {
  /** Header that holds the hex HMAC-SHA256 signature of the raw body. */
  signatureHeader: string;
  secret(): string;
  /** Parse a verified raw body into an event. Throw on bad input. */
  parse(rawBody: string, headers: Headers): WebhookEvent;
}

export interface StepContext {
  integration: string;
  /** Stable key for the step. Use it as the idempotency key in calls to the external system. */
  idempotencyKey: string;
}

/**
 * One unit of work against an external system.
 * Keep `run` deterministic for a given input and idempotency key.
 * Next step: run steps as DBOS steps for long-running, durable workflows.
 */
export interface IntegrationStep<I, O> {
  name: string;
  run(input: I, ctx: StepContext): Promise<O>;
}

export interface Integration<Client = unknown> {
  /** Lowercase ID, also used in the webhook URL: /api/webhooks/<id>. */
  id: string;
  name: string;
  mode: "mock" | "live";
  client: Client;
  webhook?: WebhookConfig;
  healthCheck(): Promise<boolean>;
}

export function runStep<I, O>(step: IntegrationStep<I, O>, input: I, ctx: StepContext): Promise<O> {
  return step.run(input, ctx);
}
