import { useSyncExternalStore } from 'react';

import type { Appointment } from '@/types';

/** Booking / reschedule choices kept outside the screens so back navigation never loses them. */
export type BookingDraft = {
  mode: 'book' | 'reschedule';
  appointmentId: string | null;
  doctor: { id: string; fullName: string; specialty: string } | null;
  date: string | null;
  time: string | null;
  reason: string;
  /** Message shown on the time step after a 409 (slot taken). */
  notice: string | null;
};

const EMPTY: BookingDraft = {
  mode: 'book',
  appointmentId: null,
  doctor: null,
  date: null,
  time: null,
  reason: '',
  notice: null,
};

let draft: BookingDraft = EMPTY;
const listeners = new Set<() => void>();

function set(next: Partial<BookingDraft>): void {
  draft = { ...draft, ...next };
  listeners.forEach((l) => l());
}

export const bookingDraft = {
  get: (): BookingDraft => draft,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  startBooking(): void {
    draft = EMPTY;
    set({});
  },
  startReschedule(appointment: Appointment): void {
    draft = {
      ...EMPTY,
      mode: 'reschedule',
      appointmentId: appointment.id,
      doctor: appointment.doctor,
      reason: appointment.reason ?? '',
    };
    set({});
  },
  setDoctor(doctor: BookingDraft['doctor']): void {
    // A different doctor invalidates the chosen date and time.
    if (doctor?.id !== draft.doctor?.id) set({ doctor, date: null, time: null, notice: null });
    else set({ doctor });
  },
  setDate(date: string): void {
    if (date !== draft.date) set({ date, time: null, notice: null });
  },
  setTime(time: string): void {
    set({ time, notice: null });
  },
  setReason(reason: string): void {
    set({ reason });
  },
  /** After a 409: drop the taken time and explain why. */
  slotTaken(message: string): void {
    set({ time: null, notice: message });
  },
  reset(): void {
    draft = EMPTY;
    set({});
  },
};

export function useBookingDraft(): BookingDraft {
  return useSyncExternalStore(bookingDraft.subscribe, bookingDraft.get, bookingDraft.get);
}
