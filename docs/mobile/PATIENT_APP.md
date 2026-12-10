# Patient app — steps P1–P7 (branch `feature/mobile-patient-app`)

Requires M0 merged. Owns `app/(patient)/**`, `app/(auth)/register*`, `src/features/patient/**`, `src/api/patient.ts` and its mock. Read ARCHITECTURE.md and MOBILE_RULES.md. Gate after each step; commit `feat(mobile-patient): P<n> <title>`.

A patient sees **only their own data**. Never show another patient's name, phone or appointment, including in slot lists or queue screens.

## P1 Account access
- Screens: sign-in (existing from M0, patient mode), `register` (claim account), `forgot-password` (calls the backend request-reset endpoint; the screen says "If the details match, you will receive instructions" regardless of result), `change-password` (in Profile).
- Claim flow (real backend requirement in BACKEND_REQUIREMENTS §2): the patient enters the **patient number** from their clinic card + date of birth + phone number; backend verifies against the existing patient record and creates the account with email + password. UI: 2-step form (verify record → set email/password), zod validation (password ≥ 10 chars, one number, matches confirm), generic error "We could not verify these details. Please check with the clinic reception." (never reveal which field failed).
- Session persists across app restarts; sign-out clears SecureStore and query cache.
- Tests: validation, error mapping, sign-out clears cache.

## P2 Home
- Greeting with first name, date (Asia/Colombo).
- "Next appointment" card (doctor, date, time, status badge, queue shortcut if today), empty state "No upcoming appointments" with button "Book an appointment".
- "Today's queue" card when the patient has a booking today (live position, see P5).
- Quick actions: Book, My appointments, Profile.
- Skeleton, error + Retry, pull-to-refresh.

## P3 Appointments list and detail
- Tabs (SegmentedControl): Upcoming · Past · Cancelled; list sorted correctly; each row: doctor name + specialty, date, 12-hour time, StatusBadge.
- Detail screen: doctor, date/time, reason, status timeline (requested/confirmed/…/completed), clinic info block (static text from config; no invented address), buttons Reschedule and Cancel only while status allows (see `docs/sprint02/ARCHITECTURE.md` §5 transitions, and not within the cutoff the backend returns as `canCancel`/`canReschedule`; use those flags, don't compute policy in the app).
- Cancel: ConfirmSheet with optional reason; pending state; toast; invalidates lists and home.
- Reschedule: reuses the slot picker from P4 in "reschedule" mode.
- Tests: tab filtering, cancel flow (success, error, double-tap).

## P4 Book an appointment
Flow screens (stack inside Appointments tab): 1 Choose doctor (search by name/specialty, cards, availability hint) → 2 Choose date (DateStrip, next 14 days, days without slots disabled) → 3 Choose time (SlotGrid, 12-hour, taken slots disabled) → 4 Reason (optional short text, max 200 chars, not required) → 5 Review & confirm.
- Draft kept in a small store so back navigation never loses choices; reset after success.
- On confirm: pending state, then success screen with summary and "Add to calendar" omitted in v1. If the slot was taken meanwhile (HTTP 409), return to step 3 with message "That time was just taken. Please choose another." and refreshed slots.
- A patient cannot hold two active appointments with the same doctor at the same time; show the backend message.
- Tests: step validation, 409 handling, draft persistence.

## P5 Live queue
- Queue tab: if no booking today → EmptyState. Otherwise shows: queue number (large, `tabular` numerals), status (WAITING / CALLED / IN_CONSULTATION / COMPLETED / SKIPPED / NOT_CHECKED_IN), position ("3 patients ahead"), estimated wait ("About 20 min", rounded to 5, labeled as an estimate), and a progress indicator.
- Not checked in: text "Please check in at the reception desk" (check-in is done by staff in v1; no GPS or QR claims).
- Polling every 10 s while the tab is focused and app is foreground (`refetchInterval`, paused otherwise); "Updated 10:42 AM" caption; manual refresh.
- When status becomes CALLED: strong visual state (teal full-width banner "Please proceed to Dr X's room") and a haptic success once (not repeated on each poll).
- Never show other patients' names or numbers; "patients ahead" is a count only.
- Tests: position/wait rendering, CALLED transition triggers haptic once.

## P6 Profile
- Read-only: name, patient number, date of birth. Editable: phone, email, address (zod validation, pending state, toast). Name/DOB changes are "Contact the clinic".
- Change password, Sign out (ConfirmSheet), App version, Privacy notice (static text screen supplied by the hospital; placeholder text clearly marked "to be provided by the clinic").
- Delete-account request is NOT implemented in v1; list it in the report as a question for the supervisor.

## P7 Polish and resilience
- Offline: persisted cache shows last data with OfflineBanner; write actions disabled with explanation.
- Check 360 dp width and iPhone SE size, font scale 1.3, TalkBack/VoiceOver labels on all touchables, contrast.
- Every screen has skeleton/empty/error. Remove dead code, console logs. Run `npx expo-doctor`.
- Write `docs/mobile/PATIENT_QA.md`: manual test checklist (sign-in, book, cancel, reschedule, queue, offline, wrong role).
