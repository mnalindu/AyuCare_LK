import { selectedBranchId } from '@/session/branch';
import type { BranchFeature, BranchFeatures } from '@/types';

import { ApiError } from '../../errors';

const ALL: BranchFeatures = { pharmacy: true, labs: true, bills: true, family: true, push: false, onlinePayment: false, delivery: false };

/** Two sample branches miss one feature each, so that hiding it can be seen in the demo. */
const OFF: Readonly<Record<string, Partial<BranchFeatures>>> = {
  'hemas-wattala': { labs: false },
  'asiri-narahenpita': { pharmacy: false },
};

export function featuresOf(branchId: string): BranchFeatures {
  return { ...ALL, ...OFF[branchId] };
}

/** The server refuses a feature that the branch does not offer. */
export function requireFeature(feature: BranchFeature): void {
  if (!featuresOf(selectedBranchId())[feature]) {
    throw new ApiError(403, 'FORBIDDEN', 'This hospital does not offer this in the app.', 'FEATURE_OFF');
  }
}
