import { bookingDraft } from '@/features/patient/bookingDraft';
import { setPostSignInTarget } from '@/session/intent';
import type { PublicDoctor } from '@/types';

export type BookFromSearchContext = {
  signedIn: boolean;
  role: string | null;
  hasBranch: boolean;
};

export type BookFromSearchResult =
  | { kind: 'navigate'; href: '/book/date' | '/sign-in' | '/branch-picker' }
  | { kind: 'patientsOnly' };

/**
 * "Book" on a doctor found in search. The doctor is put into a fresh booking draft first, so:
 * - a signed-in patient goes straight to the date step with that doctor preselected;
 * - a signed-out user signs in first, and the post-sign-in intent continues to the same step;
 * - other roles cannot book.
 */
export function bookDoctorFromSearch(doctor: PublicDoctor, ctx: BookFromSearchContext): BookFromSearchResult {
  if (ctx.signedIn && ctx.role !== 'PATIENT') return { kind: 'patientsOnly' };
  bookingDraft.startBooking();
  bookingDraft.setDoctor({ id: doctor.id, fullName: doctor.fullName, specialty: doctor.specialty });
  if (ctx.signedIn) return { kind: 'navigate', href: '/book/date' };
  setPostSignInTarget('/book/date');
  return { kind: 'navigate', href: ctx.hasBranch ? '/sign-in' : '/branch-picker' };
}
