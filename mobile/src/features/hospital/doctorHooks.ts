import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { usePublicDoctors } from '@/features/landing/hooks';
import { useAvailability } from '@/features/patient/hooks';
import { addDays } from '@/lib/datetime';
import { usePollingInterval } from '@/lib/hooks';
import { NO_BRANCH_ID, useBranch } from '@/session/branch';

export const DOCTOR_TODAY_POLL_MS = 15_000;
export const WEEK_DAYS = 7;

/** One doctor of the selected branch, from the same list as search. `null` when the branch does not list them. */
export function useDoctor(id: string) {
  const { branch } = useBranch();
  const list = usePublicDoctors(branch);
  return { ...list, doctor: list.data ? (list.data.find((d) => d.id === id) ?? null) : undefined };
}

/** Today's session of the doctor. Asked again every 15 seconds while the page is in front and the app is open. */
export function useDoctorToday(id: string) {
  const { branch } = useBranch();
  const refetchInterval = usePollingInterval(DOCTOR_TODAY_POLL_MS);
  return useQuery({
    queryKey: queryKeys.hospital.doctorToday(branch?.id ?? NO_BRANCH_ID, id),
    queryFn: () => {
      if (!branch) throw new Error('No hospital branch selected');
      return api.hospital.getDoctorToday(branch, id);
    },
    enabled: branch !== null && id !== '',
    refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });
}

/** Free places from today for one week. */
export function useWeekAvailability(id: string, today: string) {
  return useAvailability(id || null, today, addDays(today, WEEK_DAYS - 1));
}
