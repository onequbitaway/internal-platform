import { and, eq } from "drizzle-orm";
import { getDb } from "@/platform/db/client";
import { webhookEvents } from "@/platform/db/schema/webhooks";
import type { WebhookEvent } from "./types";

export interface IdempotencyStore {
  /** Return true the first time an event is recorded, false for a duplicate. */
  recordOnce(integration: string, event: WebhookEvent): Promise<boolean>;
  /** Remove the record of an event, so that a retry of the event is processed. */
  forget(integration: string, eventId: string): Promise<void>;
}

export const postgresIdempotencyStore: IdempotencyStore = {
  async recordOnce(integration, event) {
    const rows = await getDb()
      .insert(webhookEvents)
      .values({ integration, eventId: event.id, type: event.type, payload: event.payload })
      .onConflictDoNothing()
      .returning({ id: webhookEvents.eventId });
    return rows.length === 1;
  },
  async forget(integration, eventId) {
    await getDb()
      .delete(webhookEvents)
      .where(and(eq(webhookEvents.integration, integration), eq(webhookEvents.eventId, eventId)));
  },
};

export function memoryIdempotencyStore(): IdempotencyStore {
  const seen = new Set<string>();
  return {
    async recordOnce(integration, event) {
      const key = `${integration}:${event.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    },
    async forget(integration, eventId) {
      seen.delete(`${integration}:${eventId}`);
    },
  };
}
