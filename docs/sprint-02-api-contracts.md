# Sprint 02 proposed API contracts — Phase 01

These are **proposals, not implemented endpoints**. Base path: `/api/v1`; bearer JWT, existing global authentication and RBAC. UUIDs are existing `Patient.id` and `User.id`; patient numbers remain unchanged. All timestamps are ISO-8601 with an offset or `Z`; the database stores instants. Responses must not expose password hashes or unrelated patient details. Related writes should be transactional. Appointment actor fields are persisted; other new tables have created/updated timestamps and will need actor-level audit logging in their service implementation.

## Shared behavior

- List query: `page` positive integer (default 1), `limit` 1–100 (default 20), optional date, doctor ID and status filters. List response: `{ "items": [...], "total": 1, "page": 1, "limit": 20 }`.
- Error response follows Sprint 01: `{ "statusCode": 400, "message": "Validation failed", "path": "/api/v1/appointments", "timestamp": "2027-01-13T03:30:00.000Z" }`. Use 400 for invalid DTO, 401 for missing/invalid JWT, 403 for role, 404 for missing record, 409 for state transition, overlap, duplicate queue position or FK conflict.
- IDs, audit fields, predictions and queue positions are server-owned. Do not accept them from ordinary create/update DTOs.
- Status transitions must use explicit actions and reject out-of-order changes; no arbitrary `PATCH status`.

## Appointments and schedules

| Method and path | Proposed DTO / response | Roles |
| --- | --- | --- |
| `GET /doctor-schedules?doctorId=<uuid>&dayOfWeek=2` | List schedule response | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, DOCTOR |
| `POST /doctor-schedules` | `{ doctorId, dayOfWeek, startMinute, endMinute }` → schedule | SUPER_ADMIN, CLINIC_ADMIN |
| `PATCH /doctor-schedules/:id` | Optional `startMinute`, `endMinute`, `isActive` → schedule | SUPER_ADMIN, CLINIC_ADMIN |
| `GET /appointments` | Paginated appointment summaries | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, DOCTOR |
| `GET /appointments/:id` | Appointment detail | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, assigned DOCTOR |
| `POST /appointments` | `{ patientId, doctorId, scheduleId?, startsAt, endsAt, reason? }` → appointment (201) | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `PATCH /appointments/:id` | Optional `startsAt`, `endsAt`, `scheduleId`, `reason`; only while SCHEDULED → appointment | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `POST /appointments/:id/cancel` | `{ reason? }` → appointment | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `POST /appointments/:id/no-show` | Empty body → appointment | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |

`AppointmentStatus`: `SCHEDULED`, `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`. Validate active patient, active user with DOCTOR role, `startsAt < endsAt`, future slots on create, doctor-schedule ownership, no overlapping active appointment or schedule for a doctor. `reason` max 500 chars. Schedule uses `dayOfWeek` 0–6 (Sunday–Saturday) and local minute-of-day 0–1440; `startMinute < endMinute`. Interpret schedule in clinic's configured timezone, not browser timezone.

Synthetic example:

```json
{
  "request": { "patientId": "02000000-0000-4000-8000-000000000001", "doctorId": "02000000-0000-4000-8000-000000000010", "startsAt": "2027-01-13T09:00:00+05:30", "endsAt": "2027-01-13T09:30:00+05:30", "reason": "Synthetic visit" },
  "response": { "id": "02000000-0000-4000-8000-000000000003", "patientId": "02000000-0000-4000-8000-000000000001", "doctorId": "02000000-0000-4000-8000-000000000010", "scheduleId": null, "startsAt": "2027-01-13T03:30:00.000Z", "endsAt": "2027-01-13T04:00:00.000Z", "status": "SCHEDULED", "reason": "Synthetic visit", "createdById": "02000000-0000-4000-8000-000000000011", "updatedById": null, "createdAt": "2027-01-01T00:00:00.000Z", "updatedAt": "2027-01-01T00:00:00.000Z" }
}
```

## Queue and prediction

| Method and path | Proposed DTO / response | Roles |
| --- | --- | --- |
| `POST /appointments/:id/check-in` | Empty body → queue entry and appointment `CHECKED_IN` (201) | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `GET /queue?doctorId=<uuid>&date=2027-01-13` | Paginated entries with prediction | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, assigned DOCTOR |
| `GET /queue/:id` | Queue detail with prediction | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, assigned DOCTOR |
| `POST /queue/:id/call` | Empty body → status `CALLED`, `calledAt` | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, assigned DOCTOR |
| `POST /queue/:id/skip` | Optional `{ reason }` → status `SKIPPED` | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, assigned DOCTOR |
| `POST /queue/:id/recalculate` | Empty body → refreshed prediction | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |

`QueueStatus`: `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `SKIPPED`, `CANCELLED`. Check-in requires `SCHEDULED`, one queue entry per appointment, and sets the same patient and doctor IDs from the appointment in one transaction. Queue position is positive and unique per doctor/date; allocate under transaction/lock to prevent races. Prediction has nullable `estimatedStartAt`, nonnegative `estimatedWaitMinutes` and `generatedAt`; it is advisory and must not overwrite actual consultation times. Queue date is clinic-local `YYYY-MM-DD`.

```json
{
  "id": "02000000-0000-4000-8000-000000000004", "appointmentId": "02000000-0000-4000-8000-000000000003", "patientId": "02000000-0000-4000-8000-000000000001", "doctorId": "02000000-0000-4000-8000-000000000010", "queueDate": "2027-01-13", "position": 1, "status": "WAITING", "checkedInAt": "2027-01-13T03:25:00.000Z", "calledAt": null,
  "prediction": { "estimatedStartAt": "2027-01-13T03:30:00.000Z", "estimatedWaitMinutes": 5, "generatedAt": "2027-01-13T03:25:00.000Z" }
}
```

## Clinical encounters, timings and prescriptions

| Method and path | Proposed DTO / response | Roles |
| --- | --- | --- |
| `POST /appointments/:id/encounter` | `{ queueEntryId?, notes? }` → encounter and timing (201) | Assigned DOCTOR |
| `GET /encounters/:id` | Encounter detail, timing and prescriptions | Assigned DOCTOR, CLINIC_ADMIN, SUPER_ADMIN |
| `PATCH /encounters/:id` | `{ notes? }`, only while OPEN → encounter | Assigned DOCTOR |
| `POST /encounters/:id/sign` | Empty body → `SIGNED`, `signedAt` | Assigned DOCTOR |
| `POST /encounters/:id/complete` | Empty body → encounter/appointment/queue completed and timing ended | Assigned DOCTOR |
| `POST /encounters/:id/prescriptions` | `{ notes?, items: [{ medicineName, dose, frequency, durationDays?, quantity?, instructions? }] }` → draft prescription (201) | Assigned DOCTOR |
| `GET /encounters/:id/prescriptions` | Prescription list | Assigned DOCTOR, CLINIC_ADMIN, SUPER_ADMIN; PHARMACIST only for issued prescriptions |
| `POST /prescriptions/:id/issue` | Empty body → `ISSUED`, `issuedAt` | Assigned DOCTOR |

`EncounterStatus`: `OPEN`, `SIGNED`, `CANCELLED`. `PrescriptionStatus`: `DRAFT`, `ISSUED`, `CANCELLED`. Encounter is one-to-one with appointment; optional queue reference must belong to that same appointment/patient/doctor. Only assigned doctor may edit/sign. Timing `endedAt >= startedAt`; signed encounter requires `signedAt`; issued prescription requires `issuedAt`. A prescription inherits patient/doctor from its encounter. Item line numbers are server-assigned positive integers, medication/dose/frequency are nonblank (max 200/100/100 chars), `durationDays` and `quantity` positive if supplied. Reject empty item arrays when issuing; no clinical content in logs.

Encounter detail response shape (synthetic):

```json
{
  "id": "02000000-0000-4000-8000-000000000006", "appointmentId": "02000000-0000-4000-8000-000000000003", "queueEntryId": "02000000-0000-4000-8000-000000000004", "patientId": "02000000-0000-4000-8000-000000000001", "doctorId": "02000000-0000-4000-8000-000000000010", "status": "OPEN", "notes": "Synthetic example only", "startedAt": "2027-01-13T03:30:00.000Z", "endedAt": null, "signedAt": null,
  "timing": { "startedAt": "2027-01-13T03:30:00.000Z", "endedAt": null }, "prescriptions": [], "createdAt": "2027-01-13T03:30:00.000Z", "updatedAt": "2027-01-13T03:30:00.000Z"
}
```

```json
{
  "request": { "notes": "Synthetic example only", "items": [{ "medicineName": "Synthetic medicine", "dose": "Example dose", "frequency": "Example frequency", "durationDays": 1, "quantity": 1 }] },
  "response": { "id": "02000000-0000-4000-8000-000000000008", "encounterId": "02000000-0000-4000-8000-000000000006", "patientId": "02000000-0000-4000-8000-000000000001", "doctorId": "02000000-0000-4000-8000-000000000010", "status": "DRAFT", "issuedAt": null, "items": [{ "id": "02000000-0000-4000-8000-000000000009", "lineNumber": 1, "medicineName": "Synthetic medicine", "dose": "Example dose", "frequency": "Example frequency", "durationDays": 1, "quantity": 1 }], "createdAt": "2027-01-13T03:30:00.000Z", "updatedAt": "2027-01-13T03:30:00.000Z" }
}
```

Clinical notes and prescriptions are sensitive. Return only to authorized roles, minimize patient demographics in queue responses, and audit writes without logging their content. These contracts require implementation/acceptance in a later phase.
