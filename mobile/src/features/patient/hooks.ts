import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, type AppointmentScope } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { usePollingInterval } from '@/lib/hooks';
import type { Appointment, BookAppointmentInput, UpdateProfileInput } from '@/types';

const qk = queryKeys.patient;

export function useProfile() {
  return useQuery({ queryKey: qk.profile, queryFn: () => api.patient.getProfile() });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => api.patient.updateProfile(input),
    onSuccess: (profile) => qc.setQueryData(qk.profile, profile),
  });
}

export function useAppointments(scope: AppointmentScope) {
  return useQuery({ queryKey: qk.appointmentList(scope), queryFn: () => api.patient.listAppointments(scope) });
}

export function useAppointment(id: string) {
  return useQuery({ queryKey: qk.appointment(id), queryFn: () => api.patient.getAppointment(id), enabled: Boolean(id) });
}

/** After any write: put the server's copy in the cache, then refresh lists, home and queue. */
function useApplyAppointment() {
  const qc = useQueryClient();
  return (appointment: Appointment) => {
    qc.setQueryData(qk.appointment(appointment.id), appointment);
    qc.invalidateQueries({ queryKey: qk.appointments }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: qk.queue }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: ['patient', 'slots'] }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: ['patient', 'availability'] }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: qk.doctors }).catch(() => undefined);
  };
}

export function useCancelAppointment() {
  const apply = useApplyAppointment();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => api.patient.cancelAppointment(id, reason),
    onSuccess: apply,
    onError: (_e, vars) => {
      // A 409 means the status changed elsewhere: show the latest.
      qc.invalidateQueries({ queryKey: qk.appointment(vars.id) }).catch(() => undefined);
    },
  });
}

export function useBookAppointment() {
  const apply = useApplyAppointment();
  return useMutation({
    mutationFn: (input: BookAppointmentInput) => api.patient.bookAppointment(input),
    onSuccess: apply,
  });
}

export function useRescheduleAppointment() {
  const apply = useApplyAppointment();
  return useMutation({
    mutationFn: ({ id, date, time }: { id: string; date: string; time: string }) =>
      api.patient.rescheduleAppointment(id, { date, time }),
    onSuccess: apply,
  });
}

export function useDoctors() {
  return useQuery({ queryKey: qk.doctors, queryFn: () => api.patient.listDoctors() });
}

export function useAvailability(doctorId: string | null, from: string, to: string) {
  return useQuery({
    queryKey: qk.availability(doctorId ?? '', from, to),
    queryFn: () => api.patient.getDoctorAvailability(doctorId ?? '', from, to),
    enabled: Boolean(doctorId),
    staleTime: 15_000,
  });
}

export function useSlots(doctorId: string | null, date: string | null) {
  return useQuery({
    queryKey: qk.slots(doctorId ?? '', date ?? ''),
    queryFn: () => api.patient.getSlots(doctorId ?? '', date ?? ''),
    enabled: Boolean(doctorId && date),
    staleTime: 10_000,
  });
}

/** Live queue: polls every `intervalMs` only while the screen is focused and the app is in front. */
export function useMyQueue(intervalMs = 10_000) {
  const refetchInterval = usePollingInterval(intervalMs);
  return useQuery({
    queryKey: qk.queue,
    queryFn: () => api.queue.getMyQueue(),
    refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });
}
