import { z } from "zod";
import type { WebhookConfig } from "@/platform/integrations/types";

const eventSchema = z.object({ id: z.string(), type: z.string(), data: z.unknown() });

export const __camel__Webhook: WebhookConfig = {
  signatureHeader: "x-__id__-signature",
  secret: () => {
    const secret = process.env.__SNAKE___WEBHOOK_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV === "production") {
      throw new Error("__SNAKE___WEBHOOK_SECRET is not set");
    }
    return "local-dev-only";
  },
  parse(rawBody) {
    const e = eventSchema.parse(JSON.parse(rawBody));
    return { id: e.id, type: e.type, payload: e.data };
  },
};
