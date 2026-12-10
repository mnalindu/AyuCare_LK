import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api';
import { isApiError } from '@/api/errors';
import { queryKeys } from '@/api/queryKeys';
import { usePollingInterval } from '@/lib/hooks';
import type { DoctorAppointmentAction, DoctorQueue, QueueAction } from '@/types';

const qk = queryKeys.doctor;

export function useDoctorProfile() {
  return useQuery({ queryKey: qk.profile, queryFn: () => api.doctor.getProfile() });
}

export function useDoctorAppointments(from: string, to: string, q = '', pollMs?: number) {
  const interval = usePollingInterval(pollMs ?? 0);
  return useQuery({
    queryKey: qk.appointmentList(from, to, q),
    queryFn: () => api.doctor.listAppointments({ from, to, q: q || undefined }),
    refetchInterval: pollMs ? interval : false,
    placeholderData: (prev) => prev,
  });
}

export function useDoctorAppointment(id: string) {
  return useQuery({ queryKey: qk.appointment(id), queryFn: () => api.doctor.getAppointment(id), enabled: Boolean(id) });
}

export function usePatientSummary(patientId: string | undefined) {
  return useQuery({
    queryKey: qk.patientSummary(patientId ?? ''),
    queryFn: () => api.doctor.getPatientSummary(patientId ?? ''),
    enabled: Boolean(patientId),
  });
}

export function useUpdateAppointmentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: DoctorAppointmentAction }) => api.doctor.updateAppointmentStatus(id, action),
    onSuccess: (appt) => {
      qc.setQueryData(qk.appointment(appt.id), appt);
      qc.invalidateQueries({ queryKey: qk.appointments }).catch(() => undefined);
      qc.invalidateQueries({ queryKey: qk.queue }).catch(() => undefined);
    },
    onError: (e, vars) => {
      if (isApiError(e) && e.code === 'CONFLICT') {
        qc.invalidateQueries({ queryKey: qk.appointment(vars.id) }).catch(() => undefined);
      }
    },
  });
}

export function useDoctorQueue(pollMs = 10_000) {
  const refetchInterval = usePollingInterval(pollMs);
  return useQuery({
    queryKey: qk.queue,
    queryFn: () => api.queue.getDoctorQueue(),
    refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });
}

/** No optimistic updates: show pending, then apply the server's queue and refresh related data. */
function useApplyQueue() {
  const qc = useQueryClient();
  return {
    onSuccess: (queue: DoctorQueue) => {
      qc.setQueryData(qk.queue, queue);
      qc.invalidateQueries({ queryKey: qk.appointments }).catch(() => undefined);
    },
    onError: (e: unknown) => {
      // 409: another device changed the queue — fetch the latest state.
      if (isApiError(e) && e.code === 'CONFLICT') qc.invalidateQueries({ queryKey: qk.queue }).catch(() => undefined);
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
  return useQuery({ queryKey: qk.schedule(from, to), queryFn: () => api.doctor.getSchedule(from, to) });
}
