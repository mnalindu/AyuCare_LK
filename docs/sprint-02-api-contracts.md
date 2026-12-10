# Sprint 02 API contracts

Base path `/api/v1`; protected routes require bearer JWT and existing RBAC. UUIDs refer to existing `Patient.id` and `User.id`. ISO date-times must carry `Z` or an explicit offset. Responses use UTC ISO strings. Asia/Colombo local date/weekday is used for schedules and filters. Error shape follows Sprint 01: `{ "statusCode": 409, "message": "...", "path": "...", "timestamp": "..." }`.

The implemented routes are documented in development Swagger at `http://localhost:3001/api/docs` and in the importable `docs/postman/AyuCare-Sprint02.postman_collection.json`. `GET /waiting-room` and `POST /auth/login` are intentionally public; other routes require a bearer token. Postman usage notes are in `docs/postman/README.md`.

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

## Implemented in Phase 03 — Queue and waiting room

| Method / path | Body/query and result | Roles |
| --- | --- | --- |
| `POST /appointments/:id/check-in` | Empty body → queue entry, 201; only on appointment's Asia/Colombo date | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `POST /queue/walk-ins` | `{ patientId, doctorId }` → provisional linked appointment + queue entry, 201 | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| `GET /queue` | `doctorId?`, `date?`, `status?`, `search?`, `page?`, `limit?` → `{items,total,page,limit,totalPages}` | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST, DOCTOR (own only) |
| `GET /queue/:id` | Queue detail with prediction | Same read roles; DOCTOR own only |
| `POST /queue/call-next` | `{ doctorId, date }` → atomically called entry, 200 | Read roles; DOCTOR own only |
| `POST /queue/:id/call` | Empty body → called entry, 200 | Read roles; DOCTOR own only |
| `POST /queue/:id/start` | Empty body → in-consultation entry + timing, 200 | Assigned DOCTOR only |
| `POST /queue/:id/complete` | Empty body → completed entry + ended timing, 200 | Assigned DOCTOR only |
| `POST /queue/:id/skip` | Empty body → skipped entry, 200 | Read roles; DOCTOR own only |
| `POST /queue/:id/requeue` | Empty body → waiting entry at new last number, 200 | Read roles; DOCTOR own only |
| `POST /queue/:id/cancel` | Empty body → cancelled entry/appointment, 200 | Read roles; DOCTOR own only |
| `POST /queue/:id/recalculate` | Empty body → refreshed prediction, 200 | Read roles; DOCTOR own only |
| `GET /waiting-room?doctorId=<uuid>&date=YYYY-MM-DD` | `{ date, entries: [{ queueNumber, status, estimatedWaitMinutes }], notice }` | Public; privacy-safe fields only |

`QueueStatus`: `WAITING → CALLED → IN_CONSULTATION → COMPLETED`; `WAITING/CALLED → SKIPPED → WAITING` (requeue to end), and `WAITING/CALLED/SKIPPED → CANCELLED`. Invalid transitions return 409. Only one active `CALLED` or `IN_CONSULTATION` patient per doctor/date is allowed by service transaction; concurrent Call Next requests serialize. Appointment status moves `SCHEDULED → CHECKED_IN → IN_PROGRESS → COMPLETED` or `CHECKED_IN → CANCELLED`. Check-in creates a queue entry with matching appointment, patient and doctor IDs. Approved walk-ins require an active doctor schedule *now* and create a provisional appointment for linkage, **not a guaranteed booking slot**. Doctor/date position is positive and unique; all queue mutations and prediction updates use transaction-level advisory locks. Active duplicate patient check-in on one local date is rejected, including across doctors. Calling/start/completion/skip/requeue are limited to today's local queue.

Staff queue response fields: `id`, `appointmentId`, `patientId`, `doctorId`, `queueDate`, `position`, `isWalkIn`, `status`, `checkedInAt`, `calledAt`, `consultationStartedAt`, `completedAt`, `cancelledAt`, `prediction`, `createdAt`, `updatedAt`. Prediction fields: `estimatedStartAt`, `estimatedWaitMinutes`, `waitingAhead`, `baselineMinutes`, `activeRemainingMinutes`, `sampleCount`, `basis`, `generatedAt`, `isEstimate: true`. Waiting room deliberately omits IDs, patient names and clinical data.

Prediction rule: use up to 20 completed consultation durations from the doctor in the last 30 days, discarding durations under 1 or over 180 minutes. With at least 3 valid samples, `baselineMinutes = ceil(median)`; otherwise use `QUEUE_FALLBACK_MINUTES` (default 15, configurable 5–120). For a waiting entry: `estimatedWaitMinutes = waitingAhead × baselineMinutes + activeRemainingMinutes`. An active consultation contributes `max(0, ceil(baseline − elapsedMinutes))`; a called-but-not-started patient contributes one baseline. Estimates never go negative and are recalculated after queue mutations. These are advisory estimates, not promised appointment times.

Minimal Postman requests (use the same `baseUrl` and staff bearer token above; all IDs synthetic):

```http
POST {{baseUrl}}/appointments/<synthetic-appointment-uuid>/check-in
Authorization: Bearer {{token}}
```

```http
POST {{baseUrl}}/queue/walk-ins
Authorization: Bearer {{token}}
Content-Type: application/json

{"patientId":"<synthetic-patient-uuid>","doctorId":"<synthetic-doctor-uuid>"}
```

```http
POST {{baseUrl}}/queue/call-next
Authorization: Bearer {{token}}
Content-Type: application/json

{"doctorId":"<synthetic-doctor-uuid>","date":"2027-01-13"}
```

```http
POST {{baseUrl}}/queue/<synthetic-queue-entry-uuid>/start
Authorization: Bearer {{doctorToken}}
```

```http
GET {{baseUrl}}/waiting-room?doctorId=<synthetic-doctor-uuid>&date=2027-01-13
```

## Implemented in Phase 04 — Clinical consultation and prescriptions

| Method / path | Request / result | Role and access |
| --- | --- | --- |
| `GET /doctors/me/patients` | Assigned patient summaries | DOCTOR, own appointments only |
| `GET /patients/:id/medical-history` | History entries | Assigned DOCTOR only |
| `POST /patients/:id/medical-history` | `{ summary }` → entry, 201 | Assigned DOCTOR only |
| `POST /appointments/:id/encounter` | `{ queueEntryId?, complaints?, notes?, findings?, diagnosis?, observations?, vitalSigns? }` → encounter, 201 | Assigned DOCTOR; queue must be CALLED or IN_CONSULTATION |
| `GET /encounters/:id` | Encounter, timing and prescriptions | Assigned DOCTOR only |
| `PATCH /encounters/:id` | Optional clinical fields → encounter | Assigned DOCTOR; OPEN only |
| `POST /encounters/:id/sign` | Empty body → SIGNED, 200 | Assigned DOCTOR |
| `POST /encounters/:id/complete` | Empty body → completed encounter, 200 | Assigned DOCTOR; SIGNED, active queue required |
| `POST /encounters/:id/prescriptions` | `{ notes?, items? }` → DRAFT, 201 | Assigned DOCTOR; OPEN encounter |
| `GET /encounters/:id/prescriptions` | Prescription list | Assigned DOCTOR; PHARMACIST sees ISSUED only |
| `GET /prescriptions/:id` and `GET /prescriptions/:id/preview` | Prescription with items | Assigned DOCTOR; PHARMACIST sees ISSUED only |
| `PATCH /prescriptions/:id` | `{ notes }` → prescription | Assigned DOCTOR; DRAFT only |
| `POST /prescriptions/:id/items` | Medicine item → item, 201 | Assigned DOCTOR; DRAFT only |
| `PATCH /prescriptions/:id/items/:itemId` | Full medicine item → item | Assigned DOCTOR; DRAFT only |
| `DELETE /prescriptions/:id/items/:itemId` | `{ removed: true }` | Assigned DOCTOR; DRAFT only |
| `POST /prescriptions/:id/issue` | Empty body → ISSUED, 200 | Assigned DOCTOR; at least one item |

Encounter fields: `id`, `appointmentId`, `queueEntryId`, `patientId`, `doctorId`, `status` (`OPEN`, `SIGNED`, `CANCELLED`), `complaints`, `notes`, `findings`, `diagnosis`, `observations` (flat string/number/boolean values), `vitalSigns` (finite numeric values), `startedAt`, `signedAt`, `endedAt`, timestamps. Each text field is capped at 5,000 characters except notes (10,000); observations/vitals at 30 keys each. Start and completion synchronize queue entry, appointment and consultation timing in transactions. Signing locks encounter editing; completion requires SIGNED and sets timing/queue/appointment end state. History `summary` is 1–5,000 characters. Unassigned doctors get 404 for encounter/history/prescription lookups, avoiding direct-object disclosure.

Medicine representation: no medicine master/reference table exists yet, so each item stores doctor-entered `medicineName` (required, max 200), optional `strength` (max 100), `dose` (required, max 100), optional `route` (max 100), `frequency` (required, max 100), optional positive `durationDays` (max 365), optional positive `quantity`, and optional `instructions` (max 500). No medicine suggestions or automatic diagnosis occur. Prescription fields include `authoredById`, `createdAt`, `finalizedById`, `issuedAt`, `status` (`DRAFT`, `ISSUED`, `CANCELLED`), and patient/doctor inherited from the encounter. ISSUED prescriptions cannot be edited. Clinical content must not be logged or exposed to queue/waiting-room APIs.

Minimal Postman examples (synthetic only; set `doctorToken` as the assigned doctor's JWT):

```http
POST {{baseUrl}}/appointments/<synthetic-appointment-uuid>/encounter
Authorization: Bearer {{doctorToken}}
Content-Type: application/json

{"queueEntryId":"<synthetic-queue-entry-uuid>","complaints":"Synthetic symptom","vitalSigns":{"temperatureC":37}}
```

```http
POST {{baseUrl}}/patients/<synthetic-patient-uuid>/medical-history
Authorization: Bearer {{doctorToken}}
Content-Type: application/json

{"summary":"Synthetic history only"}
```

```http
POST {{baseUrl}}/encounters/<synthetic-encounter-uuid>/prescriptions
Authorization: Bearer {{doctorToken}}
Content-Type: application/json

{"notes":"Synthetic draft","items":[{"medicineName":"Synthetic medicine","strength":"10 mg","dose":"1 tablet","route":"oral","frequency":"daily","durationDays":2}]}
```

```http
POST {{baseUrl}}/prescriptions/<synthetic-prescription-uuid>/issue
Authorization: Bearer {{doctorToken}}
```
