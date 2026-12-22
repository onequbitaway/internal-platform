import type { Integration } from "@/platform/integrations/types";
import { rampIntegration } from "./ramp";

// The integration registry. One line for each integration. `mise run new:integration` adds the line.
// biome-ignore format: keep one entry per line, so that merges stay simple.
export const integrations: Integration[] = [
  rampIntegration,
];
