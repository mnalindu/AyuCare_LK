# AyuCare LK — Sprint 02 backend report

Status as of 2026-12-11. This report distinguishes local verification from remote CI/CD and staging deployment.

## Implemented backend

NestJS modules: staff authentication/RBAC, patient management, doctor schedules and appointments, queue and rule-based wait prediction, clinical encounters/medical history, and electronic draft/issued prescriptions. PostgreSQL 18 and Prisma 7.10.1 are used. The backend has a multi-stage Docker image and separate Docker development database. Frontend screens, pharmacy inventory/dispensing, billing, automatic diagnosis and medication recommendations are not implemented.

## Actual HTTP endpoints

Base path `/api/v1`. See [API contracts](./sprint-02-api-contracts.md) and [Postman collection](./postman/AyuCare-Sprint02.postman_collection.json) for DTOs, roles and examples.

| Area | Implemented methods and paths |
| --- | --- |
| Health/auth | `GET /health`; `POST /auth/login`; `GET /auth/me`; `POST /auth/logout` |
| Patients | `POST, GET /patients`; `GET, PATCH /patients/:id` |
| Schedules | `GET, POST /doctor-schedules`; `GET /doctor-schedules/availability`; `PATCH /doctor-schedules/:id` |
| Appointments | `POST, GET /appointments`; `GET, PATCH /appointments/:id`; `POST /appointments/:id/reschedule`, `/cancel`, `/no-show`, `/check-in`, `/encounter` |
| Queue | `POST /queue/walk-ins`, `/queue/call-next`; `GET /queue`, `/queue/:id`; `POST /queue/:id/call`, `/start`, `/complete`, `/skip`, `/requeue`, `/cancel`, `/recalculate`; `GET /waiting-room` |
| Clinical | `GET /doctors/me/patients`; `GET, POST /patients/:id/medical-history`; `GET, PATCH /encounters/:id`; `POST /encounters/:id/sign`, `/complete`; `GET, POST /encounters/:id/prescriptions` |
| Prescriptions | `GET /prescriptions/:id`, `/prescriptions/:id/preview`; `PATCH /prescriptions/:id`; `POST /prescriptions/:id/items`, `/prescriptions/:id/issue`; `PATCH, DELETE /prescriptions/:id/items/:itemId` |

Existing JWT and role guards protect non-public routes. The waiting-room API is intentionally public but omits patient identifiers and medical details. Clinical and medical-history access is doctor-assignment checked; pharmacists can read issued prescriptions only.

## Database and migrations

Six additive Prisma migrations are present. The isolated local `ayucare_sprint02_test` reported all 6 current and no live-schema difference on 2026-12-11. The separate Docker `ayucare_docker_dev` applied all 6 and later reported no pending migrations. The laptop's development PostgreSQL database was not used for CI and was not reset. No existing migration was edited during final QA. Staging requires a separate `ayucare_staging` database and reviewed backup before migration.

## Actual test and Docker results

- Isolated local backend: 8 Jest suites, **53/53 tests passed**; Prisma validation, migration status/schema comparison, formatting, lint, typecheck and production build passed.
- Prior local CI-equivalent checks: formatting, lint and typecheck passed; CI workflow YAML parsed. No GitHub-hosted run has occurred.
- Current local Docker smoke: backend and PostgreSQL healthy; `/api/v1/health` returned `ok`; Docker migration service reported no pending migrations; a synthetic patient record persisted after restart/recreation. Phase 06 additionally verified synthetic staff login and Appointment, Queue, Clinical and prescription API flows through the Docker backend.
- CD workflow YAML and trusted-commit gate Bash syntax parsed locally. Staging Compose configuration parsed locally. **No GHCR image was published and no staging deployment was performed.**

## CI/CD status and staging

[Backend CI](../.github/workflows/web-ci.yml) tests PRs to `main`, pushes to `main`, and `v*` tag pushes against an isolated PostgreSQL service. [Backend CD](../.github/workflows/web-cd.yml) can publish `sha-<full commit>` and `vX.Y.Z` GHCR tags only after a successful same-repository push CI run and an ancestor-of-`main` check. Actions are SHA-pinned; publishing uses only the scoped `GITHUB_TOKEN` and Buildx cache. These workflows have **not** run on GitHub in this task, so remote status remains unverified. No deployment credentials are hardcoded.

Approved staging infrastructure is not configured. [Staging Compose](../deploy/staging/compose.yml) and [deployment/rollback instructions](../deploy/staging/README.md) are prepared, but deployment is **pending**. Rollback of an application image requires compatibility with already-applied forward-only migrations; never reset or silently reverse a database migration.

## Known limits and frontend handoff

Queue waits are advisory rule-based estimates, not promises. Prescriptions use doctor-entered medicine text because no medicine master exists. `/health` checks the API process; pair it with database health and a database-backed query. The Postman collection was parsed but not manually executed in Postman. No remote CI run, GHCR publication, staging accessibility or rollback was verified.

Frontend integration remains pending: wire existing login/session handling to protected Appointment, Queue and Clinical APIs; honor RBAC, Asia/Colombo dates, pagination/status transitions and clinical-data privacy; add UI loading/error states and verify full-stack synthetic flows. No frontend source was changed in this backend phase.
