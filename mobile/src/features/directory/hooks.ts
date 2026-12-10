import { useQuery } from '@tanstack/react-query';

import { chainOf, getDirectory } from '@/api/directory';
import { queryKeys } from '@/api/queryKeys';
import { t } from '@/i18n';
import { useBranch } from '@/session/branch';

/** Hospital chains and branches (sample in dev/mock, remote directory in production). */
export function useDirectory() {
  return useQuery({ queryKey: queryKeys.directory, queryFn: () => getDirectory(), staleTime: 60 * 60 * 1000 });
}

/** "Hemas Hospitals — Thalawathugoda" for the selected branch (branch name alone until the directory loads). */
export function useBranchLabel(): { name: string | null; full: string | null; isSample: boolean } {
  const { branch } = useBranch();
  const directory = useDirectory();
  if (!branch) return { name: null, full: null, isSample: false };
  const chain = directory.data ? chainOf(directory.data, branch) : null;
  return {
    name: branch.name,
    full: chain ? t('branch.fullName', { chain: chain.name, branch: branch.name }) : branch.name,
    isSample: branch.isSample,
  };
}
