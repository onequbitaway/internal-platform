import type { FeatureManifest } from "@/platform/features/types";
import { auditFeature } from "./audit/manifest";
import { featureFlagsFeature } from "./feature-flags/manifest";
import { kycFeature } from "./kyc/manifest";
import { rampApprovalsFeature } from "./ramp-approvals/manifest";
import { refundsFeature } from "./refunds/manifest";

// The feature registry. One line for each feature. `mise run new:feature` adds the line.
// biome-ignore format: keep one entry per line, so that merges stay simple.
export const features: FeatureManifest[] = [
  auditFeature,
  refundsFeature,
  featureFlagsFeature,
  rampApprovalsFeature,
  kycFeature,
];
