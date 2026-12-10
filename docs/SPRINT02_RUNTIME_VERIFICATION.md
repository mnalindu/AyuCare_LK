# Sprint 02 runtime verification follow-up

Checked on 2026-12-10 (Asia/Colombo), starting on `integration/sprint02-frontend` at `24e673bb60172180ee0197ed1def207e1d0a5dbe`.

The existing modules were not reimplemented. The frontend is responding. Backend startup, database-backed authentication and authenticated screenshots remain blocked by missing authorized database credentials. Browser automation was separately stopped by its policy engine before an application screenshot was captured.

## Repository state and preservation

The branch and reported commit match the prior delivery. The working tree, however, already differed from that commit when this follow-up began:

- Deleted `docs/SPRINT02_ARCHITECTURE.md`.
- Modified auth layout, mobile navigation, dialog focus handling and shared demo appointment seeds.
- Deleted auth-layout, dialog-accessibility, combined integration and resource-concurrency tests.
- Modified the shared demo-contract test to remove its schedule-seed case.

These ten pre-existing changes were preserved. Their backup patch is at `frontend/test-results/runtime/pre-existing-user-changes.patch` (ignored by Git). No reset, restore, history rewrite, main merge or remote push was performed. The historical 135-test result applies to the delivered commit, not to this altered working tree.

## Executed checks

| Check | Actual result |
| --- | --- |
| Node / npm | v25.6.0 / 11.8.0 |
| Frontend locked dependencies | Existing installation present; manifests/lockfile unchanged |
| Backend `npm.cmd ci --no-audit --no-fund` | PASS; 710 locked packages installed |
| Frontend `npm.cmd test` | PASS: 22 files, 124 tests |
| Frontend `npm.cmd run lint` | PASS; Next prints its existing next-lint deprecation notice |
| Frontend `npm.cmd run typecheck` | PASS |
| Backend `npm.cmd run db:generate` | PASS; Prisma Client 7.10.1 generated |
| Backend `npm.cmd run db:validate` | PASS; unchanged schema valid; this does not verify a DB login |
| Backend `npm.cmd run typecheck` | PASS |
| Backend `npm.cmd test` | PASS: 4 suites, 34 tests; isolated test stores, not live DB authentication |
| PostgreSQL Windows service | postgresql-x64-17 running |
| PostgreSQL TCP readiness | localhost:5432 accepting connections |
| Password-free authorized-connection probe | FAILED: `fe_sendauth: no password supplied` |
| Frontend IPv4 login | http://127.0.0.1:3000/login -> HTTP 200 |
| Frontend localhost login | http://localhost:3000/login -> HTTP 200 |
| Backend health | Port 3001 not serving; connection refused / HTTP 000 |
| Production build | Not rerun in this follow-up; prior delivery report records its build, and current source differs from that delivery |
| Authenticated appointment-to-queue browser workflow | NOT executed; database/backend prerequisite unavailable |
| Screenshots | NONE captured |

No dependency versions, Prisma schema, migration files, backend business logic or completed frontend modules were changed by this follow-up.

## Local environment preparation

At the start, neither backend dependencies nor `backend/.env` existed. No DATABASE_URL/PG connection environment variables or saved pgpass/pg_service files were configured. PostgreSQL requires a password, so database existence, table counts and migration status could not be authenticated or verified.

Created only ignored local configuration:

- `backend/.env`: development mode, port 3001, exact localhost/127.0.0.1 frontend origins, a cryptographically generated JWT secret, 900-second token TTL, and generated configuration for a reserved `.test` receptionist account. DATABASE_URL remains blank for authorized local configuration. **No staff account was created or verified.**
- `frontend/.env.local`: `BACKEND_API_URL=http://127.0.0.1:3001/api/v1`, existing cookie name and development secure-cookie setting.

Secrets were not printed or committed. Existing environment files would have been preserved. The explicit IPv4 backend URL avoids hostname ambiguity, but it does not replace the missing database login. The existing task-owned frontend development server was left running on port 3000.

## Required backend step

Set the authorized local PostgreSQL URL in `backend/.env`, without posting its password in chat:

```dotenv
DATABASE_URL=postgresql://AUTHORIZED_ROLE:URL_ENCODED_PASSWORD@127.0.0.1:5432/ayucare_db?schema=public
```

Use the actual authorized role, password and database; the line above is a template. Keep the generated local JWT secret. Then run from `backend`:

```powershell
npm.cmd run db:status
npm.cmd run db:check
# Only after the database is verified, use the existing development-only script.
# It creates a missing reserved .test account and does not overwrite an account.
npm.cmd run db:seed:dev
npm.cmd run db:verify-auth
npm.cmd run dev
```

If migration status reports pending migrations or a missing database, inspect that state before applying existing migrations. Do not reset an existing database or replace its schema/data. No migration was applied in this run.

Verify the actual API at http://127.0.0.1:3001/api/v1/health (expected 200 when started), not merely the backend root path. Development Swagger is http://127.0.0.1:3001/api/docs. The frontend uses the existing BFF and real authentication; no bypass, fake cookie or fabricated login was introduced.

## Frontend startup and localhost diagnosis

The existing development server is running at http://127.0.0.1:3000, and localhost also returned 200. If a new terminal reports EADDRINUSE, do not start another instance on the same port; use the existing listener or stop the verified project-owned process first.

Fresh startup, when the port is free:

```powershell
cd C:\Users\subas\Desktop\AyuCare_LK\frontend
npm.cmd run dev -- --hostname 127.0.0.1
```

Use development mode for local HTTP sign-in. The existing production cookie policy requires HTTPS; do not weaken it to make an HTTP production preview work. Stop a dev server before building against the same `.next` directory. A fresh private browser window can distinguish an old session/cookie problem from a connection failure without clearing existing demo records.

## Exact browser blocker

The browser inventory returned no connected browsers and the error:

> The browser access host is unavailable

The native computer-use fallback was initialized using the installed computer-use skill. When selecting/activating the returned Chrome window and requesting its state, the runtime stopped Computer Use with:

> Computer Use has been stopped for this turn because it could not determine the current browser URL on Windows with enough confidence to enforce policy.

Further UI actions were stopped. The risk is acting on an unintended browser destination when the policy engine cannot verify its URL; this was not bypassed through another automation method. No app page was visually inspected, no animation frames were assessed, and no screenshot capture is claimed.

The applicable computer-use guidance says: "If Computer Use reports that the turn ended or that the user stopped Computer Use, stop issuing app input." Skill: [computer-use SKILL.md](C:/Users/subas/.codex/plugins/cache/openai-bundled/computer-use/26.1120.50957/skills/computer-use/SKILL.md); [runtime guidance](C:/Users/subas/.codex/plugins/cache/openai-bundled/computer-use/26.1120.50957/docs/guidance.md).

## Manual browser and screenshot checklist

After real backend authentication works, open http://127.0.0.1:3000/login in the computer's browser. Sign in using the authorized synthetic receptionist credentials configured locally. Do not save the password in the browser or include it in screenshots. Compare rendered pages against the supplied Figma layout and navy/teal references; no new comparison was possible in this run.

The following are **suggested output paths only**, not existing screenshots:

| Required capture | Page/action | Suggested filename under docs/verification/screenshots/ |
| --- | --- | --- |
| Animated Staff Login | /login, before credentials are entered | 01-staff-login.png |
| Receptionist Dashboard | /dashboard or /reception | 02-reception-dashboard.png |
| Appointment Management | /appointments | 03-appointment-management.png |
| Appointment Booking | /appointments/new | 04-appointment-booking.png |
| Appointment Details | Open a synthetic appointment | 05-appointment-details.png |
| Doctor Schedule | /doctor-schedules | 06-doctor-schedule.png |
| Rescheduling | Details -> Reschedule, dialog open | 07-rescheduling.png |
| Cancellation | Details -> Cancel, dialog open before confirming | 08-cancellation.png |
| Queue Dashboard | /queue summary and serving card | 09-queue-dashboard.png |
| Patient Check-in | /queue/check-in, confirmed synthetic appointment selected | 10-patient-check-in.png |
| Patient Queue List | /queue table, status/doctor filters visible | 11-patient-queue-list.png |
| Call Next Patient | /queue after calling the next eligible patient | 12-call-next-patient.png |
| Waiting Room | /queue/waiting-room; no patient identity/contact information | 13-waiting-room.png |

Check desktop, tablet and mobile widths. Confirm sidebar/topbar placement, card counts, table scrolling, form/dialog bounds, visible focus and the original navy/teal theme. Use the browser or OS capture tool and save real captures at the chosen paths.

For the login orbit, observe a full approximately 30-second revolution: the hospital must remain stationary, all six icons must move clockwise and remain upright, arrows must move with the ring and the loop must not jump. Pause, confirm the positions remain fixed, resume and confirm motion continues. At mobile width, prioritize the usable form without horizontal overflow. Emulate `prefers-reduced-motion: reduce` in the browser's rendering tools; the orbit must remain static. Record actual observations, not just the presence of CSS rules.

For the complete workflow, book an available synthetic appointment, verify its list/details/schedule, confirm it, check in on the appointment date, verify the mock queue number and estimates, serve earlier FIFO entries, call/start/complete and verify waiting-room and appointment updates. Also verify cancellation and rescheduling release old slots and prevent invalid/duplicate operations. Same-day booking must obey the demo clinic's hours; after closing, use a future booking for booking/schedule checks and an already-confirmed appointment for today's arrival checks. Do not change the system clock or bypass authentication to force the browser demonstration.

## Remaining blockers and delivery

1. An authorized DATABASE_URL/password is required before backend startup, real account seeding/verification and protected-page walkthroughs can proceed.
2. Browser control must become available with a policy-verifiable URL, or the manual checklist must be performed by the user. All thirteen screenshots remain pending.
3. The pre-existing source/test reversions were intentionally not overwritten or committed; they differ from the historical 135-test delivery and should be reviewed before attributing that result to the current working tree.

This follow-up records executed checks and local setup only. It does not certify authenticated runtime/visual behavior, does not claim the 135-test suite was rerun, and does not create an empty fix commit. No GitHub push or main merge was performed.
