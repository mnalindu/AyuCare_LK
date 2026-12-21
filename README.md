# AyuCare LK

**Integrated Clinic & Dispensary Management System**  
**Sprint 01 foundation and Sprint 02 local full-stack verification**

AyuCare LK is a proposed web-based healthcare management platform for primary-care clinics and attached dispensaries in Sri Lanka. The platform aims to connect patient registration, appointments, clinical consultations, electronic prescriptions, pharmacy inventory, dispensing, billing, and reporting through secure, role-based workflows.

> **Project status:** Sprint 02 passed local synthetic system verification, but AyuCare LK remains under development and is not a production clinical deployment. See the [Sprint 02 final report](./docs/sprint-02-final-report.md) for implemented scope, actual tests and deployment blockers. Older sections below retain Sprint 01 planning context.

## Sprint 01 goal

Establish a functioning full-stack foundation and demonstrate this workflow using **synthetic patient data**:

**Staff login → Protected dashboard → Patient registration → PostgreSQL persistence → Patient search → View/edit patient**

### Sprint 01 scope

- NestJS API foundation, configuration, request validation, and API documentation.
- Staff authentication and basic role-based access control (RBAC).
- PostgreSQL database setup with Prisma ORM and migrations.
- Patient creation, retrieval, search, and update APIs.
- Next.js staff login, dashboard, and patient management interfaces.
- Frontend–backend integration, automated tests, and an end-to-end demonstration.

### Beyond Sprint 01

Sprint 02 implemented appointments and queues, consultations, and electronic prescriptions. Medicine inventory, dispensing, POS/billing, reporting and the following wider innovations remain future work:

1. **Intelligent Queue & Waiting-Time Prediction** — estimated consultation waiting times.
2. **Secure QR Patient Journey Pass** — secure, authorized visit tracking across service points.
3. **Multilingual Medication Instructions** — clinically reviewed Sinhala, Tamil, and English instructions.
4. **Offline-Resilient Clinic Operations** — safe synchronization of selected low-risk operations during connectivity interruptions.

These innovations are **not Sprint 01 or Sprint 02 implementation commitments**; the Sprint 02 queue prediction is an explainable heuristic, not an ML service.

## Technology stack

| Layer | Technology | Purpose |
|---|---|---|
| Staff frontend | Next.js, React, TypeScript | Staff web UI |
| Styling | Tailwind CSS | Responsive UI and shared styles |
| Backend | NestJS, Node.js, TypeScript | REST APIs and business logic |
| Database | PostgreSQL | Relational data storage |
| ORM | Prisma | Database schema, queries, and migrations |
| Authentication | JWT with backend authorization guards | Staff authentication and protected endpoints |
| API documentation | Swagger / OpenAPI | API exploration and integration |
| Testing | Jest and project-configured UI/E2E tools | Automated verification |
| Collaboration | Git, GitHub, Jira | Version control and sprint tracking |

## Proposed architecture

```text
Staff Web App (Next.js)
          |
       HTTPS / REST
          |
NestJS API (modular monolith)
   |             |
Auth / RBAC    Patient module
   |             |
   +------ Prisma ORM
                |
           PostgreSQL
```

The initial deployment model is a **modular monolith**: one backend application with clearly separated business modules. Backend authorization is required even when the frontend hides restricted controls.

## Repository layout

The expected structure is shown below. The actual repository may evolve as development proceeds.

```text
ayucare-lk/
├── frontend/             # Next.js application (Member 01 / Member 02)
├── backend/              # NestJS application (Member 03 / Member 04)
│   ├── src/
│   │   ├── auth/
│   │   ├── patients/
│   │   └── ...
│   └── prisma/           # Prisma schema and migrations (location may vary)
├── docs/                 # Requirements, architecture, API and test documentation
└── README.md
```

## Sprint 01 work allocation

| Member | Workstream | Main deliverables |
|---|---|---|
| **01** | Frontend foundation and authentication UI | Next.js setup, login screen, protected dashboard, shared layout |
| **02** | Patient management UI | Register, list, search, view, and edit patient screens |
| **03** | Backend foundation and authentication | NestJS setup, staff login, JWT guards, RBAC, Swagger |
| **04** | Database and patient APIs | PostgreSQL/Prisma, User/Role/Patient data models, patient APIs |

All members contribute to integration, documentation, testing, and review. Actual contributions and pull requests should reflect the work performed by their authors.

## Getting started (local development)

### Full-stack Docker (Sprint 02 Phase 11)

The root `docker-compose.yml` runs PostgreSQL, a one-shot Prisma migration job, the NestJS backend, and the Next.js frontend. The frontend is available at `http://localhost:3000` and the API health endpoint at `http://localhost:3002/api/v1/health` by default; both ports bind to loopback only. PostgreSQL is not published to the host. Browser requests use the same-origin Next.js `/api/*` routes; only the Next.js container uses `BACKEND_API_URL=http://backend:3001/api/v1` internally. Never set this URL to `localhost` inside a container.

Copy `.env.docker.example` to the Git-ignored `.env.docker`, replace both placeholder secrets with independent strong random values, and keep `POSTGRES_DB` and `POSTGRES_USER` consistent with an existing Docker volume. Use URL-safe characters for `POSTGRES_PASSWORD`, since Compose constructs the Prisma connection URL from it. For loopback HTTP, set `SESSION_COOKIE_SECURE=false`; for an HTTPS deployment, set it to `true` and set `FRONTEND_ORIGINS` to the exact public frontend origin. Do not commit or print `.env.docker` or output of `docker compose config` without `--quiet`.

```powershell
Copy-Item .env.docker.example .env.docker
# Edit .env.docker locally before continuing.
docker compose --env-file .env.docker config --quiet
docker compose --env-file .env.docker build
docker compose --env-file .env.docker up -d --no-build
docker compose --env-file .env.docker ps
```

The database keeps the existing `ayucare-sprint02_postgres_data` named volume. `migrate` waits for a healthy database and executes `prisma migrate deploy`; the backend waits for successful migrations, and the frontend waits for a healthy backend. Review migration SQL and back up important data before upgrades. Never use `docker compose down -v` on a database you want to retain. `docker compose restart db backend frontend` preserves the volume. No staff accounts are created automatically; seed only synthetic development accounts using the documented backend tooling.

To repeat the synthetic appointment-to-queue-to-consultation smoke check against the running stack, use `Get-Content -Raw scripts/verify-docker-fullstack.cjs | docker exec -i ayucare-sprint02-backend-1 node` in PowerShell. It creates synthetic `.test` staff/patient records in the Docker database. Do not use it against a production database. See [Sprint 02 progress](./docs/sprint-02-progress.md) for actual Phase 11 verification results.

### Full-stack CI/CD (Sprint 02 Phase 12)

The existing [CI workflow](./.github/workflows/web-ci.yml) now runs frontend and backend checks in one job on pull requests to `main` and pushes to `main` or `v*` tags. It installs from both lockfiles, caches npm downloads, runs frontend lint/typecheck/tests and backend format/lint/typecheck/tests against an isolated PostgreSQL service, builds both applications, then builds both Docker images. CI uses test-only credentials and read-only repository permissions; no deployment secrets are provided to pull requests. The required status-check name is now **Full-stack checks**.

The existing [CD workflow](./.github/workflows/web-cd.yml) remains publish-only: after a successful same-repository CI **push** run, it verifies the tested commit is on `main` and publishes matching `backend` and `frontend` GHCR images tagged `sha-<full commit>`, plus a matching `vX.Y.Z` tag if present. It does not deploy automatically. [Staging Compose](./deploy/staging/compose.yml) and its [runbook](./deploy/staging/README.md) are templates for a separately approved host; no host, GitHub Environment, registry access, HTTPS reverse proxy, or deployment secrets are configured here. Before deployment, configure those requirements, protect **Full-stack checks** on `main`, review migrations and take a database backup, then verify both image SHAs and health checks. Local verification results and outstanding requirements are recorded in [Sprint 02 progress](./docs/sprint-02-progress.md).

### Final Sprint 02 verification (Phase 13)

The local synthetic appointment-to-queue-to-consultation workflow passed through the Next.js BFF, including conflict rejection, rescheduling/cancellation, queue prediction, waiting-room privacy, medical history and prescription finalization. Frontend Vitest passed **140/140** tests and backend Jest passed **53/53** against an isolated PostgreSQL test database; both production builds passed. Docker services remained healthy and a completed synthetic appointment persisted after restart. Reproduce the synthetic workflow with `Get-Content -Raw scripts/verify-sprint02-final.cjs | docker exec -i ayucare-sprint02-backend-1 node` in PowerShell, but **never against a production database**. See the [final report](./docs/sprint-02-final-report.md) for the evidence and untested/deployment requirements. Browser UI automation and remote GitHub Actions/GHCR/staging execution were not performed.

### Prerequisites

- Node.js and npm compatible with the repository's `package.json` requirements.
- PostgreSQL server running locally (or a secure development database).
- Git and a code editor such as VS Code.
- Optional: pgAdmin 4 for database inspection, and Postman for API testing.

> **Security:** Never publish real passwords, JWT secrets, access tokens, `.env` files, or real patient information. Use synthetic data for development and demos.

### 1. Clone or open the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd ayucare-lk
```

If you already have the project locally, open that project instead. Do not clone over existing working files.

### 2. Configure PostgreSQL

Create a **development-only** database named `ayucare_db` in pgAdmin or PostgreSQL. Configure the database credentials locally; do not put them into this README.

### 3. Backend environment

The backend is in `backend/`. Copy its `.env.example` to `.env` and set your local database credentials and a unique JWT secret:

```dotenv
NODE_ENV=development
PORT=3001
FRONTEND_ORIGINS=http://localhost:3000
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/ayucare_db?schema=public
JWT_ACCESS_SECRET=YOUR_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
```

In PowerShell, run `Copy-Item .env.example .env` from the backend folder, then edit `.env`. URL-encode special characters in the database password. The backend validates these settings at startup. Do not commit `.env`.

### 4. Install backend dependencies and prepare the database

Run these commands from `backend/`:

```powershell
cd backend
npm ci
npm run db:validate
npm run db:status
npm run db:generate
```

If `db:status` reports pending migrations, review the existing database and migration SQL before applying them with `npx prisma migrate deploy`. Do not reset an existing database. To log in, configure a synthetic development staff account as described in the [backend README](./backend/README.md) and run `npm run db:seed:dev`.

Then start the backend:

```powershell
npm run start:dev
```

The backend health endpoint is `http://localhost:3001/api/v1/health` and Swagger is at `http://localhost:3001/api/docs` in development.

### 5. Frontend environment and startup

The frontend defaults to `http://localhost:3001/api/v1`. If the backend runs at another address, copy `frontend/.env.example` to `frontend/.env.local` and set:

```dotenv
BACKEND_API_URL=http://localhost:3001/api/v1
```

In a second terminal, from the repository root, run:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. For checks, run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` separately in each application folder. A successful build does not verify database-backed login and patient flows; test those after configuring the local database.

## Sprint 02 backend Docker (optional)

The backend and a **separate** PostgreSQL development database can run with [docker-compose.yml](./docker-compose.yml). Frontend remains local and is not containerized. The Docker database uses a named volume, is reachable inside Compose as `db:5432`, and does **not** publish PostgreSQL port 5432 to the host. The API binds to `127.0.0.1:3002` by default, leaving the existing local backend and PostgreSQL configuration unchanged.

From the repository root, copy [.env.docker.example](./.env.docker.example) to an ignored `.env.docker`, replace both placeholder secrets with unique URL-safe random values, and run:

```powershell
docker compose --env-file .env.docker config --quiet
docker compose --env-file .env.docker build
docker compose --env-file .env.docker up -d
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs migrate --tail 50
Invoke-RestMethod http://127.0.0.1:3002/api/v1/health
```

Compose waits for database health, runs `prisma migrate deploy` once via a migration service, then starts the backend. It does not seed a staff login in production mode. For local API workflow checks, create **synthetic** staff/patient records deliberately in this Docker database and use the Postman collection under [docs/postman/](./docs/postman/). To stop containers without deleting data, use `docker compose --env-file .env.docker stop`. Restart with `up -d` and verify data again. **Never run `docker compose down -v`**; the named database volume persists across ordinary stops/restarts. Non-Docker `backend/.env` and `npm run dev` continue to work independently.

## Sprint 02 backend CI

The backend-only GitHub Actions workflow is [web-ci.yml](./.github/workflows/web-ci.yml). It runs formatting, lint, typecheck, migrations, complete backend tests, production build and Docker image build against a disposable CI PostgreSQL service. It does not use the laptop database or repository secrets. See [Sprint 02 CI notes](./docs/sprint-02-ci.md) for manual `main` branch-protection settings, the required **Backend checks** status and local verification limits. Frontend CI is not included.

## Sprint 02 backend delivery and report

The publish-only [Backend CD workflow](./.github/workflows/web-cd.yml) is prepared to publish GHCR SHA/release-tag images after successful trusted-branch CI. It does **not** deploy automatically: approved staging infrastructure and secrets are not configured. A dedicated [staging Compose template](./deploy/staging/compose.yml) and [manual deployment/rollback guide](./deploy/staging/README.md) are ready for a future approved environment. See the [Sprint 02 backend report](./docs/sprint-02-backend-report.md) for implemented endpoints, actual local verification, CI/CD status, limitations and frontend handoff. No GHCR publication or staging deployment has been verified yet.

## Sprint 01 API contract (target)

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `POST` | `/auth/login` | Sign in an active staff user | Public |
| `GET` | `/auth/me` | Return current authenticated staff profile | Authenticated |
| `POST` | `/auth/logout` | Apply the implemented logout strategy | Authenticated |
| `POST` | `/patients` | Register a patient | Authorized staff |
| `GET` | `/patients` | List/search patients | Authorized staff |
| `GET` | `/patients/:id` | View one patient | Authorized staff |
| `PATCH` | `/patients/:id` | Update allowed patient fields | Authorized staff |

Append the configured API prefix (for example `/api/v1`) to these paths. Actual DTO fields, response shapes, and endpoint availability must be checked in Swagger or the source code. Do not assume a stateless JWT is immediately revoked by logout unless a revocation mechanism is implemented.

## API verification with Postman

1. Start PostgreSQL and the NestJS backend.
2. Call `POST /auth/login` with **seeded development staff** credentials.
3. If JWT bearer authentication is used, set the access token in Postman's **Authorization → Bearer Token** field.
4. Call `POST /patients` with a valid **synthetic** patient payload conforming to the actual DTO.
5. Verify the record with `GET /patients` and `GET /patients/:id`.
6. Update a permitted field using `PATCH /patients/:id`; retrieve it again to verify persistence.
7. Confirm the saved record in PostgreSQL using pgAdmin or Prisma Studio.
8. Check negative cases: invalid data (`400`), missing/invalid authentication (`401`), insufficient permission (`403`), and missing patient (`404`), as applicable to the implementation.

Do not paste credentials or tokens into screenshots, documentation, issues, or commits.

## Testing and quality

Sprint 01 testing should cover:

- **Unit tests:** authentication logic, validation, patient services, and permissions.
- **Integration tests:** Prisma/PostgreSQL operations, API guards, and patient persistence.
- **End-to-end tests:** login → dashboard → registration → search → edit.
- **Security checks:** rejected unauthorized requests and no sensitive fields in responses.

Use **test-driven development (Red → Green → Refactor)** when implementing new rules: write a failing test, make it pass, then improve the implementation without changing its behavior.

Typical commands (run in the relevant application directory; check available scripts first):

```bash
npm test
npm run build
npm run lint
```

Report test results based on commands actually executed; do not assume they passed.

## Sprint 01 Definition of Done

- [ ] Staff login works with a real development database user.
- [ ] Protected dashboard enforces the expected authentication behavior.
- [ ] Patient registration stores synthetic data in PostgreSQL.
- [ ] Patient list and search display database-backed records.
- [ ] Patient details can be retrieved and permitted fields updated.
- [ ] Input validation and basic error handling work.
- [ ] Unauthorized/forbidden access is handled correctly.
- [ ] Backend and frontend build and relevant tests pass.
- [ ] README, API documentation, and Jira issue statuses are updated.
- [ ] A complete local Sprint 01 demonstration has been verified.

## Project management

Sprint 01 is planned as **Project Foundation & Patient Management**, with a proposed two-week duration. Jira is used to track epics, user stories, acceptance criteria, tasks, blockers, and sprint progress. Mark an issue *Done* only when its acceptance criteria and test evidence have been verified.

## Data protection and project disclaimer

AyuCare LK is a software engineering project and is **not yet a production-ready clinical system**. Patient records, prescribing, dispensing, payments, offline synchronization, and multilingual medical instructions require further validation, security assessment, clinical oversight where applicable, and compliance review before real-world deployment.
