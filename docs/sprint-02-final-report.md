# AyuCare LK — Sprint 02 final system report

Verified locally on 2026-12-20 using synthetic records. This is a development-system completion report, **not** a production clinical deployment or security certification.

## Project overview and Sprint 02 outcome

AyuCare LK is a role-protected outpatient clinic application. Sprint 02 extends the Sprint 01 staff login and patient-management foundation with doctor schedules, appointments, a live queue with advisory waiting-time predictions, consultations, medical history, and electronic prescriptions. The integrated Next.js frontend calls NestJS through same-origin authenticated BFF routes. Local Docker and CI/CD definitions cover both applications.

The requested synthetic BFF/API workflow, local automated suites, production builds, Docker startup/health and database persistence passed. Browser UI automation, remote GitHub Actions/GHCR publishing, staging deployment and HTTPS validation remain pending. No critical application defect was confirmed in this final verification.

## Implemented features

| Area | Available behavior |
| --- | --- |
| Staff access | JWT login, HttpOnly session cookie, role checks, guarded routes and backend authorization |
| Patients | Registration, search/list, detail and permitted updates |
| Doctor schedules | Weekly availability and conflict-protected schedule management |
| Appointments | Booking, overlap rejection, availability, rescheduling, cancellation and same-day check-in |
| Queue | Sequential doctor/day numbering, Call Next, transitions, walk-ins, advisory predictions and privacy-safe waiting-room output |
| Clinical | Assigned-doctor consultation, findings, medical history, encounter signing and completion |
| Prescriptions | Draft items, preview, doctor finalization and protection of issued records |
| Operations | Full-stack Docker Compose, Prisma migration gate, PostgreSQL volume, health checks, full-stack CI and publish-only GHCR CD definition |

## Technology stack and architecture

Next.js 15/React 19/TypeScript/Tailwind CSS power the frontend; NestJS 11/Node.js 24.18/TypeScript power the backend. Prisma 7.10.1 uses PostgreSQL 18.6. Vitest tests the frontend and Jest tests the backend. Docker Compose runs the local stack; GitHub Actions definitions cover CI and GHCR image publication.

```text
Browser → Next.js :3000 (same-origin /api/* BFF, HttpOnly session)
                    ↓ internal http://backend:3001/api/v1
                 NestJS API → Prisma → PostgreSQL :5432
                                     ↳ named persistent volume

Compose startup: healthy database → successful migrate deploy → healthy API → frontend
```

The browser never uses the container-only backend hostname. Local host ports 3000/3002 bind to loopback; PostgreSQL has no published host port. Staging is a separate template with its own database volume, not a deployment.

## Database structure and API references

The [Prisma schema](../backend/prisma/schema.prisma) defines `User`, `Patient`, `DoctorSchedule`, `Appointment`, `QueueEntry`, `QueuePrediction`, `ClinicalEncounter`, `ConsultationTiming`, `Prescription`, `PrescriptionItem` and `MedicalHistory`, plus role and lifecycle enums. Six migrations are in [backend/prisma/migrations/](../backend/prisma/migrations/). Appointment/queue/encounter relations and doctor/patient ownership are enforced by service authorization and database keys; migration deployment is forward-only.

See [Sprint 02 API contracts](./sprint-02-api-contracts.md) for paths, roles, statuses and examples; the [Postman collection](./postman/AyuCare-Sprint02.postman_collection.json) and [usage notes](./postman/README.md) are synthetic templates. The [backend report](./sprint-02-backend-report.md) records backend scope. Development-only Swagger is served at `/api/docs` when the backend is not in production mode; the production Docker backend does not expose Swagger.

## Intelligent queue prediction

The [prediction function](../backend/src/queue/prediction.ts) uses up to 20 valid, doctor-specific completed consultation durations from the previous 30 days. Durations outside 1–180 minutes are ignored. With at least three valid samples, the baseline is the ceiling of their median; otherwise the configured fallback (default 15 minutes, allowed 5–120) is used. Estimated wait combines the number ahead and estimated remaining time of an active consultation. Stored predictions include their basis, sample count, waiting-ahead count and generation time. These are **advisory estimates**, not promised appointment times. The public waiting-room response contains queue numbers/statuses/estimates only, never patient or clinical fields.

## Docker setup and persistence

Use the secret-free [Docker environment template](../.env.docker.example) to create an ignored `.env.docker` with new random URL-safe DB credentials and JWT secret. Keep existing DB name/user consistent with any existing volume. Set `SESSION_COOKIE_SECURE=false` only for loopback HTTP; use HTTPS and `true` for deployment. See the [root README](../README.md) for full commands.

```powershell
docker compose --env-file .env.docker config --quiet
docker compose --env-file .env.docker build
docker compose --env-file .env.docker up -d --no-build
docker compose --env-file .env.docker ps
```

The one-shot migration service runs `prisma migrate deploy` only after PostgreSQL is healthy. The backend waits for successful migration; the frontend waits for a healthy backend. The `postgres_data` named volume persists across ordinary restart/recreation. Never use `docker compose down -v` for data to retain, and review/backup before future migrations. The [staging runbook](../deploy/staging/README.md) requires a separate approved host and reviewed images.

## CI/CD configuration

The [CI workflow](../.github/workflows/web-ci.yml) has one job for PRs to `main` and pushes to `main`/`v*`: lockfile installs with npm cache, frontend lint/typecheck/Vitest/build, backend format/lint/typecheck/Jest/build against isolated PostgreSQL, migrations and both Docker builds. It uses read-only repository permissions and test-only credentials. The [CD workflow](../.github/workflows/web-cd.yml) is publish-only: after successful same-repository push CI, it checks out the exact tested commit, requires ancestry on trusted `main`, and publishes backend/frontend GHCR images tagged by full SHA and any matching `vX.Y.Z`. It does not deploy automatically.

Remote CI/CD is **not verified** by local YAML parsing. Before enabling delivery, observe the first remote `Full-stack checks` run, set the intended branch-protection requirement, verify GHCR package access and tags, then prepare an approved staging host, HTTPS proxy, restricted secrets, pre-migration backup, synthetic health checks and a schema-compatible rollback plan. No staging host or GitHub Environment was configured here.

## Final testing results

| Check | Actual result |
| --- | --- |
| Synthetic BFF/API workflow | Passed: login and role denial; patient create/update/read; schedule; appointment booking and overlap 409; reschedule/cancel; two check-ins and sequential queue positions; nonnegative explained prediction; waiting-room privacy; Call Next; medical history; encounter; prescription issue; consultation completion |
| Frontend/backend communication | Next.js BFF forwarded authenticated requests to the internal NestJS URL; `/login` returned 200, backend `/api/v1/health` returned 200 and unauthenticated `/api/auth/me` returned 401 |
| PostgreSQL persistence | Synthetic completed appointment still `COMPLETED` after DB/backend/frontend restart; no volume deletion or database reset |
| Docker startup/health | `docker compose config --quiet` and `up -d --no-build` passed; DB, backend and frontend healthy; migration job reported no pending migrations |
| Frontend automated tests | Vitest: **27 files, 140 tests passed** |
| Backend automated tests | Jest: **8 suites, 53 tests passed** against a fresh isolated PostgreSQL test database after all six migrations |
| Production builds | `npm run build` passed in frontend and backend |
| CI/CD and environment config | Both workflow YAML files parsed; one CI job, matching CD trigger and seven pinned action references; local and staging Compose templates parsed; local env/credential files are ignored |
| Docker image builds | Backend and frontend `:ci` images were built in Phase 12 from the same source, and remain present locally; not rebuilt in Phase 13 because application/Docker build inputs did not change |
| GitHub Actions, GHCR and staging | **Not run / not deployed** in this final verification |

The reproducible [final synthetic workflow script](../scripts/verify-sprint02-final.cjs) was run through the backend container against the running Docker stack; it generates random `.test` accounts and synthetic patient/clinical values. The isolated test database was temporary and separate from the local application database. This is an HTTP/BFF workflow test, not automated browser interaction.

## Known limitations and future improvements

- Browser UI automation and accessibility walkthroughs for every Sprint 02 screen remain to be done; API/BFF success does not prove every visual interaction.
- Remote CI, GHCR publication, staging deployment, HTTPS/proxy behavior, host health checks and rollback are unverified until infrastructure and approvals exist.
- The doctor directory is derived from schedules in the current UI; there is no dedicated doctor-directory API. Encounter resume across devices lacks an encounter-by-appointment read endpoint.
- Some historical browser-local demo services/tests remain in the repository; production Sprint 02 routes use the live BFF components. Remove or clearly separate demo-only paths in a later scoped task.
- Queue predictions are explainable heuristics, not clinical guarantees or an ML service. No medicine catalogue, dispensing/inventory or billing is implemented in this Sprint 02 scope.
- The system is not approved for real patient data or production clinical use. A security/privacy review, clinical validation, data retention policy and operational monitoring are future work.

**Final status:** Local Sprint 02 system verification completed with no final test failures or confirmed critical application defects. Deployment and browser UI acceptance remain pending, and no commit, push, merge, database reset or GitHub settings change was made in this phase.
