# Doctor app — steps D1–D6 (branch `feature/mobile-doctor-app`)

Requires M0 merged. Owns `app/(doctor)/**`, `src/features/doctor/**`, `src/api/doctor.ts` and its mock. Gate after each step; commit `feat(mobile-doctor): D<n> <title>`.

The doctor signs in with the **same DOCTOR staff account as the web portal** (one account, both apps in sync). The app is for the doctor's own work only: own appointments, own queue, own schedule. No hospital-wide patient search, no registration, no billing, no editing patient records.

## D1 Sign-in and Today dashboard
- Doctor mode sign-in (M0). Non-DOCTOR roles are rejected with the staff-portal message.
- Today tab: greeting "Dr <last name>", date, StatCards (Appointments today, Waiting now, Completed, Avg consult time if provided by the API), "Next patient" card, list of today's appointments in time order with StatusBadge.
- Pull-to-refresh, skeleton, empty state ("No appointments today"), error + Retry. Auto refetch every 30 s while focused.

## D2 Appointments
- Segmented range: Today · Tomorrow · This week. Search by patient name within the doctor's own appointments only.
- Row: time, patient name, reason, status.
- Detail screen: appointment info + **patient summary limited to**: name, age, gender, phone, allergies/notes **only if the backend returns them**. The app displays what the API sends and never requests more. A clear line "Visible because this patient is booked with you" is not needed in UI; the scoping is server-side.
- Doctor actions allowed by the backend (`allowedActions` array): mark NO_SHOW, mark COMPLETED. Use the array; don't compute rules in the app. Confirm destructive ones.
- Tests: list filtering, action visibility from `allowedActions`.

## D3 Queue
- Queue tab with the doctor's queue for today only: counts header, ordered list (queue number, patient first name + initial, priority badge URGENT/PREGNANT/SENIOR/NORMAL, status, wait time since check-in).
- Primary button "Call next patient" (disabled with explanation when none waiting or someone is in consultation); then current patient card with "Start consultation", "Complete", "Skip (no show)" per backend `allowedActions`.
- Optimistic UI is NOT used: show pending, update from server response, invalidate queue + today dashboard. Handle 409 (another device already called the next patient) with refreshed state and toast.
- Polling every 10 s while focused. Haptic success when a call succeeds.
- Tests: call-next disabled states, 409 handling, polling pause on blur.

## D4 Schedule
- Week view: horizontal day selector, per day the working blocks and booked/free slot counts; tapping a day lists slots with booked ones showing patient initials only.
- Read-only in v1 (availability editing happens in the staff web portal); header note "Schedule changes are made by clinic administration."
- Leave/blocked days from API shown as "Not available".

## D5 Profile
- Name, specialty, registration number if API provides it (display only what's returned; never invent or claim verification), phone/email read-only, change password, sign out, privacy notice placeholder, app version.

## D6 Polish and resilience
- Offline cache, OfflineBanner, disabled writes offline. 360 dp / small-phone / font scale checks, accessibility labels, remove console logs and dead code, `npx expo-doctor`.
- Write `docs/mobile/DOCTOR_QA.md`: manual checklist (sign-in, wrong role rejected, call next, complete, skip, 409 conflict by using web + mobile simultaneously, offline).
