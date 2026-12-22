import { integrationMode } from "@/platform/integrations";
import type { Integration } from "@/platform/integrations/types";
import { createRampClient, type RampClient } from "./client";
import { createRampMock } from "./mock";
import { rampWebhook } from "./webhook";

export type { RampApprovalDecision, RampClient, RampTransaction } from "./client";
export { sendApprovalDecisionStep } from "./steps";
export {
  EXTERNAL_APPROVAL_REQUESTED,
  type ExternalApprovalRequest,
  parseExternalApprovalRequest,
} from "./webhook";

const mode = integrationMode();

export const rampIntegration: Integration<RampClient> = {
  id: "ramp",
  name: "Ramp",
  mode,
  client: mode === "live" ? createRampClient() : createRampMock(),
  webhook: rampWebhook,
  healthCheck: async () => (mode === "mock" ? true : createRampClient().ping()),
};
