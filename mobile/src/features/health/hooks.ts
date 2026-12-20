import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useFeature } from '@/features/hospital/hooks';
import { useBranchId } from '@/session/branch';
import type { Paginated } from '@/types';

const FIRST = { page: 1, limit: 1 };
const firstOf = <T>(page: Paginated<T>): T | null => page.items[0] ?? null;

export function useHealthSummary() {
  const b = useBranchId();
  return useQuery({ queryKey: queryKeys.records.summary(b), queryFn: () => api.records.getHealthSummary() });
}

/** The newest visit, or `null` when there is none. The same for the three below. */
export function useLatestVisit() {
  const b = useBranchId();
  return useQuery({ queryKey: queryKeys.records.latestVisit(b), queryFn: async () => firstOf(await api.records.listVisits(FIRST)) });
}

export function useLatestPrescription() {
  const b = useBranchId();
  return useQuery({
    queryKey: queryKeys.records.latestPrescription(b),
    queryFn: async () => firstOf(await api.records.listPrescriptions(FIRST)),
  });
}

/** Asked only when the hospital offers lab reports. */
export function useLatestLabReport() {
  const b = useBranchId();
  const enabled = useFeature('labs');
  return useQuery({
    queryKey: queryKeys.records.latestLab(b),
    queryFn: async () => firstOf(await api.records.listLabReports(FIRST)),
    enabled,
  });
}

export function useLatestReading() {
  const b = useBranchId();
  return useQuery({ queryKey: queryKeys.tracker.latest(b), queryFn: async () => firstOf(await api.tracker.listReadings(null, FIRST)) });
}
