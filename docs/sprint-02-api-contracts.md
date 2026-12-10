# Sprint 02 API contracts

Base path `/api/v1`; all routes require bearer JWT and existing RBAC. UUIDs refer to existing `Patient.id` and `User.id`. ISO date-times must carry `Z` or an explicit offset. Responses use UTC ISO strings. Asia/Colombo local date/weekday is used for schedules and filters. Error shape follows Sprint 01: `{ "statusCode": 409, "message": "...", "path": "...", "timestamp": "..." }`.

## Implemented in Phase 02 — appointments

| Method / path | Body/query and result | Roles |
| --- | --- | --- |
| `POST /appointments` | `{ patientId, doctorId, scheduleId?, startsAt, endsAt, reason? }` → appointment, 201 | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `GET /appointments` | `page`, `limit`, `doctorId`, `patientId`, `status`, `date`, `search` → `{ items, total, page, limit, totalPages }` | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, DOCTOR (own only) |
| `GET /appointments/:id` | Appointment detail | Same read roles; DOCTOR assigned only |
| `PATCH /appointments/:id` | Optional `startsAt`, `endsAt`, `scheduleId`, `reason`; scheduled only → appointment | Write roles |
| `POST /appointments/:id/reschedule` | `{ startsAt, endsAt, scheduleId? }` → appointment, 200 | Write roles |
| `POST /appointments/:id/cancel` | `{ reason? }` → CANCELLED appointment, 200 | Write roles |
| `POST /appointments/:id/no-show` | Empty body → NO_SHOW appointment, 200 | Write roles |

`AppointmentStatus`: `SCHEDULED`, `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`. This phase permits `SCHEDULED → CANCELLED/NO_SHOW`; other transitions are reserved for queue/clinical modules. Booking and rescheduling require a future interval, whole-minute times, same Asia/Colombo local date, an active patient and active DOCTOR, an active covering schedule, and no overlapping doctor **or patient** appointment. Doctor/patient advisory transaction locks serialize conflicting bookings. `reason` and `cancellationReason` max 500 characters. `scheduleId` is optional on create; the server selects a covering schedule. IDs and audit fields are server-owned. `page >= 1`, `limit` 1–100, `date` `YYYY-MM-DD`, `search` max 200 characters.
`NO_SHOW` is permitted only after the appointment end time.

Appointment response fields: `id`, `patientId`, `doctorId`, `scheduleId`, `startsAt`, `endsAt`, `status`, `reason`, `cancellationReason`, `createdById`, `updatedById`, `createdAt`, `updatedAt`. Missing resources return 404; invalid input 400; role failure 403; unavailable doctor, schedule, overlapping interval or invalid transition 409.

## Implemented in Phase 02 — doctor schedules

| Method / path | Body/query and result | Roles |
| --- | --- | --- |
| `GET /doctor-schedules?doctorId=<uuid>&dayOfWeek=2` | Array of schedule objects | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, DOCTOR (own only) |
| `GET /doctor-schedules/availability?doctorId=<uuid>&date=2027-01-13` | `{ doctorId, date, slots: [UTC ISO strings] }`; 30-minute free starts | Same read roles |
| `POST /doctor-schedules` | `{ doctorId, dayOfWeek, startMinute, endMinute }` → schedule, 201 | SUPER_ADMIN, CLINIC_ADMIN |
| `PATCH /doctor-schedules/:id` | Optional `dayOfWeek`, `startMinute`, `endMinute`, `isActive` → schedule | SUPER_ADMIN, CLINIC_ADMIN |

Schedule response fields: `id`, `doctorId`, `dayOfWeek`, `startMinute`, `endMinute`, `isActive`, `createdAt`, `updatedAt`. Sunday=0, Saturday=6; minutes are local Asia/Colombo minute-of-day (`0 <= startMinute < endMinute <= 1440`). Overlapping active weekly schedules and updates that invalidate booked appointments return 409. Availability slots are advisory, not a booking guarantee; always submit the appointment create request.

### Minimal Postman examples (synthetic)

Set `baseUrl=http://localhost:3001/api/v1`, `token=<staff JWT>` and header `Authorization: Bearer {{token}}`. Use `Content-Type: application/json` for writes. Replace UUID placeholders with **synthetic test** IDs from your development database; do not use real patient information in shared collections.

```http
POST {{baseUrl}}/doctor-schedules
Authorization: Bearer {{token}}
Content-Type: application/json

{"doctorId":"<synthetic-doctor-uuid>","dayOfWeek":3,"startMinute":540,"endMinute":720}
```

```http
GET {{baseUrl}}/doctor-schedules/availability?doctorId=<synthetic-doctor-uuid>&date=2027-01-13
Authorization: Bearer {{token}}
```

```http
POST {{baseUrl}}/appointments
Authorization: Bearer {{token}}
Content-Type: application/json

{"patientId":"<synthetic-patient-uuid>","doctorId":"<synthetic-doctor-uuid>","startsAt":"2027-01-13T09:00:00+05:30","endsAt":"2027-01-13T09:30:00+05:30","reason":"Synthetic visit"}
```

```http
POST {{baseUrl}}/appointments/<appointment-uuid>/reschedule
Authorization: Bearer {{token}}
Content-Type: application/json

{"startsAt":"2027-01-13T10:00:00+05:30","endsAt":"2027-01-13T10:30:00+05:30"}
```

```http
POST {{baseUrl}}/appointments/<appointment-uuid>/cancel
Authorization: Bearer {{token}}
Content-Type: application/json

{"reason":"Synthetic cancellation"}
```

## Proposed only — Queue and Clinical (not implemented)

Queue: `POST /appointments/:id/check-in`, `GET /queue`, `GET /queue/:id`, `POST /queue/:id/call`, `POST /queue/:id/skip`, `POST /queue/:id/recalculate`. Proposed `QueueStatus`: `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `SKIPPED`, `CANCELLED`. Check-in creates one queue entry per appointment in a transaction, with matching patient/doctor IDs, positive doctor/date position and prediction `{ estimatedStartAt, estimatedWaitMinutes, generatedAt }`. Reception/admin manage queue; assigned doctor reads and calls. Queue response: `{ id, appointmentId, patientId, doctorId, queueDate, position, status, checkedInAt, calledAt, prediction }`. Synthetic example: `{ "appointmentId": "02000000-0000-4000-8000-000000000003", "queueDate": "2027-01-13", "position": 1, "status": "WAITING" }`.

Clinical: `POST /appointments/:id/encounter`, `GET/PATCH /encounters/:id`, `POST /encounters/:id/sign`, `POST /encounters/:id/complete`, `POST/GET /encounters/:id/prescriptions`, `POST /prescriptions/:id/issue`. Proposed `EncounterStatus`: `OPEN`, `SIGNED`, `CANCELLED`; `PrescriptionStatus`: `DRAFT`, `ISSUED`, `CANCELLED`. Assigned DOCTOR creates/edits/signs; admin may read; PHARMACIST may read issued prescriptions only. Encounter response: `{ id, appointmentId, queueEntryId, patientId, doctorId, status, notes, startedAt, endedAt, signedAt, timing, prescriptions, createdAt, updatedAt }`. Prescription create DTO: `{ notes?, items: [{ medicineName, dose, frequency, durationDays?, quantity?, instructions? }] }`; response includes server IDs, patient/doctor, status, issuedAt, numbered items and timestamps. Nonblank medication/dose/frequency, positive optional duration/quantity, chronological timing and assigned-doctor rules apply. Synthetic example: `{ "notes": "Synthetic example", "items": [{ "medicineName": "Synthetic medicine", "dose": "Example dose", "frequency": "Example frequency", "durationDays": 1, "quantity": 1 }] }`. Clinical content must not be logged.
