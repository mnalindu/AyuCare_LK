import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { NO_BRANCH_ID } from '@/session/branch';
import type { Branch } from '@/types';

/** Public doctor list (name, specialty) of the selected branch. Disabled without a branch. */
export function usePublicDoctors(branch: Branch | null) {
  return useQuery({
    queryKey: queryKeys.public.doctors(branch?.id ?? NO_BRANCH_ID),
    queryFn: () => {
      if (!branch) throw new Error('No branch selected');
      return api.public.listDoctors(branch);
    },
    enabled: branch !== null,
  });
}
