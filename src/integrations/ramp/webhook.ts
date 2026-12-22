import { z } from "zod";
import { integrationMode } from "@/platform/integrations";
import type { WebhookConfig } from "@/platform/integrations/types";

export const RAMP_SIGNATURE_HEADER = "x-ramp-signature";

/** Event type for a Blank Canvas external approval request. */
export const EXTERNAL_APPROVAL_REQUESTED = "blank_canvas.external_approval.requested";

const eventSchema = z.object({ id: z.string().min(1), type: z.string().min(1), data: z.unknown() });

export const externalApprovalRequestSchema = z.object({
  request_id: z.string().min(1),
  title: z.string().min(1),
  amount_cents: z.number().int().nonnegative(),
  currency: z.string().length(3),
  requester_email: z.email(),
  url: z.url().optional(),
});

export type ExternalApprovalRequest = z.infer<typeof externalApprovalRequestSchema>;

/** Parse and validate the payload of an external approval request event. */
export function parseExternalApprovalRequest(payload: unknown): ExternalApprovalRequest {
  return externalApprovalRequestSchema.parse(payload);
}

export function rampWebhookSecret(): string {
  const secret = process.env.RAMP_WEBHOOK_SECRET;
  if (secret) return secret;
  if (integrationMode() === "live" || process.env.NODE_ENV === "production") {
    throw new Error("RAMP_WEBHOOK_SECRET is not set");
  }
  return "local-dev-only";
}

export const rampWebhook: WebhookConfig = {
  signatureHeader: RAMP_SIGNATURE_HEADER,
  secret: rampWebhookSecret,
  parse(rawBody) {
    const e = eventSchema.parse(JSON.parse(rawBody));
    if (e.type === EXTERNAL_APPROVAL_REQUESTED) parseExternalApprovalRequest(e.data);
    return { id: e.id, type: e.type, payload: e.data };
  },
};
