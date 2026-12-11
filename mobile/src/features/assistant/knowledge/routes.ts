/**
 * Every real Expo Router URL in `mobile/src/app` (groups in parentheses removed, `index` = folder path,
 * `_layout`, `+` files and the dev-only `_gallery` excluded). Kept in sync by
 * `__tests__/assistant/knowledge.test.ts`, which rebuilds this list from the route files.
 */
export const APP_ROUTES = [
  '/',
  '/appointment/[id]',
  '/appointments',
  '/book',
  '/book/date',
  '/book/reason',
  '/book/review',
  '/book/success',
  '/book/time',
  '/branch-picker',
  '/change-password',
  '/credits',
  '/doctor/appointments',
  '/doctor/appointments/[id]',
  '/doctor/profile',
  '/doctor/queue',
  '/doctor/schedule',
  '/doctor/today',
  '/forgot-password',
  '/home',
  '/privacy',
  '/profile',
  '/queue',
  '/register',
  '/search',
  '/sign-in',
] as const;

export type AppRoute = (typeof APP_ROUTES)[number];

/** True for routes with a `[param]` segment; knowledge actions must not point at these. */
export function isDynamicRoute(route: string): boolean {
  return /\[[^\]]+\]/.test(route);
}
