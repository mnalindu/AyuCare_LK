import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, type AppointmentScope } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { usePollingInterval } from '@/lib/hooks';
import { useBranchId } from '@/session/branch';
import type { Appointment, BookAppointmentInput, UpdateProfileInput } from '@/types';

const qk = queryKeys.patient;

export function useProfile() {
  const b = useBranchId();
  return useQuery({ queryKey: qk.profile(b), queryFn: () => api.patient.getProfile() });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const b = useBranchId();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => api.patient.updateProfile(input),
    onSuccess: (profile) => qc.setQueryData(qk.profile(b), profile),
  });
}

export function useAppointments(scope: AppointmentScope) {
  const b = useBranchId();
  return useQuery({ queryKey: qk.appointmentList(b, scope), queryFn: () => api.patient.listAppointments(scope) });
}

export function useAppointment(id: string) {
  const b = useBranchId();
  return useQuery({ queryKey: qk.appointment(b, id), queryFn: () => api.patient.getAppointment(id), enabled: Boolean(id) });
}

/** After any write: put the server's copy in the cache, then refresh lists, home and queue. */
export function useApplyAppointment() {
  const qc = useQueryClient();
  const b = useBranchId();
  return (appointment: Appointment) => {
    qc.setQueryData(qk.appointment(b, appointment.id), appointment);
    qc.invalidateQueries({ queryKey: qk.appointments(b) }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: qk.queue(b) }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: qk.slotsAll(b) }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: qk.availabilityAll(b) }).catch(() => undefined);
    qc.invalidateQueries({ queryKey: qk.doctors(b) }).catch(() => undefined);
  };
}

export function useCancelAppointment() {
  const apply = useApplyAppointment();
  const qc = useQueryClient();
  const b = useBranchId();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => api.patient.cancelAppointment(id, reason),
    onSuccess: apply,
    onError: (_e, vars) => {
      // A 409 means the status changed elsewhere: show the latest.
      qc.invalidateQueries({ queryKey: qk.appointment(b, vars.id) }).catch(() => undefined);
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
  const b = useBranchId();
  return useQuery({ queryKey: qk.doctors(b), queryFn: () => api.patient.listDoctors() });
}

export function useAvailability(doctorId: string | null, from: string, to: string) {
  const b = useBranchId();
  return useQuery({
    queryKey: qk.availability(b, doctorId ?? '', from, to),
    queryFn: () => api.patient.getDoctorAvailability(doctorId ?? '', from, to),
    enabled: Boolean(doctorId),
    staleTime: 15_000,
  });
}

export function useSlots(doctorId: string | null, date: string | null) {
  const b = useBranchId();
  return useQuery({
    queryKey: qk.slots(b, doctorId ?? '', date ?? ''),
    queryFn: () => api.patient.getSlots(doctorId ?? '', date ?? ''),
    enabled: Boolean(doctorId && date),
    staleTime: 10_000,
  });
}

/** Live queue: polls every `intervalMs` only while the screen is focused and the app is in front. */
export function useMyQueue(intervalMs = 10_000) {
  const refetchInterval = usePollingInterval(intervalMs);
  const b = useBranchId();
  return useQuery({
    queryKey: qk.queue(b),
    queryFn: () => api.queue.getMyQueue(),
    refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });
}

/** Invalidates every cached slot list of the selected branch (e.g. after a booking conflict). */
export function useInvalidateSlots() {
  const qc = useQueryClient();
  const b = useBranchId();
  return () => qc.invalidateQueries({ queryKey: qk.slotsAll(b) }).catch(() => undefined);
}
