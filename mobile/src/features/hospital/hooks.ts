import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { NO_BRANCH_ID, useBranch } from '@/session/branch';
import type { BranchFeature } from '@/types';

/** Hospital details change rarely. */
export const BRANCH_INFO_STALE_MS = 5 * 60_000;

/** Details and offered features of the selected branch. */
export function useBranchInfo() {
  const { branch } = useBranch();
  return useQuery({
    queryKey: queryKeys.hospital.info(branch?.id ?? NO_BRANCH_ID),
    queryFn: () => {
      if (!branch) throw new Error('No hospital branch selected');
      return api.hospital.getBranchInfo(branch);
    },
    enabled: branch !== null,
    staleTime: BRANCH_INFO_STALE_MS,
  });
}

/** True only when the selected branch is known to offer this. */
export function useFeature(name: BranchFeature): boolean {
  return useBranchInfo().data?.features[name] === true;
}
