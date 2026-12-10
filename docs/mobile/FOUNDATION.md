# M0 — Mobile foundation (run once, one person, branch `feat/mobile-foundation`)

Read `docs/mobile/ARCHITECTURE.md` and `docs/mobile/MOBILE_RULES.md` first. Do steps in order. Gate after each (typecheck + lint + test), commit after each green step. Do not touch `frontend/` or `backend/`.

## M0.1 Scaffold
- From repo root: `npx create-expo-app@latest mobile --template default` (TypeScript, Expo Router). The `mobile/` folder must not exist before this.
- Remove sample screens/components/hooks the template adds (explore tab, parallax, themed components, reset script) so only a clean shell remains.
- `tsconfig.json`: `strict: true`, `noUncheckedIndexedAccess: true`, path alias `@/*` → `src/*` (and `app/` stays at `mobile/app`).
- Copy `docs/mobile/MOBILE_RULES.md` to `mobile/CLAUDE.md`.
- `.gitignore`: ensure `.env*`, `.expo`, `node_modules`, `dist`, `*.apk`, `*.aab`.
- `app.json`: name "AyuCare", slug `ayucare-mobile`, scheme `ayucare`, orientation portrait, `userInterfaceStyle: "light"`, ios `bundleIdentifier` and android `package` as `lk.ayucare.mobile` (placeholder, team may change). No secrets.
- `.env.example`: `EXPO_PUBLIC_API_URL=http://192.168.1.10:3001/api/v1` (comment: use your PC's LAN IP, not localhost) and `EXPO_PUBLIC_USE_MOCK=true`.
- Scripts in `package.json`: `typecheck` (`tsc --noEmit`), `lint` (`expo lint`), `test` (`jest`).

## M0.2 Dependencies (via `npx expo install`)
`@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `expo-secure-store`, `@react-native-async-storage/async-storage`, `@tanstack/query-async-storage-persister`, `@tanstack/react-query-persist-client`, `@expo-google-fonts/plus-jakarta-sans`, `@expo-google-fonts/inter`, `expo-font`, `expo-splash-screen`, `@expo/vector-icons`, `expo-haptics`, `@react-native-community/netinfo`, `react-native-safe-area-context`, `react-native-screens`; dev: `jest-expo`, `@testing-library/react-native`, `@types/jest`. If a package cannot be installed (no network), stop and report it; do not substitute silently.

## M0.3 Theme and i18n
- `src/theme/tokens.ts` (colors, spacing, radius, typography, shadow from ARCHITECTURE §7), `src/theme/fonts.ts` (load Plus Jakarta Sans 600/700/800 and Inter 400/500/600; keep the splash screen visible until loaded).
- `src/i18n/en.ts` with all shared strings; `t()` helper in `src/i18n/index.ts` (simple key lookup).

## M0.4 Types and utils
- `src/types/*`: Doctor, PatientProfile, Appointment, AppointmentStatus, QueueEntry, QueueStatus, Slot, Paginated<T>, ApiError, SessionUser (`id, role, fullName`), matching `docs/sprint02/ARCHITECTURE.md` §3 and §5 (copy the shapes, do not import from `frontend/`). Add zod schemas for responses so API data is validated at the boundary.
- `src/lib/datetime.ts`: Asia/Colombo helpers without extra libs (use `Intl.DateTimeFormat` with `timeZone: 'Asia/Colombo'`): `todayColombo()`, `formatDate`, `formatTime12('14:30') → '02:30 PM'`, `addDays`, `weekRange`. Unit tests cover midnight rollover and 12 AM/12 PM.

## M0.5 API client and session
- `src/api/client.ts`: `apiFetch<T>(path, {method, body, auth})` using `EXPO_PUBLIC_API_URL`; JSON; 15 s timeout via `AbortController`; maps non-2xx to `ApiError {status, code, message}` using the backend's error shape; network failure → `ApiError` with `code: 'NETWORK'`. On 401 for authenticated calls: call the refresh function once (single-flight), retry once, otherwise clear session and route to sign-in. Never log bodies or tokens.
- `src/session/session.ts`: store access token, refresh token, user in SecureStore; `SessionProvider` with `status: 'loading' | 'signedOut' | 'signedIn'`, `signIn`, `signOut`, `user.role`.
- `src/session/guards.tsx`: `RequireRole role="PATIENT" | "DOCTOR"` used by group layouts; wrong role redirects to sign-in with the message from ARCHITECTURE §4.
- `src/api/index.ts` exports the real or mock implementation by `EXPO_PUBLIC_USE_MOCK`. At startup, `if (!__DEV__ && USE_MOCK) throw`.

## M0.6 Mock adapter infrastructure
- `src/api/mock/db.ts`: in-memory store, seeded PRNG, data relative to today in Asia/Colombo: 6 doctors (varied specialties, doctor letters A–F), 24 patients (Sri Lankan synthetic names, phone numbers in the reserved fictional style `07X XXX XXXX` — never real-looking numbers), appointments for -7..+14 days, today's queue with mixed statuses. Latency 250–600 ms, `MOCK_FAIL` rate configurable for testing error states.
- Mock functions implement every function the real API files will export (stubs now for patient/doctor functions that later steps fill in; auth is complete: `loginPatient`, `loginDoctor`, `refresh`, `logout`, `me`).
- Demo sign-in: mock mode shows "Continue as demo patient" and "Continue as demo doctor".
- `DemoBanner` component shown on every tab screen in mock mode.

## M0.7 UI kit (`src/components/`)
`Screen` (safe area, scroll, pull-to-refresh, keyboard avoiding), `AppText` (variants), `Button` (primary|secondary|ghost|destructive|outline, loading, disabled, 48 dp), `TextField` (label, error, helper, secure toggle), `Card`, `Badge` (tones success|warning|danger|neutral|teal|info), `StatusBadge` (appointment and queue status → tone/label), `Avatar` (initials), `Skeleton` (pulse, reduce-motion safe), `EmptyState`, `ErrorState` (Retry), `OfflineBanner`, `ConfirmSheet` (modal bottom sheet for destructive actions), `Toast` (provider + `useToast`), `SectionHeader`, `ListRow`, `SegmentedControl`, `DateStrip` (horizontal 14-day picker), `SlotGrid`. Each has a tiny render test. Add a dev-only `app/_gallery.tsx` route (hidden unless `__DEV__`) showing all components for visual checking.

## M0.8 Navigation shell
- `app/_layout.tsx`: providers (Session, QueryClient + persister, Toast, SafeArea), font loading, offline banner.
- `app/index.tsx`: redirect by session status/role.
- `app/(auth)/sign-in.tsx` (patient / doctor segmented switch, email + password with validation, error message, loading state; link "Create patient account" is a placeholder routed in P1), `app/(auth)/_layout.tsx`.
- `app/(patient)/_layout.tsx` and `app/(doctor)/_layout.tsx`: bottom tabs with icons per ARCHITECTURE §7, placeholder screens that render `EmptyState` "Coming in step P*/D*".
- Splash and app icon: simple generated placeholders (teal background, white "A" cross mark) — no real hospital logo claims.

## Done when
- `npx tsc --noEmit`, `npx expo lint`, `npm test` all green.
- `npx expo start` launches; sign-in in mock mode reaches both tab shells.
- `npx expo-doctor` run once, result summarized.
- Each step committed `feat(mobile): M0.n <title>`.
