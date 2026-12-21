# Sprint 02 frontend–backend integration — in progress

Checked 2026-12-11 in an isolated worktree. The current worktree did not contain `AGENTS.md`; the user had explicitly revoked its prior instructions. This is an interim report, not a claim that all workflows are integrated.

## Completed and verified

- Existing Member 01/02 frontend sources and completed Sprint 02 backend sources were brought into this isolated worktree from their local branches **without a Git merge, commit or push**. Existing UI/theme and Sprint 01 Auth/Patient routes were preserved.
- Frontend dependencies installed with the existing lockfile (`npm ci`). Local ignored `.env.local` points the Next server to the running Docker backend at `http://127.0.0.1:3002/api/v1`; the previous default was port 3001.
- New authenticated `/api/backend/[...path]` BFF forwards only allowed resource roots, forwards the HttpOnly session token server-side, checks mutation origin, rejects malformed JSON/path traversal, and preserves backend statuses. No JWT is exposed to browser JavaScript.
- Existing Login/Patient BFF routes work against the Docker backend with a synthetic receptionist account: login, `auth/me`, patient registration, search and update all succeeded. Unauthenticated Sprint 02 BFF GET returned 401; backend health returned `ok`.
- Member 01/02 Appointment/Queue production route pages now render new backend-backed components rather than their browser-local mock services. Doctor dashboard, medical-history, encounter and prescription route pages are scaffolded against actual NestJS paths. These routes compile, but their live workflows are **not yet verified**.

## Actual checks

| Check | Result |
| --- | --- |
| Baseline frontend before integration edits | 26 Vitest files, 135 tests passed; lint and production build passed |
| After Login/Patient/BFF work | Targeted Auth/Patient/new BFF tests: 3 files, 19 tests passed |
| Current frontend typecheck, lint, production build | Passed; Next build emitted live Appointment, Queue and Clinical routes |
| Runtime synthetic Login/Patient via Next BFF and Docker backend | Passed: login, auth/me, create/search/update patient |
| Appointment/Queue/Clinical browser/API workflows | Not run yet; do not infer success from compilation |

## Partially complete / next work

- Appointment and Doctor Schedule pages call real APIs, but booking/search/reschedule/cancel and schedule creation need runtime verification and targeted tests. The backend has no doctor-directory endpoint; current UI derives doctor IDs from active schedules and displays an ID-based label.
- Queue pages call real check-in, walk-in, Call Next, status and prediction APIs, but live queue transitions and waiting-room privacy need end-to-end verification.
- Clinical pages call doctor-assignment, history, encounter and prescription APIs, but consultation/prescription workflows need runtime verification. The backend lacks an encounter-by-appointment read endpoint; the UI temporarily remembers newly created encounter IDs in session storage, so cross-device resume is unresolved.
- Existing mock-service files remain for historical demo tests; they are no longer imported by the production Sprint 02 route pages. New live components need focused UI/API tests. Existing baseline demo tests do not prove production integration.

## Remaining constraints

The Docker backend at port 3002 was running during these checks. Its PostgreSQL data was limited to synthetic QA records for this integration test. No database reset, migration edit, Docker/CI change, frontend redesign, Git merge, commit or push was performed. Future verification should use fresh synthetic records and avoid exposing JWTs or patient content in logs.
