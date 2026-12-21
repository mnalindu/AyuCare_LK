# Sprint 02 frontend architecture and runbook

This is the existing AyuCare LK Next.js application. Sprint 01 real authentication and patient CRUD remain in place. Sprint 02 appointment and queue workspaces explicitly use fictional browser-local records. No backend scheduling endpoints, database models, migrations, Docker files or CI workflows were added or changed.

## Shared foundation

`src/types/scheduling.ts` defines the appointment-to-queue boundary: appointmentId, patientId, doctorId, appointmentDate, appointmentTime and appointmentStatus. `src/lib/demo/appointments.ts` is the single appointment repository used by both independent features. It owns fictional patients/doctors and initial appointments; the queue module never imports the appointment feature.

`src/lib/demo/store.ts` validates persisted records with Zod and raises actionable storage errors. It does not silently reset invalid data. Same-document mutation events and same-origin browser storage events notify subscribers. `use-demo-resource.ts` coalesces refreshes, ignores stale responses when selectors change and cleans up listeners. All dates and appointment times use Asia/Colombo. Initial appointments respect doctor hours, lunch, Saturday closing and Sunday closure.

| Token | Combined UI value |
| --- | --- |
| Dark navy | #102F3A |
| Action teal | #0C8080 |
| Illustration accent teal | #0D8585 |
| Secondary blue | #205260 |
| Light teal | #E8F5F4 |
| Canvas / surface | #F6F9FA / #FFFFFF |
| Heading / muted text | #163842 / #64748B |
| Border | #DCE6E9 |

The action teal was slightly darkened from the reference to improve white-text contrast from 4.458:1 to 4.757:1. Shared tokens remain in the existing Tailwind configuration and global CSS. Success, warning and error semantics retain their existing palette. The fixed 248px sidebar, 64px topbar, card summaries, overview tables and form structure follow the supplied Figma layouts. Unrelated clinical screens were not implemented.

## Sign-in and orbit

`components/auth/HealthcareOrbitAnimation.tsx` contains an original stationary SVG hospital, six Lucide workflow icons and SVG directional arrows. CSS rotates the outer ring clockwise for 30 seconds per revolution and counter-rotates each icon at the same rate to keep it upright. The hospital is outside the animated layer. A pause/resume control and prefers-reduced-motion static fallback are included. An explicit square aspect ratio prevents shifts; icon bounds stay inside the ring.

Desktop uses a 52/48 split, tablet uses two columns and a smaller orbit, and mobile prioritizes the form. The real login POST, HttpOnly cookie session, password visibility, Zod validation, error/loading states and dashboard destination remain. Active-session redirects now verify auth/me so rejected cookies can reach login again. Staff access requests remain a clearly labelled local preview; no request or account creation is claimed. Remember-me and password-reset links were not invented.

## Member 01: appointments

`features/appointments` owns typed models, Zod booking validation, mock and proposed HTTP adapters, reusable selectors, summary cards, filters, table, booking form, details, schedule calendar and reschedule/cancel dialogs. Booking is synchronous within one browser mutation before returning its Promise, allowing the adapter to recheck conflicts before saving. Services reject invalid/past dates or times, unavailable doctors, occupied slots and simultaneous patient bookings. A ref and disabled submission state prevent rapid duplicate form submissions.

New bookings are PENDING. Staff explicitly confirm them in details. Rescheduling releases the old slot; cancellation retains the record and releases availability. Completed/cancelled or checked-in appointments cannot be edited through these operations. Summary counts and schedules derive from stored records rather than separate mutable counters. Other staff dashboards and real patient pages remain available.

API contract: [proposed appointment API](SPRINT02_APPOINTMENT_API.md). These endpoints do not exist yet; the opt-in HTTP adapter is not selected by the UI and has no mock fallback.

## Member 02: queue

`features/queue` owns typed entries/statuses, local services, pure summary/estimate selectors, search/filter/table components, check-in, call-next, status confirmation, waiting-room display and controlled refresh. Eligible appointments are confirmed for today, assigned to an available doctor and have no linked attendance or active patient entry. Check-in derives doctor assignment from the canonical appointment and validates the selected patient.

Queue numbers are synthetic daily A-001-style references, never backend allocations. FIFO order is per doctor. Only one CALLED or IN_CONSULTATION entry is allowed per doctor. Skipped patients return to the tail using a monotonic timestamp. Completed and cancelled queue records remain in history. Historical dates are read-only.

Estimates use position, a fictional 15/20-minute consultation duration and elapsed time of the current consultation. They are labelled estimates and are not an intelligent prediction backend. Polling schedules its next ten-second timeout after refresh completion, pauses offline, resumes on reconnect, handles errors and removes timers/listeners on unmount. Resource refreshes also react to local mutations and storage events.

API contract and transitions: [proposed queue API](SPRINT02_QUEUE_API.md). Real server numbering, locking, idempotency, transactional writes and prediction algorithms remain future work.

## Shared workflow and persistence

1. Book a fictional appointment in Member 01; it appears in the list as PENDING.
2. Confirm it in details. For today's date, the Check in patient link opens Member 02 with that appointment selected.
3. Check-in links queueEntryId on the same stored appointment and adds a queue record. No copied appointment repository exists in the queue feature.
4. Queue summaries, positions and estimates update. Call next selects the earliest waiting entry for the selected doctor.
5. Waiting-room numbers update; start and complete consultation through valid transitions.
6. Completion marks the same appointment COMPLETED. Queue cancellation releases the link; appointment cancellation after release frees its schedule slot.

Keys: `ayucare.demo.appointments.v1` and `ayucare.demo.queue.v1`. Local queue writes attempt to restore the appointment snapshot if queue persistence fails. This is not a database transaction or a cross-tab lock. State is specific to browser, profile and origin: localhost and 127.0.0.1 have separate stores. There is no remote multi-user synchronization. Do not put real patient information in the demo. To intentionally restart a demo, clear both demo keys together; do not clear authentication cookies or real patient data.

## Authentication and display privacy

All new pages retain the existing protected staff layout and additionally verify identity/role using the backend auth/me endpoint. Admins and receptionists manage appointment/queue operations; doctors read, and pharmacy/cashier roles do not receive new scheduling access. Check-in and reception are management-only. Browser-readable profile cookies do not authorize new routes. Authentication doubles exist only in Vitest; no login bypass was added to the running application.

The waiting-room route remains authenticated. It hides staff navigation/profile chrome and uses a whitelisted payload containing queue numbers, doctor/room, estimates and progress. Patient names, contacts, IDs, appointment IDs and medical notes are excluded. Tests assert this privacy boundary.

## Run and demonstrate

From the repository's frontend directory on Windows:

```powershell
npm.cmd ci
# Optional: copy only when no local frontend environment exists.
if (-not (Test-Path -LiteralPath .env.local)) { Copy-Item .env.example .env.local }
npm.cmd run dev -- --hostname 127.0.0.1
```

Open http://127.0.0.1:3000/login. The default BFF backend URL is http://localhost:3001/api/v1. Follow [the existing backend setup instructions](../backend/README.md) to configure PostgreSQL, backend environment, dependencies and an authorized synthetic receptionist account. This run did not create backend credentials or modify backend configuration. Use your provisioned account; no hardcoded demo login exists.

For a complete new-booking-to-check-in demonstration, use a free time on today's clinic schedule. After closing time, create a future appointment or use an existing confirmed appointment for today's check-in demonstration. Future bookings become eligible on their appointment date. Earlier waiting demo entries must be served or skipped before a later new entry is called for the same doctor.

Production validation/start:

```powershell
npm.cmd run build
npm.cmd run start
```

Production cookies retain the existing HTTPS secure-cookie requirement. Use development mode for the local HTTP demonstration.

## Routes

| Route | Behavior |
| --- | --- |
| /login | Real staff sign-in, split design and orbit |
| /dashboard | New reception view for receptionist; other staff views preserved |
| /reception | Appointment summary and reception quick actions |
| /appointments | Search/filter/pagination and actions |
| /appointments/new | Validated synthetic booking |
| /appointments/[id] | Details, confirmation, reschedule/cancel, check-in handoff |
| /doctor-schedules | Daily and rolling-seven-day availability |
| /queue | Summary, list, filters, serving and transitions |
| /queue/check-in | Confirmed appointment selection; optional appointmentId query |
| /queue/waiting-room | Protected display containing queue numbers |
| /patients, /patients/new, /patients/[id], /patients/[id]/edit | Existing real Sprint 01 patient workflows |

## Tests and limitations

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Vitest tests services, forms, selectors, lists, details, dialogs, summaries, transitions, waiting-room privacy, polling, storage rollback, stale responses, role guards and combined workflows. Test storage is deterministic and browser-shaped because Node 25's native storage placeholder shadows JSDOM. It is used only by tests.

See the [implementation report](SPRINT02_IMPLEMENTATION_REPORT.md) for executed results, source/branch hashes, all implementation commits and file inventory. Application visual review was not completed: the browser connection host was unavailable and native Chrome automation was blocked by detected user input. No desktop/tablet/mobile screenshots of the application are claimed. Source review covers responsive structure, orbit bounds, motion CSS and contrast calculations; protected live walkthroughs also require the backend, which was not running on port 3001.

## Git delivery

Main and remote refs were not modified. Foundation, Member 01 and Member 02 work remain separate. Shared maintenance was merged into both member branches; the local integration branch contains both final tips. Existing Git identity and dates were retained. No history rewrite, fabricated authorship, empty implementation commit or automatic push was used.

After team approval, review and push the branches explicitly:

```powershell
git status
git log --oneline --graph --all
git push -u origin feature/sprint02-ui-foundation
git push -u origin feature/appointment-management-ui
git push -u origin feature/intelligent-queue-ui
git push -u origin integration/sprint02-frontend
```

These commands are instructions only; they were not executed. Member PRs can use the shared foundation as a review base. The combined PR should target the team's approved integration branch (dev if still approved), with its foundation/member dependencies reviewed first. Do not automatically merge it into main. Include actual checks and the browser/backend limitations in the PR description.
