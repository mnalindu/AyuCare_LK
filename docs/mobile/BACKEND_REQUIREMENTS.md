# Backend requirements for the mobile app (for the backend member)

Today the backend (Sprint 01) has staff auth and patients only. For the mobile app to be **fully synchronized** with the hospital system, the following is needed. Until then the app runs on the mock adapter. Mobile calls the backend **directly** (`/api/v1`), so CORS is not an issue for native apps, but HTTPS is required in production.

## 1. Data model additions (Prisma)
- `DoctorProfile` (id, userId → User with role DOCTOR, fullName, specialty, registrationNumber?, doctorLetter, consultationMinutes, isActive). Doctor name/specialty do not exist today.
- `PatientAccount` (id, patientId unique → Patient, email unique, passwordHash, isActive, lastLoginAt, failedLoginCount, lockedUntil).
- `Appointment`, `QueueEntry` and `DoctorSchedule` per `docs/sprint02/ARCHITECTURE.md` §3, §5 (statuses and transitions are the single shared contract with the web).
- `RefreshToken` (hash only, rotation, revokedAt, deviceName?) and optional `DeviceToken` (for push later).

## 2. Auth
- Add `PATIENT` as a principal type (separate token audience or role claim). `POST /auth/mobile/login` (email + password, `{ accessToken, refreshToken, user: {id, role, fullName} }`), `POST /auth/refresh` (rotation, reuse detection), `POST /auth/logout` (revokes refresh token), `POST /auth/change-password`.
- Doctors use the existing staff credentials; login response must include `role`.
- Patient claim: `POST /auth/patient/claim` `{ patientNumber, dateOfBirth, phone, email, password }` → verifies against `Patient`; generic failure message; throttled (e.g. 5/min/IP) and locked after repeated failures. Optionally a clinic-side "invite" flow is safer; decide with the supervisor.
- `POST /auth/forgot-password`, `POST /auth/reset-password` (token by email/SMS; needs a mail/SMS provider decision).
- Access token 15 min, refresh 30 days with rotation. Rate limiting and lockout on all login routes. No personal data or tokens in logs.

## 3. Patient endpoints (scoped by JWT `sub`, never by id in the URL)
| Method | Path | Notes |
|---|---|---|
| GET | `/me` | profile, patientNumber |
| PATCH | `/me/profile` | only phone, email, address |
| GET | `/me/appointments?status=&page=` | own only; includes `canCancel`, `canReschedule` |
| POST | `/me/appointments` | `{doctorId, date, time, reason?}`; 409 when slot taken |
| POST | `/me/appointments/:id/cancel` | `{reason?}` |
| POST | `/me/appointments/:id/reschedule` | `{date, time}` |
| GET | `/doctors` | public-safe: id, fullName, specialty (+ optional `nextAvailableDate`) |
| GET | `/doctors/:id/slots?date=` | free/taken only, no patient info: `[{ time: "HH:mm", available: boolean }]` |
| GET | `/doctors/:id/availability?from=&to=` | added by the mobile app: free slot count per day for the date strip, `[{ date, freeCount }]` |
| GET | `/me/queue` | today's entry, position (count ahead), estimate; no other patients' data |
| POST | `/me/devices` | push token (later) |

## 4. Doctor endpoints (scoped to the doctor's own profile)
| Method | Path | Notes |
|---|---|---|
| GET | `/doctor/me` | profile |
| GET | `/doctor/appointments?from=&to=&q=` | own only; includes `allowedActions` |
| PATCH | `/doctor/appointments/:id/status` | NO_SHOW / COMPLETED |
| GET | `/doctor/patients/:id/summary` | only if the patient has an appointment with this doctor; minimal fields |
| GET | `/doctor/queue` | own queue for today |
| POST | `/doctor/queue/call-next` | atomic (transaction/row lock), 409 if already in consultation |
| PATCH | `/doctor/queue/:id/status` | start / complete / skip; includes `allowedActions` |
| GET | `/doctor/schedule?from=&to=` | blocks, leave days, slot counts |

## 5. Rules for the backend member
- Ownership checks on every query (filter by principal, not only by role guard). Add tests proving patient A cannot read patient B and doctor A cannot read doctor B's queue.
- Reuse the same service layer for web staff endpoints and mobile endpoints so there is one set of business rules (transitions, ordering, wait estimate).
- Standard error shape (as existing `ApiErrorResponse`) with machine `code`s the app can map.
- Timestamps ISO, dates `YYYY-MM-DD`, times `HH:mm`, timezone Asia/Colombo for day boundaries.
- Swagger docs for every endpoint above; the mobile `src/api/*` functions are written to those contracts (see `/mob-integrate`).
- Privacy: confirm with the supervisor what patient data may be exposed to doctors and patients and the consent/privacy notice text. The app must not claim compliance or encryption beyond what is implemented.
- Push notifications (optional later): Expo push service; send on appointment confirmed/cancelled/rescheduled and when the patient is called. Requires a development build, not Expo Go.

## 6. Exact shapes the mobile app expects
The zod schemas in `mobile/src/types/*.ts` are the contract (validated in `mobile/src/api/*.ts`). Key points:
- `/me/appointments?scope=upcoming|past|cancelled` returns `PaginatedResponse<Appointment>`; items have `doctor {id, fullName, specialty}`, `canCancel`, `canReschedule`, optional `history [{status, at}]`.
- 409 bodies carry a machine `code`: `SLOT_TAKEN`, `DUPLICATE_BOOKING`, `NOT_CANCELLABLE`, `ALREADY_IN_CONSULTATION`, `NONE_WAITING`, `QUEUE_CHANGED`. Change-password with a wrong current password returns 400 with `code: WRONG_PASSWORD`.
- `/me/queue` returns `null` when there is no visit today, else `{appointmentId, doctorName, queueNumber, status, patientsAhead, estimatedWaitMinutes, progress?, updatedAt}`.
- `GET /doctor/queue`, `POST /doctor/queue/call-next` and `PATCH /doctor/queue/:id/status {action: START|COMPLETE|SKIP}` all return the full `DoctorQueue` (`entries`, `current`, `canCallNext`, `callNextBlockedReason`, `avgConsultMinutes?`, `updatedAt`); entries carry `allowedActions`.
- `PATCH /doctor/appointments/:id/status {status: COMPLETED|NO_SHOW}`; doctor appointments carry `allowedActions: MARK_COMPLETED|MARK_NO_SHOW`.
- Today the staff `POST /auth/login` already works for doctors, but its response has no `fullName` or `refreshToken`; the app falls back to the email name and signs out when the access token expires.

## 7. Multi-hospital directory
Each hospital branch runs its own AyuCare system (own backend URL, own database). The single mobile app finds branches through a central directory.
- **Directory**: a central directory, either static JSON served over HTTPS or a small service run by the AyuCare team, listing hospital chains (`id`, `name`, `shortName`) and their branches (`id`, `chainId`, `name`, `city`, `apiBaseUrl`, `services`, optional `contact {phone, email, address}`, `isActive`). The app reads it from `EXPO_PUBLIC_DIRECTORY_URL` and validates it with zod.
- **Public, no-PII endpoints on every branch backend** (no auth, rate-limited):
  - `GET /public/branch-info`: branch name, chain, city, contact details the hospital approves.
  - `GET /public/doctors`: `id`, `name`, `specialty` only.
  - `GET /public/services`: list of services offered.
- **Accounts are per branch**: patient and doctor accounts exist only in the branch where they were created.
- **Tokens are per branch**: each branch uses its own signing secrets, so a token issued by one branch must be rejected by every other branch.
- **HTTPS only**: every `apiBaseUrl` (and the directory URL) must be `https`; release builds of the app refuse other URLs. `EXPO_PUBLIC_API_URL` is a development-only override for a local branch backend.
- **App behaviour the backend can rely on**: the app keeps one active branch, stores the session under `session.<branchId>` in SecureStore, and on a branch switch calls `POST /auth/logout` on the old branch before clearing its local session and cache.

## 8. Assistant AI endpoint (optional)
The in-app helper assistant works fully on the phone by default (the "local brain": curated help content plus the app's existing read-only API calls). It is free and works offline. This endpoint is only needed if the hospital later wants AI-written answers. Do not build it unless the hospital approves the running cost.
- **Endpoint**: `POST /assistant/chat` on each branch backend (same base URL as the other mobile endpoints). Requires the user's bearer token, like every other authenticated mobile endpoint; tokens from another branch are rejected.
- **Request body** (what the app's `RemoteBrain` sends):
  ```json
  {
    "message": "How do I cancel my appointment?",
    "history": [{ "role": "user", "text": "hi" }, { "role": "assistant", "text": "Hi! I'm ..." }],
    "audience": "patient",
    "branchId": "colombo-central"
  }
  ```
  `history` is at most the last 6 messages (role `user|assistant` and text only). `audience` is `signedOut|patient|doctor`. `branchId` may be `null`.
- **Response body** (validated by the app with zod; anything that fails validation is ignored and the local brain answers instead):
  ```json
  {
    "text": "Open Appointments, tap the appointment, then tap Cancel appointment.",
    "actions": [{ "label": "Open appointments", "route": "/appointments" }],
    "chips": ["Reschedule", "My next appointment"]
  }
  ```
  `text` 1 to 4000 characters. `actions` optional, at most 4, each `{label, route, params?}` where `route` must be one of the app's real screen paths (listed in `mobile/src/features/assistant/knowledge/routes.ts`); `params` is a string-to-string map. `chips` optional, at most 4 strings of up to 80 characters. Any error, timeout or invalid shape makes the app fall back to the local brain.
- **LLM key on the server only**: the LLM provider API key is held by the branch backend and is never sent to or stored in the app.
- **Grounded answers only**: answers must be based on the same knowledge base the app uses (`mobile/src/features/assistant/knowledge/`), sent to the model as context or stored server-side, plus the authenticated user's own data only (their own appointments and queue; a doctor's own queue and schedule). Never include other patients' or other doctors' data. If the answer is not in that context, reply that you are not sure instead of guessing.
- **No medical advice**: refuse diagnosis, treatment and medicine/dosage questions and point the user to their doctor or the hospital. The app also runs its own safety check (emergency words, medical advice, other people's data) on the phone before calling this endpoint, and those messages are never sent.
- **Read-only**: the endpoint must not change data (no booking, cancelling or status changes). It may only suggest an action button that opens an existing screen, where the user confirms as usual.
- **Rate limit per user** (for example a small number of requests per minute and a daily cap), returning 429 with the standard error shape. The app treats 429 like any other error and answers locally.
- **Minimal retention**: do not store chat text longer than needed to answer the request. Do not log message text or send it to analytics. If any retention is needed for abuse handling, agree the period with the hospital and state it in the privacy notice.
- **Cost note**: LLM APIs are usually paid per use, so keep this off unless the hospital approves the cost. The free default is the local brain.
- **Turning it on in the app**: only after this endpoint is live on the branch, build the app with `EXPO_PUBLIC_ASSISTANT_REMOTE=true`. Without it the app never calls this endpoint.
