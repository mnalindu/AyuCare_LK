/**
 * Every real Expo Router URL in `mobile/src/app` (groups in parentheses removed, `index` = folder path,
 * `_layout`, `+` files and the dev-only `_gallery` excluded). Kept in sync by
 * `__tests__/assistant/knowledge.test.ts`, which rebuilds this list from the route files.
 */
export const APP_ROUTES = [
  '/',
  '/appointment/[id]',
  '/appointments',
  '/bills',
  '/book',
  '/book/date',
  '/book/reason',
  '/book/review',
  '/book/success',
  '/book/time',
  '/branch-picker',
  '/change-password',
  '/credits',
  '/doctors/[id]',
  '/forgot-password',
  '/health',
  '/home',
  '/hospital',
  '/labs',
  '/pharmacy',
  '/prescriptions',
  '/privacy',
  '/profile',
  '/queue',
  '/register',
  '/reminders',
  '/search',
  '/sign-in',
  '/tracker',
  '/visits',
] as const;

export type AppRoute = (typeof APP_ROUTES)[number];

/** True for routes with a `[param]` segment; knowledge actions must not point at these. */
export function isDynamicRoute(route: string): boolean {
  return /\[[^\]]+\]/.test(route);
}
