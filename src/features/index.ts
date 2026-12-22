import type { FeatureManifest } from "@/platform/features/types";
import { auditFeature } from "./audit/manifest";
import { refundsFeature } from "./refunds/manifest";

// The feature registry. One line for each feature. `mise run new:feature` adds the line.
export const features: FeatureManifest[] = [auditFeature, refundsFeature];
