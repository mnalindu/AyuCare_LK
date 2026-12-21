import { useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/api/queryKeys';
import { useBranchId } from '@/session/branch';
import { useSession } from '@/session/session';

import { loadFavourites, saveFavourites } from './favouritesStore';

export function useFavourites() {
  const branchId = useBranchId();
  const owner = useSession().user?.id ?? null;
  const qc = useQueryClient();
  const key = queryKeys.hospital.favourites(branchId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => (owner ? loadFavourites(branchId, owner) : Promise.resolve([])),
    enabled: owner !== null,
    staleTime: Infinity,
    networkMode: 'always',
  });
  const ids = query.data ?? [];
  const toggle = (doctorId: string) => {
    // Until the saved list is read, a press could write over it.
    if (!owner || query.data === undefined) return;
    const now = qc.getQueryData<string[]>(key) ?? [];
    const next = now.includes(doctorId) ? now.filter((id) => id !== doctorId) : [doctorId, ...now];
    qc.setQueryData(key, next);
    saveFavourites(branchId, owner, next).catch(() => qc.invalidateQueries({ queryKey: key }));
  };
  return { ids, ready: query.data !== undefined, isFavourite: (id: string) => ids.includes(id), toggle };
}
