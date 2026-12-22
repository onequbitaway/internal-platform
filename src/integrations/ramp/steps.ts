import type { IntegrationStep } from "@/platform/integrations/types";
import type { RampApprovalDecision, RampClient } from "./client";

/**
 * Send a review decision back to Ramp.
 * The step context gives the idempotency key, so a retry does not send a second decision.
 */
export function sendApprovalDecisionStep(
  client: RampClient,
): IntegrationStep<RampApprovalDecision, void> {
  return {
    name: "ramp.send_approval_decision",
    run: (input, ctx) => client.sendApprovalDecision(input, ctx.idempotencyKey),
  };
}
