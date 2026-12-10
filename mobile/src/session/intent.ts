/**
 * Where to go right after signing in (e.g. "Book an appointment" pressed while signed out).
 * In memory only; cleared once used.
 */
export type PostSignInTarget = '/book';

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
