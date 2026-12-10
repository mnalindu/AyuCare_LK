import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api';
import { isApiError } from '@/api/errors';
import { queryKeys } from '@/api/queryKeys';
import { usePollingInterval } from '@/lib/hooks';
import { useBranchId } from '@/session/branch';
import type { DoctorAppointmentAction, DoctorQueue, QueueAction } from '@/types';

const qk = queryKeys.doctor;

export function useDoctorProfile() {
  const b = useBranchId();
  return useQuery({ queryKey: qk.profile(b), queryFn: () => api.doctor.getProfile() });
}

export function useDoctorAppointments(from: string, to: string, q = '', pollMs?: number) {
  const interval = usePollingInterval(pollMs ?? 0);
  const b = useBranchId();
  return useQuery({
    queryKey: qk.appointmentList(b, from, to, q),
    queryFn: () => api.doctor.listAppointments({ from, to, q: q || undefined }),
    refetchInterval: pollMs ? interval : false,
    placeholderData: (prev) => prev,
  });
}

export function useDoctorAppointment(id: string) {
  const b = useBranchId();
  return useQuery({ queryKey: qk.appointment(b, id), queryFn: () => api.doctor.getAppointment(id), enabled: Boolean(id) });
}

export function usePatientSummary(patientId: string | undefined) {
  const b = useBranchId();
  return useQuery({
    queryKey: qk.patientSummary(b, patientId ?? ''),
    queryFn: () => api.doctor.getPatientSummary(patientId ?? ''),
    enabled: Boolean(patientId),
  });
}

export function useUpdateAppointmentStatus() {
  const qc = useQueryClient();
  const b = useBranchId();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: DoctorAppointmentAction }) => api.doctor.updateAppointmentStatus(id, action),
    onSuccess: (appt) => {
      qc.setQueryData(qk.appointment(b, appt.id), appt);
      qc.invalidateQueries({ queryKey: qk.appointments(b) }).catch(() => undefined);
      qc.invalidateQueries({ queryKey: qk.queue(b) }).catch(() => undefined);
    },
    onError: (e, vars) => {
      if (isApiError(e) && e.code === 'CONFLICT') {
        qc.invalidateQueries({ queryKey: qk.appointment(b, vars.id) }).catch(() => undefined);
      }
    },
  });
}

export function useDoctorQueue(pollMs = 10_000) {
  const refetchInterval = usePollingInterval(pollMs);
  const b = useBranchId();
  return useQuery({
    queryKey: qk.queue(b),
    queryFn: () => api.queue.getDoctorQueue(),
    refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });
}

/** No optimistic updates: show pending, then apply the server's queue and refresh related data. */
function useApplyQueue() {
  const qc = useQueryClient();
  const b = useBranchId();
  return {
    onSuccess: (queue: DoctorQueue) => {
      qc.setQueryData(qk.queue(b), queue);
      qc.invalidateQueries({ queryKey: qk.appointments(b) }).catch(() => undefined);
    },
    onError: (e: unknown) => {
      // 409: another device changed the queue — fetch the latest state.
      if (isApiError(e) && e.code === 'CONFLICT') qc.invalidateQueries({ queryKey: qk.queue(b) }).catch(() => undefined);
    },
  };
}

export function useCallNext() {
  const apply = useApplyQueue();
  return useMutation({ mutationFn: () => api.queue.callNext(), ...apply });
}

export function useQueueAction() {
  const apply = useApplyQueue();
  return useMutation({
    mutationFn: ({ entryId, action }: { entryId: string; action: QueueAction }) => api.queue.updateQueueEntry(entryId, action),
    ...apply,
  });
}

export function useSchedule(from: string, to: string) {
  const b = useBranchId();
  return useQuery({ queryKey: qk.schedule(b, from, to), queryFn: () => api.doctor.getSchedule(from, to) });
}
