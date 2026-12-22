import type { Integration } from "@/platform/integrations/types";
import { rampIntegration } from "./ramp";

// The integration registry. One line for each integration. `mise run new:integration` adds the line.
export const integrations: Integration[] = [rampIntegration];
