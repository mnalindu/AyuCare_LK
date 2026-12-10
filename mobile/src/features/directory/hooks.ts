import { useQuery } from '@tanstack/react-query';

import { getDirectory } from '@/api/directory';
import { queryKeys } from '@/api/queryKeys';

/** Hospital chains and branches (sample in dev/mock, remote directory in production). */
export function useDirectory() {
  return useQuery({ queryKey: queryKeys.directory, queryFn: () => getDirectory(), staleTime: 60 * 60 * 1000 });
}
