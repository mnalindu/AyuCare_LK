# Progress log

Newest first. Five lines or fewer per step. The exact status is in `feature_list.json` (`node tools/harness/step.mjs status`).

## State before v3 (read on 20 December 2026)
- Patient and doctor app built on demo data. Last change 11 December 2026 (back button on sign-in).
- Not connected to a real backend. The mobile code was not on GitHub.
- Backend for appointments, queue and clinical work is on `origin/devops/web-cd`, not merged into `main`. Its report says 53 of 53 tests passed.

## Baseline numbers (S00, 20 December 2026)
- Starting branch: `fix/mobile-signin-back` at `f03f9ca`. Work branch: `feat/mobile-v3`. Tag `baseline/v3-start` = `9d00eea`.
- Commit: f03f9ca (app), 9d00eea (app + harness)
- Node: v26.15.0
- Test files / tests passing: 28 / 464. Typecheck and lint green.

## Changed or removed old tests
| Step | Test | Why |
|---|---|---|
| S01 | `doctor/doctor.test.tsx` (deleted) | Doctor screens are gone. Its `usePollingInterval` test moved to `lib/hooks.test.tsx` |
| S01 | `api/mock.test.ts` | Removed the 4 doctor queue and appointment tests (the leave-day check now runs through the patient API); "forbids doctor endpoints" became "offers no doctor functions"; `login` and `demoLogin` have no role argument |
| S01 | `assistant/golden.test.ts` | Removed doctor-only questions and 3 doctor live answers; shared questions (theme, sign out, safety, fallback) now run as patient; the error test uses the patient queue |
| S01 | `assistant/knowledge.test.ts` | Removed doctor topics; now no answer at all may link to `/doctor` |
| S01 | `assistant/store.test.tsx` | A DOCTOR role now maps to `signedOut` |
| S01 | `branch/multi-branch.test.tsx` | Removed doctor query keys; the "token of one branch is rejected by another" test now uses a patient |
| S01 | `patient/account.test.tsx` | `signIn` and `signInDemo` have no role argument; assertions unchanged |
| S01 | `signed-in/restyle.test.tsx` | The reduced-motion count-up test used the doctor summary; it now tests `CountUpText` directly |
| S01 | `helpers.ts` | `login` and `demoLogin` have no role argument |
| S03 | `api/mock.test.ts` | Only the list of API groups in "offers no doctor functions": 8 new patient groups added (bills, family, hospital, notifications, pharmacy, privacy, records, tracker). The queue check and the "no DOCTOR users" check are unchanged. Approved by the owner, who added the exception to `frozen.json` |
| F02 | `v3/patients-only.test.tsx` (own test from S01) | "No route under /doctor" now allows exactly `/doctors/[id]`, the patient page of a doctor; `/doctor` and `(doctor)` stay forbidden. Approved by the owner |
| F02 | `v3/hospital-page.test.tsx` (own test from F01) | A doctor on the hospital page now opens the doctor page instead of starting a booking, as FEATURES.md F02 asks |

## Changed team-owned backend files
| Step | File | Change |
|---|---|---|

## Steps

### C01 Mobile CI (21 December 2026)
- `.github/workflows/mobile-ci.yml`: format check, lint, typecheck, tests; then a demo Android APK as a build artifact and a start check on an emulator. Explained in `MOBILE_CI.md`.
- Prettier added (owner approved). About 40 files made in v3 were reformatted; no approved file and no baseline test changed. Old files are in `mobile/.prettierignore`.
- Demo APK flag `EXPO_PUBLIC_DEMO_BUILD` (owner approved). Not checked: a run on GitHub (nothing pushed) and the APK on a phone (C01.7).

### F03 Booking extras (21 December 2026)
- "Book again" on a past visit (same doctor, empty date, time and reason). "Add to calendar" and "Remind me" on the success screen and on an upcoming visit.
- One service for local notifications, `src/lib/localNotifications.ts`, ready for F08. Packages added: `expo-notifications`, `expo-calendar` (both on the allowed list).
- Review: 1 MUST FIX (a visit the hospital cancelled kept its reminders) and the SHOULD FIX items fixed with tests. Not checked: a reminder on a real phone (F03.6). The calendar needs a development build if Expo Go does not have it.

### F02 Doctor page (21 December 2026)
- `/doctors/[id]`: name, specialty, working days, room, fee, free places of the next 7 days, "Today" card (asked every 15 s only while in front), Book, and a favourite star. Opened from the hospital page and from a booking.
- Review: 1 MUST FIX (saved numbers from yesterday could show as today's) and 5 smaller findings fixed with tests (offline, two quick presses, a press saved after sign-out, the star read out on iPhone).

### F01 Hospital page (21 December 2026)
- `/hospital` with today's hours, call, directions, book, services, departments, six doctors, links by feature flag, hours, contact and the existing switch. New first tile on Home.
- Review: 1 MUST FIX (extra digits in a phone text could change the number that is called) and 5 smaller findings fixed with tests. Today's hours now change at midnight while the page is open.
- Phone check F01.6 is open: the sample hospitals have no phone number or address, so Call and Directions do not show in the demo.

### S03 Shared base (20 December 2026)
- Types, JSON Schemas, real and demo adapters for 8 new areas; Health tab; "Your hospital" tiles on Home; feature flags for tiles, rows, pages and Ayu. Demo: Wattala has no lab reports, Narahenpita has no pharmacy.
- New pages (visits, prescriptions, labs, reminders, tracker, pharmacy, bills) only say "Not ready yet" until their F step. Real adapters are tested against made-up replies, not a server.
- Review: no MUST FIX, 8 smaller findings fixed with tests (offline, Retry on Home, sharing a PDF twice, idempotency keys, timestamps).
- For F02: an old test forbids routes that start with `/doctor`, which clashes with the planned `/doctors/[id]`; ask the owner then.
- Phone check S03.7 confirmed by the owner on 21 December 2026. The tab bar buttons now take their width from the name, and the active pill is 8 dp narrower.

### S02 Security base (20 December 2026)
- Query cache and signed-in chat encrypted with AES-GCM; key only in SecureStore, new for each sign-in; old plain cache deleted. Sign-out and hospital change clear the phone first and cancel running requests.
- App lock (off by default, offered once, Profile > Security) and screenshot protection for private pages.
- Review and security audit: 1 HIGH, 3 MUST FIX and the smaller findings fixed with tests (saved session opened without unlock, hospital changed during sign-in, late chat save).
- For R01: after a reinstall on iPhone the keychain can keep the old session; recent searches stay in plain storage after sign-out. `expo-doctor`: 5 older packages are behind the newest SDK 58 versions, not changed here.
- Phone check S02.8 confirmed by the owner on 20 December 2026. Encryption in tests runs with Node, not with the phone's own library.

### S01 Doctor part removed (20 December 2026)
- Doctor screens, API, types, texts, demo users and assistant topics removed. Any role other than PATIENT is refused with the staff portal message and nothing is stored.
- Approved text changes: hero message 6, and six doctor-only `auth.*` keys. `frozen-copy.json` updated only for these.
- `book/date.tsx` used `doctor.schedule.free`; it has its own key `book.freeCount` now, same text.
- A stored doctor session from an older version is cleared at start, with its assistant chat (it could hold patient names).
- Phone check S01.9 confirmed by the owner on 20 December 2026.

### S00 Baseline (20 December 2026)
- Guard hook tested: an edit to `LandingScreen.tsx` was blocked.
- Added `mobile/__tests__/v3/frozen-copy.test.ts` with the approved texts in `frozen-copy.json`. Seen red with one changed text and one changed hero message, then green with the original file.
