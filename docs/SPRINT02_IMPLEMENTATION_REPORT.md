# AyuCare LK Sprint 02 implementation report

Report date: 2026-12-10 (Asia/Colombo). Validated code commit: `6fe1c2563c92093946cd972800fe0d8f2f4fb784`.

Member 01 and Member 02 frontend work is implemented and integrated locally. Final validation passed: 26 test files / 135 tests, ESLint, TypeScript and the production build. The local development preview returned HTTP 200 for login and HTTP 307 authentication redirects for appointments and the waiting room. Real sign-in still requires the existing backend; no fake login was introduced.

The report and architecture runbook are delivered in a final documentation-only commit after the validated code commit. The final delivery hash is the integration branch HEAD and is provided in the completion message; the source-tip and implementation ledger below intentionally describe the exact code that was validated. `git log -1 --format=fuller` identifies the documentation delivery commit.

## 1. Repository inspection

Used the original working clone at C:/Users/subas/Desktop/AyuCare_LK. It contained original Git metadata, 136 tracked files and a clean working tree. Initial feature/appointment-management-ui and main were at cc5d8bb, the merged Sprint 01 snapshot containing origin/dev's a29e933 ancestor. Origin remains https://github.com/mnalindu/AyuCare_LK.git. No application or Git repository was initialized; no Sprint 01 history was fabricated.

Inspected routes/layouts, package scripts and lockfile, authentication/session/BFF clients, RBAC, reusable UI, global CSS/Tailwind, patient and dashboard features, tests, backend inventory/startup instructions and team ownership notes. Ran git status, branch -a, remote -v and log --oneline -15. Appointment, doctor-schedule and queue features were missing. Detailed initial findings are in [inspection notes](SPRINT02_INSPECTION.md).

Versions stayed locked: Next.js 15.5.29 from the existing lockfile, React/TypeScript/Tailwind/Lucide/React Hook Form/Zod/Vitest. Execution environment: Node v25.6.0, npm 11.8.0, Windows PowerShell. No package or framework upgrade was made.

## 2. Sprint 01 functionality preserved

Existing login/logout/me BFF routes, HttpOnly session handling, real patient BFF/CRUD, patient registration/details/edit/search and existing staff dashboards remain. Receptionists receive their new dashboard; other roles retain their original views. Existing authentication and patient tests remain and pass. Backend business logic, Prisma models/migrations, Docker and CI files were untouched. Package.json and package-lock.json were unchanged. Existing Git author identity and normal commit dates were retained.

## 3. Shared UI design

Retained the Figma sidebar/topbar/content structure, overview cards, forms and tables. Applied navy #102F3A, secondary blue #205260, light teal #E8F5F4, canvas #F6F9FA, white surfaces, heading #163842, muted #64748B and border #DCE6E9. Action teal is #0C8080; the original reference #0D8585 remains an illustration accent. The action shade improves calculated contrast with white from 4.458:1 to 4.757:1. Semantic success/warning/error colors remain distinct.

Reused existing UI primitives and added shared page/panel/action/resource-state components, role-aware navigation, session guards, keyboard focus handling and responsive toast sizing. No unrelated clinical module was added. See [architecture and runbook](SPRINT02_ARCHITECTURE.md).

## 4. Staff login

Implemented desktop split-screen branding/illustration on the left and existing real sign-in on the right, tablet sizing and mobile form priority. Preserved the login POST, session cookies, dashboard redirect, email/password validation, loading/errors and visibility toggle. Login now verifies an existing session with auth/me before automatically redirecting, allowing rejected cookies to reach sign-in again. Unsupported encryption/audit assertions were removed. The existing access-request preview now truthfully says that it sends nothing and cannot create an account. Unsupported remember-me or reset destinations were not added.

## 5. Healthcare orbit

Original SVG hospital stays outside the rotating layer. Six evenly spaced calendar, user-plus, shield, clipboard, receipt and analytics icons use a clockwise 30-second linear ring and equal counter-rotation to stay upright. SVG directional arrows, outlines, glow and shadows implement the workflow concept without the red annotation, static reference image, GIF, video or animation library. Pause/resume and prefers-reduced-motion static CSS are present. Unit tests verify six stages, hospital DOM placement and pause/resume state. Actual animated frames/reduced-motion emulation were not visually reviewed because browser control was unavailable/blocked.

## 6. Member 01 completion

Implemented typed appointment models/filters/inputs, shared fictional patients/doctors, persistent mock service, live reception summaries/upcoming list, paginated management table, name/doctor/ID search, date/doctor/status filters, badges, searchable selectors, validated booking, daily/rolling-seven-day schedule, available/booked/unavailable slots, details/audit timestamps, explicit confirmation, reschedule/cancel dialogs, slot release and retained cancellations. Duplicate submissions, conflicts, past/invalid dates/times and unavailable doctors are rejected. Completed, cancelled and checked-in records cannot be rescheduled/cancelled. Loading, empty, error/retry, success and keyboard states are implemented.

Reusable components include AppointmentTable, AppointmentForm, AppointmentFilters, AppointmentStatusBadge, AppointmentSummaryCards, AppointmentDetailsCard, DoctorScheduleCalendar, TimeSlotPicker, PatientSelect, DoctorSelect, RescheduleAppointmentDialog and CancelAppointmentDialog. Exact services and future adapter are documented in [Member 01 notes](SPRINT02_MEMBER01.md) and [appointment API proposal](SPRINT02_APPOINTMENT_API.md).

## 7. Member 02 completion

Implemented typed queue models, shared confirmed-appointment eligibility, synthetic queue state, live summaries, patient/appointment search, assigned-doctor confirmation, mock numbers, duplicate prevention, paginated/searchable/filterable/sortable queue, badges, confirmed transitions, per-doctor FIFO call-next/start/skip/requeue/complete/cancel, active-consultation conflict prevention, dynamic illustrative waiting estimates/progress, protected privacy-limited waiting room and fullscreen. Controlled ten-second refresh, mutation/storage events, offline/reconnect, cleanup, retry/loading/error/empty and notifications are implemented.

Reusable components include QueueSummaryCards, QueueTable, QueueSearchBar/QueueFilters, QueueStatusBadge/Actions/Dialog, PatientCheckInForm, CallNextPatientCard, WaitingRoomDisplay, EstimatedWaitTime and QueueProgressIndicator. Actual backend numbering and intelligent prediction remain outside this frontend scope. See [Member 02 notes](SPRINT02_MEMBER02.md) and [queue API proposal](SPRINT02_QUEUE_API.md).

## 8. Created and modified files

Appendix B lists every changed source/test/documentation file with A (added) or M (modified), including the final documentation delivery. There are 98 affected files. Generated builds, node_modules, credentials and environment files are excluded. No backend, dependency, Docker or CI change is included.

## 9. Implemented page URLs

Base development URL: http://127.0.0.1:3000. Login responds in the running preview; protected pages require real sign-in.

| URL path | Implementation |
| --- | --- |
| /login | Redesigned real staff login and orbit |
| /dashboard | Receptionist view; other original staff dashboards preserved |
| /reception | Receptionist dashboard and quick actions |
| /appointments | Appointment management/search/filters |
| /appointments/new | Booking, optional doctorId/date/time preselection |
| /appointments/[id] | Details, confirm, reschedule, cancel and same-day check-in link |
| /doctor-schedules | Daily/weekly availability and booking links |
| /queue | Summary, queue list, current doctor queue and transitions |
| /queue/check-in | Check-in, optional appointmentId handoff |
| /queue/waiting-room | Authenticated queue-number display |
| /patients, /patients/new, /patients/[id], /patients/[id]/edit | Preserved real Sprint 01 patient pages |

The existing /api/auth and /api/patients endpoints were preserved. Scheduling/queue HTTP endpoints below are proposals only.

## 10. Actual branch tips at code validation

| Branch | Full commit hash |
| --- | --- |
| `feature/sprint02-ui-foundation` | `ffce6c1eeccb889ef5f5f3d54c2b3dd24d929c41` |
| `feature/appointment-management-ui` | `466ba1a75d5b3339e74baa2806bc106d7dc713ff` |
| `feature/intelligent-queue-ui` | `439c953145a1717227aa239438b49795d0e54331` |
| `integration/sprint02-frontend` | `6fe1c2563c92093946cd972800fe0d8f2f4fb784` |
| `main` | `cc5d8bb903acf76450a2d4fb3233a2aebd62c93c` |

The integration branch receives only documentation after this source tip. Both final member tips and the maintained foundation were verified as ancestors of integration. Member 02 contains no Member 01 feature commits/imports, and Member 01 contains no queue feature implementation. Shared maintenance was merged to both original branches. Main and origin/main both remain cc5d8bb903acf76450a2d4fb3233a2aebd62c93c.

## 11. Actual incremental commits

Appendix A records all 48 implementation, testing, documentation and legitimate merge commits through the validated code tip, with full hashes and messages. Work was committed incrementally after validation rather than delivered as one fabricated commit. No author identity/date change, rewrite, forced reset, empty implementation commit, remote push or main merge was used. The final documentation-only delivery commit is identified by HEAD and the completion message.

## 12. Shared foundation hashes

Initial verified branch fork: `8772cbd4a9720226ff374dcf13cd4f5049020bef` (83 passing tests). Seed maintenance: 7758a3c, with 84-test full suite and independent build passing. Maintained foundation tip: `ffce6c1eeccb889ef5f5f3d54c2b3dd24d929c41`, adding verified session recovery and backported modal focus handling. Both members start at the same original fork and include the same subsequent shared maintenance commits.

## 13. Deficiencies identified and fixed

| Verified finding | Evidence and correction |
| --- | --- |
| Access-request success claimed delivery without an API; login made unsupported security claims | Existing code/API inspection; truthful local-preview/help text replaces those claims |
| Node 25 native storage placeholder shadowed test storage | New storage tests failed with localStorage.clear not a function; deterministic test-only Storage implementation fixes the environment |
| Appointment filters retained page two | Regression failed before the fix; pagination remounts on changed filters and test passes |
| JSX apostrophe blocked Member 01 lint/build | Actual lint/build failure; corrected text and successful rerun |
| Another appointment for an already-waiting patient appeared eligible | Reproduced failing service test; eligibility now applies the same active-patient rule as check-in |
| Initial synthetic appointments violated doctor hours/weekends | Reproduced failing shared test; times and open dates now match the schedule template |
| Dialog callback updates stole field focus | Reproduced failing focus test; stable callback ref prevents focus-effect restart, with trapping/restoration tests |
| Rejected session cookie redirected login back into protected flow | Reproduced failing auth-layout test; only backend-verified active sessions auto-redirect |
| Reference action teal had 4.458:1 contrast with white | Source calculation; darker action token gives 4.757:1 |
| Mobile toast sizing could exceed viewport; tablet illustration sizing needed refinement | Source layout review; inset toast bounds, tablet orbit sizes, heading semantics and text separators corrected |
| Old task-owned dev helper produced timed-out protected-route smoke requests after branch/build changes | Restarted the verified helper; fresh login 200 and both protected checks 307 succeeded |

Member-specific fixes remain on original member branches; shared seed/auth/focus maintenance was synchronized into both and integration. Integration retains final shared style and handoff changes.

## 14. Actual lint result

Final `npm.cmd run lint`: exit 0, no ESLint warnings or errors. Next.js prints a deprecation notice for next lint; no package upgrade was made. Earlier Member 01 unescaped-entity failure was fixed. Foundation and standalone member validation also ran lint/build checks as recorded in their notes.

## 15. Actual TypeScript result

Final `npm.cmd run typecheck`: exit 0 after the final production build. TypeScript also passed during each feature stage and shared maintenance. Branch switching once left stale generated Next route types; only verified generated .next/types were removed before independent typechecking. No source workaround or weakened strict typing was used.

## 16. Actual tests

Final `npm.cmd test`: **26 files / 135 tests passed**, exit 0, on `6fe1c2563c92093946cd972800fe0d8f2f4fb784`.

| Validation point | Executed passing result |
| --- | --- |
| Original baseline | 13 files / 78 tests |
| Initial shared foundation | 15 files / 83 tests |
| Shared schedule maintenance | 15 files / 84 tests; failing seed regression fixed |
| Final shared auth/focus targeted checks | 7 files / 28 tests |
| Member 01 full feature suite plus baseline | 18 files / 100 tests before later common maintenance |
| Member 01 final targeted checks | 5 files / 22 tests after common auth/focus maintenance |
| Member 02 full feature suite plus baseline | 19 files / 107 tests before later common maintenance |
| Member 02 final targeted checks | 6 files / 29 tests after common auth/focus maintenance |
| Combined feature/integration target | 8 files / 44 tests before final auth maintenance |
| Final combined suite | 26 files / 135 tests |

Coverage includes booking/form validation, selectors, search/filter/pagination, conflicts, availability, details, reschedule/cancel, summaries, check-in/eligibility/duplicates, FIFO/transitions/completion, wait estimates, privacy, polling/offline/errors, storage rollback, stale-response rejection, keyboard focus and real-session guard behavior using test doubles only inside Vitest.

## 17. Actual production build

Final `npm.cmd run build`: **PASS**, exit 0, on `6fe1c2563c92093946cd972800fe0d8f2f4fb784`. All appointment, schedule, reception and queue routes appear in the successful Next production route table. Separate foundation, Member 01 and Member 02 builds passed during their validation; later common fixes received targeted branch tests and final integrated build coverage. Builds include Next's lint/type validation; explicit final lint/typecheck commands also passed.

`npm.cmd ci` successfully installed locked frontend dependencies. Sandbox-only attempts were blocked by npm cache, esbuild path resolution and Google Fonts access; authorized reruns succeeded. These were distinguished from source defects. Production builds fetch the existing Next Google Fonts when not cached.

## 18. Figma consistency review

Source/design-reference review retains the original navigation/content layout, overview cards, appointment/reception table/form placement and spacing hierarchy, recolored navy/teal. It does not copy the original burgundy/pink palette or invent unrelated clinical screens. This is a source-based review against the supplied images, not a pixel comparison of rendered application screenshots.

## 19. Responsive and motion verification

Source and component review cover desktop/tablet/mobile classes, bounded inner table scrolling, min-width constraints, mobile navigation trapping, toast insets, form/modal states, fixed orbit aspect ratio, stationary hospital placement, upright counter-rotation, pause state and reduced-motion CSS. Real application screenshots at desktop/tablet/mobile widths were **not completed**. The browser host was unavailable; native Chrome recovery reached the existing browser but tab actions were twice blocked by detected user input, so automation stopped. No app visual, browser animation, hydration-console or full contrast certification is claimed. These remain manual QA items once browser access and backend are available.

## 20. Appointment-to-queue verification

Three integrated tests execute booking -> list -> pending-not-eligible -> confirmation -> eligible appointment -> check-in -> shared attendance link -> queue position/estimate -> FIFO call -> waiting-room number -> consultation start/complete -> same appointment COMPLETED. They also verify queue cancellation releases the link, appointment cancellation frees availability, completed records are not duplicated, and combined navigation retains both modules. Earlier demo entries are served first under FIFO. Tests use synthetic records and a test clock; running authentication is never bypassed.

Fresh read-only runtime HTTP checks returned login 200, appointments 307 to /login?reason=session_expired and waiting room 307 to the same destination. No cookie, credential or fake session was supplied. Authenticated live workflow review was blocked by the absent backend.

## 21. Proposed backend API contracts

Typed opt-in HTTP factories implement the same service interfaces through existing clientFetch, separate from explicitly selected mock implementations. There is no HTTP-error-to-mock fallback. Proposed base /api/scheduling includes appointments list/details/create/confirm/reschedule/cancel, patient/doctor options, schedules/availability, queue list/details/eligible-appointments/check-in/call-next/status/estimate and waiting-room payload.

[Appointment API details](SPRINT02_APPOINTMENT_API.md) and [queue API details](SPRINT02_QUEUE_API.md) provide exact methods, payload/response types, statuses, authentication/CSRF and error handling. These endpoints are **not implemented**. Future backend work must own authorization, doctor assignment, conflicts, idempotency, queue numbering and atomic appointment/queue transactions. Intelligent prediction is outside this frontend work.

## 22. Remaining limitations and blockers

- Existing backend was not configured/running in this checkout: no backend .env or installed dependencies were present and localhost:3001 health checks failed. Real sign-in and protected live walkthroughs need the existing PostgreSQL/backend setup and provisioned staff account.
- Application visual review was blocked as described above. Unit/service/HTTP checks do not substitute for a signed-in browser review at all widths.
- Synthetic state is browser/profile/origin local. Storage events and polling are not remote multi-user synchronization or cross-tab transaction locks. Multi-key rollback is not a database transaction.
- Schedules/options and consultation durations are fictional templates. Estimates are illustrative, not an actual AI backend. Same-day booking/check-in demonstrations obey clinic hours and appointment-date eligibility.
- Access-request form remains a truthful non-submitting preview; account creation/reset/remember-me backends were not invented.
- No deployment, remote push or PR was performed. Production hosting, server scheduling APIs and real intelligent algorithms remain future integration work.

## 23. Run and demonstrate

The task-owned development helper is running at http://127.0.0.1:3000. Fresh startup when the port is free:

```powershell
cd C:\Users\subas\Desktop\AyuCare_LK\frontend
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1
```

Follow [backend startup/account instructions](../backend/README.md); do not hardcode credentials. Then sign in as a provisioned receptionist, open /appointments/new, book/confirm a fictional appointment, review schedules/details, open the check-in handoff on today's appointment, check in, call/start/complete for its doctor and inspect the waiting room. After closing time, book a future slot or use an existing confirmed appointment for today's arrival demonstration. Use [the runbook](SPRINT02_ARCHITECTURE.md) for exact routes, persistence keys, date rules and test commands. Stop a development server before running a production build against the same .next directory.

## 24. Git push and PR instructions

All work remains local. Review the branch graph/diffs and obtain team approval before pushing. The exact push commands and recommended member/foundation/combined PR bases are in [Git delivery instructions](SPRINT02_ARCHITECTURE.md#git-delivery). The combined PR targets the team's approved integration branch, not an automatic merge to main. Include the actual test/build results and backend/browser limitations in its description. No remote PR URL exists from this run.

## Appendix A. Full implementation commit ledger

The final documentation-only delivery commit follows this validated implementation ledger.

| Full hash | Message |
| --- | --- |
| `c9d410297cdfcff0545b930064da2ce4f93adc0a` | style(ui): establish navy and teal design system |
| `b8fa274c580b348ac899a0d93edc6ff5fc73c6e8` | feat(auth-ui): redesign staff sign-in page |
| `2c21e930b8b80ff5820a211b60911ac299779994` | feat(auth-ui): add animated healthcare workflow orbit |
| `8772cbd4a9720226ff374dcf13cd4f5049020bef` | feat(shared): establish appointment and queue integration contracts |
| `a9087bfa2fbff7e62d29708c2888db5d127a4022` | feat(appointments): initialize appointment feature structure |
| `9441748fac5981d96cf7df600e868dfcf32dbf04` | feat(appointments): add mock data and service adapters |
| `e233fb7457401ce7e9f66bb9e485d31ee2c9a99e` | feat(reception): complete receptionist dashboard |
| `72f34664d9f93eafb78de2e5613f2e44646618f7` | feat(appointments): implement appointment management page |
| `f6e43cc64782dfc146ebd681633d7f650b2296db` | feat(appointments): add search filters and status indicators |
| `ac8daa602d71d407691ef15a757be9b9758dc260` | feat(appointments): add patient and doctor selectors |
| `2831314d777ff0157ff4ad8eec7a1a9f980951a0` | feat(appointments): implement booking form and validation |
| `e9f5fa6257fd8baa8b6391627637190c4aa14af8` | feat(schedule): implement doctor schedule and availability |
| `0dd91dc676c06fde916df4e48980a3af1fb73845` | feat(appointments): implement appointment details page |
| `c10186d8bb683815acc9145a2aaf440cfcb68aa4` | feat(appointments): implement appointment rescheduling |
| `162358fac69e5b616a7e1a3bc941f8a50644dc09` | feat(appointments): implement appointment cancellation |
| `94017284bb7054a250f1ad9b14422987b296bb30` | feat(appointments): improve reusable components and UI states |
| `2e4f3c66ab4b582dba2cb085832af45a28944bcb` | feat(appointments): prepare backend API integration |
| `866ac44f808f69971506b750af053658062ce471` | test(appointments): cover appointment management workflows |
| `14d7475424032b7d670718ff99eeadefba34b2e2` | fix(appointments): reset filtered pagination and correct JSX text |
| `242c901eb8e3d328dd3f38fd2a91df2947b293c3` | docs(appointments): document frontend implementation and API contracts |
| `93d5c1726cce1b63041ede2dbd00c78db61b8a29` | feat(queue): initialize queue feature structure |
| `27a50ce487e63defe838bb6ac17f0f9f4f09286b` | feat(queue): add synthetic queue data and mock services |
| `c2517af1aa658be1bd8c444aa026f51adf908523` | feat(queue): implement queue management dashboard |
| `14d7afecc7ce9dfe09251e806bbebf58609cfc1e` | feat(queue): implement patient check-in interface |
| `581af391dcfe708bdb2480d715b69fa90a6850b1` | feat(queue): implement patient queue list and filters |
| `5eaeea102cc671ddc4ae89212bea2b1c159fb065` | feat(queue): implement queue status management |
| `556757431b8e6e8aa4d2b2ac9009815f5f0368bc` | feat(queue): implement call next patient workflow |
| `bd21b8043f5330589e880d41680551cd47ecc806` | feat(queue): display dynamic estimated waiting times |
| `88a339d1ad30d4051faa1d06172380241d0e778a` | feat(queue): implement waiting room display |
| `6323a819bc6ce79643424c3eb2e996cdb9185b6f` | feat(queue): implement dynamic queue refresh |
| `569e319ede94d0d86e01a8a79ed2d1c73f3e6297` | feat(queue): improve reusable components and UI states |
| `c34875df0a5d11e46ce69d0fd24e79c54bcddc20` | feat(queue): prepare backend API integration |
| `e04f05ca45f945eeacaf59b772c5972e7f219304` | test(queue): cover queue management workflows |
| `fbf7e224e481895bf841e9366c7983aae496f185` | fix(queue): exclude patients with active queue entries from eligibility |
| `14f5c6d8816fe2b486e39292506516f463d9dc06` | docs(queue): document frontend implementation and API contracts |
| `7758a3c9e38b46251e227d9878cd13167d67551e` | fix(shared): align synthetic appointments with clinic schedules |
| `4a5d8310fde16b99987ee2abef292fde7cf46439` | merge(shared): synchronize validated clinic schedule seeds |
| `7492c269f0b9220253b6d57994a3007278d1576f` | merge(shared): synchronize validated clinic schedule seeds |
| `87a4b025797f4e9f42539179dd711ce49dd00a17` | merge(appointments): integrate Member 01 frontend |
| `6a99b61bf1d9450b120c4307259d9cf178ab64cb` | merge(queue): integrate Member 02 frontend |
| `87bc9fcfa8b9103cca61a91384659666e9e08e6f` | feat(integration): connect appointment and queue frontend workflows |
| `dfeed881d406a81910e5ea67965189c13740191b` | fix(ui): preserve dialog focus and trap mobile navigation |
| `762cfdaade95a7e84c845013c99dec98672de2a3` | test(shared): verify resource refresh concurrency and cleanup |
| `3295e2a365181cf37717c3fa96c951ffcc95a7bc` | style(ui): refine sprint02 responsive layouts and visual consistency |
| `ffce6c1eeccb889ef5f5f3d54c2b3dd24d929c41` | fix(shared): stabilize session recovery and modal focus |
| `466ba1a75d5b3339e74baa2806bc106d7dc713ff` | merge(shared): synchronize session and accessibility fixes |
| `439c953145a1717227aa239438b49795d0e54331` | merge(shared): synchronize session and accessibility fixes |
| `6fe1c2563c92093946cd972800fe0d8f2f4fb784` | merge(shared): synchronize final verified member fixes |

## Appendix B. Complete file inventory

A = added; M = modified. Includes this report, runbook and README documentation delivery. Generated outputs and installed dependencies are excluded.

| Status | File |
| --- | --- |
| M | `README.md` |
| A | `docs/SPRINT02_APPOINTMENT_API.md` |
| A | `docs/SPRINT02_ARCHITECTURE.md` |
| A | `docs/SPRINT02_IMPLEMENTATION_REPORT.md` |
| A | `docs/SPRINT02_INSPECTION.md` |
| A | `docs/SPRINT02_MEMBER01.md` |
| A | `docs/SPRINT02_MEMBER02.md` |
| A | `docs/SPRINT02_QUEUE_API.md` |
| M | `frontend/src/app/(auth)/layout.tsx` |
| M | `frontend/src/app/(auth)/login/page.tsx` |
| A | `frontend/src/app/(staff)/appointments/[id]/page.tsx` |
| A | `frontend/src/app/(staff)/appointments/error.tsx` |
| A | `frontend/src/app/(staff)/appointments/layout.tsx` |
| A | `frontend/src/app/(staff)/appointments/loading.tsx` |
| A | `frontend/src/app/(staff)/appointments/new/page.tsx` |
| A | `frontend/src/app/(staff)/appointments/page.tsx` |
| M | `frontend/src/app/(staff)/dashboard/page.tsx` |
| A | `frontend/src/app/(staff)/doctor-schedules/page.tsx` |
| A | `frontend/src/app/(staff)/queue/check-in/page.tsx` |
| A | `frontend/src/app/(staff)/queue/error.tsx` |
| A | `frontend/src/app/(staff)/queue/layout.tsx` |
| A | `frontend/src/app/(staff)/queue/loading.tsx` |
| A | `frontend/src/app/(staff)/queue/page.tsx` |
| A | `frontend/src/app/(staff)/queue/waiting-room/page.tsx` |
| A | `frontend/src/app/(staff)/reception/page.tsx` |
| M | `frontend/src/app/globals.css` |
| A | `frontend/src/components/auth/HealthcareOrbitAnimation.tsx` |
| M | `frontend/src/components/layout/mobile-nav.tsx` |
| A | `frontend/src/components/layout/navigation.ts` |
| M | `frontend/src/components/layout/sidebar.tsx` |
| A | `frontend/src/components/layout/sprint-access.tsx` |
| A | `frontend/src/components/layout/sprint-guard.tsx` |
| M | `frontend/src/components/layout/staff-shell.tsx` |
| M | `frontend/src/components/layout/topbar.tsx` |
| M | `frontend/src/components/ui/dialog.tsx` |
| M | `frontend/src/components/ui/toast.tsx` |
| A | `frontend/src/components/ui/workspace.tsx` |
| A | `frontend/src/features/appointments/components/appointment-details-card.tsx` |
| A | `frontend/src/features/appointments/components/appointment-details.tsx` |
| A | `frontend/src/features/appointments/components/appointment-filters.tsx` |
| A | `frontend/src/features/appointments/components/appointment-form.tsx` |
| A | `frontend/src/features/appointments/components/appointment-management.tsx` |
| A | `frontend/src/features/appointments/components/appointment-status-badge.tsx` |
| A | `frontend/src/features/appointments/components/appointment-summary-cards.tsx` |
| A | `frontend/src/features/appointments/components/appointment-table.tsx` |
| A | `frontend/src/features/appointments/components/cancel-appointment-dialog.tsx` |
| A | `frontend/src/features/appointments/components/doctor-schedule-calendar.tsx` |
| A | `frontend/src/features/appointments/components/doctor-schedules.tsx` |
| A | `frontend/src/features/appointments/components/reception-dashboard.tsx` |
| A | `frontend/src/features/appointments/components/reschedule-appointment-dialog.tsx` |
| A | `frontend/src/features/appointments/components/selectors.tsx` |
| A | `frontend/src/features/appointments/components/time-slot-picker.tsx` |
| A | `frontend/src/features/appointments/services/http-adapter.ts` |
| A | `frontend/src/features/appointments/services/mock-service.ts` |
| A | `frontend/src/features/appointments/types.ts` |
| A | `frontend/src/features/appointments/validation.ts` |
| M | `frontend/src/features/auth/components/auth-split-card.tsx` |
| M | `frontend/src/features/auth/components/auth-visual-panel.tsx` |
| M | `frontend/src/features/auth/components/login-form.tsx` |
| M | `frontend/src/features/auth/components/signup-form.tsx` |
| A | `frontend/src/features/queue/components/call-next-patient-card.tsx` |
| A | `frontend/src/features/queue/components/estimated-wait-time.tsx` |
| A | `frontend/src/features/queue/components/patient-check-in-form.tsx` |
| A | `frontend/src/features/queue/components/queue-dashboard.tsx` |
| A | `frontend/src/features/queue/components/queue-filters.tsx` |
| A | `frontend/src/features/queue/components/queue-progress-indicator.tsx` |
| A | `frontend/src/features/queue/components/queue-status-actions.tsx` |
| A | `frontend/src/features/queue/components/queue-status-badge.tsx` |
| A | `frontend/src/features/queue/components/queue-status-dialog.tsx` |
| A | `frontend/src/features/queue/components/queue-summary-cards.tsx` |
| A | `frontend/src/features/queue/components/queue-table.tsx` |
| A | `frontend/src/features/queue/components/waiting-room-display.tsx` |
| A | `frontend/src/features/queue/selectors.ts` |
| A | `frontend/src/features/queue/services/http-adapter.ts` |
| A | `frontend/src/features/queue/services/mock-service.ts` |
| A | `frontend/src/features/queue/types.ts` |
| A | `frontend/src/features/queue/use-queue-refresh.ts` |
| A | `frontend/src/lib/demo/appointments.ts` |
| A | `frontend/src/lib/demo/dates.ts` |
| A | `frontend/src/lib/demo/store.ts` |
| A | `frontend/src/lib/demo/use-resource.ts` |
| A | `frontend/src/types/scheduling.ts` |
| M | `frontend/tailwind.config.ts` |
| A | `frontend/tests/appointments/selectors.test.tsx` |
| A | `frontend/tests/appointments/service.test.ts` |
| A | `frontend/tests/appointments/workflows.test.tsx` |
| A | `frontend/tests/auth/auth-layout.test.tsx` |
| M | `frontend/tests/auth/auth-split-card.test.tsx` |
| A | `frontend/tests/auth/healthcare-orbit.test.tsx` |
| A | `frontend/tests/components/dialog-accessibility.test.tsx` |
| A | `frontend/tests/integration/sprint02.test.ts` |
| A | `frontend/tests/lib/demo-contract.test.ts` |
| A | `frontend/tests/lib/use-demo-resource.test.tsx` |
| A | `frontend/tests/queue/guard.test.tsx` |
| A | `frontend/tests/queue/refresh.test.tsx` |
| A | `frontend/tests/queue/service.test.ts` |
| A | `frontend/tests/queue/workflows.test.tsx` |
| M | `frontend/tests/setup.ts` |
