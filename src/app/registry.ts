import "server-only";
import { features } from "@/features";
import { integrations } from "@/integrations";
import { createFeatureRegistry } from "@/platform/features/registry";

export const registry = createFeatureRegistry(features);
export { integrations };
