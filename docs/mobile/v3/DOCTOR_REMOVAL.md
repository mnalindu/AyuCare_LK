# Step S01: remove the doctor part

Goal: the app is for patients only. Doctors keep using the staff web portal. Finding, viewing and booking doctors stays.

The old build stays available at the tag `baseline/v3-start`.

## Delete (use `git rm`)
- `mobile/src/app/(doctor)/` (whole folder)
- `mobile/src/features/doctor/` (whole folder)
- `mobile/src/api/doctor.ts`
- `mobile/src/features/assistant/knowledge/doctor.ts`
- `mobile/__tests__/doctor/doctor.test.tsx`, after moving its `usePollingInterval` test to `mobile/__tests__/lib/hooks.test.tsx`
- `.claude/commands/mob-doctor.md`
- Move `docs/mobile/DOCTOR_APP.md` and `DOCTOR_QA.md` to `docs/mobile/archive/`

## Edit
| File | Change |
|---|---|
| `app/(auth)/sign-in.tsx` | Remove the `SegmentedControl`, the doctor hint, the `mode` state, the demo doctor button and the divider above it. "Create patient account" is always shown. Nothing else moves or changes style. |
| `app/(auth)/_layout.tsx`, `app/index.tsx`, `LandingScreen.tsx` | Only what the new `homeFor` needs |
| `app/_layout.tsx` | Remove `<Stack.Screen name="(doctor)" />` |
| `session/guards.tsx` | `homeFor` returns `/home` for PATIENT, else `/sign-in` |
| `session/session.tsx` | `signIn(input)` and `signInDemo()` without a role. Any role other than PATIENT gives `auth.wrongRole`. |
| `types/session.ts` | `MOBILE_ROLES = ['PATIENT']` |
| `types/appointment.ts`, `queue.ts`, `doctor.ts`, `patient.ts` | Remove `DoctorAppointment*`, `QueueAction*`, `QueueEntry*`, `DoctorQueue*`, `DoctorProfile*`, `Schedule*`, `PatientSummary*`. Keep `QueuePriority` (trap 2). |
| `api/contract.ts`, `index.ts`, `queue.ts`, `auth.ts`, `queryKeys.ts` | Remove doctor parts |
| `api/mock/index.ts`, `api/mock/db.ts` | Remove doctor adapters and the demo doctor user; see trap 1 |
| `features/shared/AccountMenu.tsx` | `profilePath` is always `/profile` |
| `features/assistant/*` | Audience is `signedOut` or `patient`. Remove `live.doctorToday`, `live.nextPatient`, `live.queueSize`, doctor actions, starters and knowledge. Keep `live.doctors` (patients use it to find doctors). Update `knowledge/routes.ts`. |
| `i18n/en.ts` | Remove all `doctor.*` keys and the sign-in keys that only doctors used (`auth.mode.*`, `auth.demoDoctor`, `auth.doctorHint`, `auth.wrongRolePatient`, `auth.wrongRoleDoctor`, `profile.doctorReadOnly`). Keep `queue.doctor`, `book.*`, `search.*`, `landing.*`. |

## Traps
1. **The demo queue uses doctor helpers.** `autoAdvance()` in `api/mock/index.ts` calls `orderedQueue`, `queueActions`, `callNextFor`, `applyQueueAction` and `syncAppointmentFromQueue`. These keep the patient's live queue moving in demo mode. Keep them, with `QueueAction` as a private type of the mock.
2. **`PRIORITY_TONE` in `components/Badge.tsx` uses `QueuePriority`.** `Badge.tsx` is frozen, so keep the `QueuePriority` type in `types/queue.ts`.
3. `liveIntents.ts` imports `todayStats` from `features/doctor/logic`. Remove that import with the doctor intents.
4. `Doctor`, `PublicDoctor`, `Slot` and `DayAvailability` in `types/doctor.ts` are patient features. Keep them.
5. `bookFromSearch.ts` returns `patientsOnly` for other roles. Leave it; it is harmless and frozen.
6. Phones with an old doctor session must be cleaned. `restore()` already wipes a stored user whose role is not a mobile role. Add the test.

## One text on the landing page
The sixth hero message says "For doctors, too". It advertises the part that is being removed. Replace only these three strings in `heroMessages` in `i18n/en.ts`; the picture and layout stay:
- eyebrow `Doctors`, title `See when your doctor is available`, subtitle `Check the days and free times before you book.`

This is the only landing change in this step. Tell the owner about it in the step report.

## Tests to change
`mock.test.ts`, `golden.test.ts`, `store.test.tsx`, `knowledge.test.ts`, `multi-branch.test.tsx`, `account.test.tsx`, `restyle.test.tsx`, `helpers.ts`: remove doctor cases or turn "doctor signs in" into "a doctor is refused". Note every change in PROGRESS.md.

## Proof at the end
`git grep -nEi "DoctorQueue|DoctorAppointment|features/doctor|/doctor/|demoDoctor|signInDemo\('DOCTOR'" -- mobile/src` prints nothing.
