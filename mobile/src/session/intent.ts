/**
 * Where to go right after signing in (e.g. "Book an appointment" pressed while signed out).
 * In memory only; cleared once used.
 * - `/book`: start booking at the doctor step.
 * - `/book/date`: continue booking with the doctor already chosen in the booking draft (Book from search).
 */
export type PostSignInTarget = '/book' | '/book/date';

let pending: PostSignInTarget | null = null;

export function setPostSignInTarget(target: PostSignInTarget | null): void {
  pending = target;
}

export function peekPostSignInTarget(): PostSignInTarget | null {
  return pending;
}

export function clearPostSignInTarget(): void {
  pending = null;
}
