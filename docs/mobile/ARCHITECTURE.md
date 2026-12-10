# AyuCare LK Mobile — architecture, scope, sync and security

Mobile app for **patients** and **doctors**. The hospital staff web app (`frontend/`) stays separate. Both talk to the **same NestJS backend and PostgreSQL**, so everything stays in sync: one source of truth, no second database.

## 1. Stack (decided)
Expo + React Native + TypeScript (strict), Expo Router (file-based navigation), TanStack Query (server state, caching, refetch on focus/reconnect), `react-hook-form` + `zod`, `expo-secure-store` (tokens), `@react-native-async-storage/async-storage` (read cache), `@expo-google-fonts/plus-jakarta-sans` + `inter`, `@expo/vector-icons`. Tests: `jest-expo` + `@testing-library/react-native`. Styling: `StyleSheet` + `theme.ts` tokens (no extra styling lib). Install packages with `npx expo install` so versions match the Expo SDK. Do not add other libraries without a stated reason.
Why not Flutter: the team uses TypeScript/React, contracts and zod schemas are reused, and Expo Go lets you test on a phone without Android Studio.

## 2. Who sees what (scope is strict)
| Role | Can do | Cannot |
|---|---|---|
| **PATIENT** | Own profile (edit phone, email, address), own appointments (view, book, reschedule, cancel), see doctors and free slots, own live queue position today | Any other patient, staff screens, billing, inventory, other people's appointments |
| **DOCTOR** | Own schedule and appointments, own queue (call next, start, complete, skip), minimal summary of patients **who have an appointment with them**, own profile | Patient search across the hospital, registering patients, billing, admin, other doctors' queues |
Other staff roles (RECEPTIONIST, CLINIC_ADMIN, etc.) do not use the mobile app: the login screen rejects them with "Use the AyuCare staff web portal." Server-side scoping is mandatory; the app hiding a screen is never the security control.

## 3. Sync model
- Backend is the only source of truth. Mobile never stores authoritative state.
- Reads: TanStack Query with `staleTime` 30 s, refetch on app foreground and network reconnect. Queue screen polls every 10 s while focused, paused in background.
- Writes: need connection. Show pending state, then update cache from the response and invalidate related queries. Conflicts (slot taken, status changed) surface as clear messages with a refresh.
- Offline: last successful reads are cached (AsyncStorage persister) and shown read-only with an "Offline — showing last saved data" banner. No offline writes in this version.
- Push notifications (appointment confirmed, queue called) are a later step; they need a development build and backend device-token endpoints (see BACKEND_REQUIREMENTS.md).
- Web ↔ mobile: an appointment booked by the receptionist on the web appears in the patient's app after the next refetch; a patient cancelling in the app shows as CANCELLED on the web. Enums and shapes follow `docs/sprint02/ARCHITECTURE.md` §3 and §5 exactly.

## 4. Auth and security
- Mobile calls the backend **directly** (no BFF): base URL `EXPO_PUBLIC_API_URL` (a phone cannot use `localhost`; use the PC's LAN IP in dev and HTTPS in production).
- Tokens live only in `expo-secure-store`. Never AsyncStorage, never logs. Access token short-lived; refresh token rotation is a backend requirement. On 401: refresh once, retry once, else sign out.
- Role check at login using the `role` in the login response and again from `GET /me`. Wrong role → clear session and show the message above.
- Never log personal data. No analytics SDKs. No screenshots of sensitive data in docs. Hide values in the app switcher is optional later.
- Do not claim compliance, certification or encryption beyond what is implemented. Privacy notice screen links to a text file the hospital supplies.
- `EXPO_PUBLIC_USE_MOCK=true` is dev only: the app throws at start if mock is on in a production build (`!__DEV__`).

## 5. Mock mode (until backend modules exist)
`src/api/mock/` implements the same functions as `src/api/*` using in-memory data (Sri Lankan synthetic names, same doctor list and enums as the web mock). Login screen in mock mode shows "Continue as demo patient" / "Continue as demo doctor" buttons (no passwords in the repo). A visible "Demo data" banner is shown in mock mode. Switching to the real backend = `EXPO_PUBLIC_USE_MOCK=false`; screens and components do not change, only `src/api/*` adapters.

## 6. API surface the app uses
See `BACKEND_REQUIREMENTS.md` for the full list. Mobile client functions live in `src/api/` (`auth.ts`, `patient.ts`, `doctor.ts`, `queue.ts`) and return typed results; screens never call `fetch`.

## 7. Design — "Clinical Clarity", mobile edition
Tokens (`src/theme/tokens.ts`, mirror the web): primary `#0B6D77`, primary-dark `#09565E`, navy `#0B1729`, canvas `#F6F8FB`, surface `#FFFFFF`, border `#E2E8F0`, text-strong `#14253A`, text-muted `#526176`, success `#167347` / bg `#E9F7EE`, warning `#A15C07` / bg `#FFF5E2`, danger `#B42318` / bg `#FFF0EE`, info `#0369A1` / bg `#E0F2FE`. Radius 12 (cards), 10 (inputs/buttons), 999 (chips). Shadow: one soft elevation for cards only. Fonts: Plus Jakarta Sans (titles), Inter (body). Spacing 4/8 grid, screen padding 16.
Status tones are identical to web (Sprint 02 ARCHITECTURE §6).
Navigation: bottom tabs. Patient: Home · Appointments · Queue · Profile. Doctor: Today · Queue · Schedule · Profile.
Quality bar: safe-area aware, 48 dp touch targets, pull-to-refresh on lists, skeleton loaders, empty states with one action, error states with Retry, `accessibilityLabel`/`accessibilityRole` on every touchable, supports system font scaling, no text under 12 sp, works on small (360 dp wide) Android and iPhone SE, light theme only in v1, `reduceMotion` respected, haptics only for success/error, no emoji in UI. Copy is plain English, strings live in `src/i18n/en.ts` so Sinhala and Tamil can be added later.

## 8. Folder structure
```
mobile/
  app/                 Expo Router routes: (auth)/, (patient)/, (doctor)/, _layout.tsx, index.tsx
  src/api/             client.ts, auth.ts, patient.ts, doctor.ts, queue.ts, mock/
  src/features/        patient/, doctor/, shared/
  src/components/      ui kit
  src/session/         secure session, role guard
  src/theme/           tokens.ts, fonts
  src/i18n/            en.ts
  src/types/           api.ts, appointment.ts, queue.ts, doctor.ts, patient.ts
  src/lib/             datetime.ts, format.ts
  __tests__/
```

## 9. Ownership
Foundation (M0) is one person, once. Then **Patient app** and **Doctor app** can be built in parallel on separate branches: they own `src/features/patient`, `app/(patient)` and `src/features/doctor`, `app/(doctor)` respectively. Shared code (`src/components`, `src/api/client.ts`, `src/session`, `src/theme`, `src/types`) changes only in the foundation step, additions only. Never edit `frontend/` or `backend/` from mobile steps.
