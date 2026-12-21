# Proposed scheduling API (not implemented on the backend)

The UI explicitly uses `services/mock-service.ts`. The separate, opt-in HTTP adapter implements the same `AppointmentService` interface through existing `clientFetch`; it has no fallback to demo records. Do not select it until real authenticated BFF and backend endpoints exist. These paths and response shapes are proposals for team review.

Base BFF path: `/api/scheduling`; proposed NestJS base: `/api/v1/scheduling`. BFF reads the existing HttpOnly session, forwards Bearer authorization, checks CSRF origin for mutations, and validates the current backend role. Admin/receptionist can mutate; doctors may read. No credentials or tokens in browser storage.

| Method / path | Request | Response |
| --- | --- | --- |
| GET /appointments | search, date, doctorId, status query | Appointment[] |
| GET /appointments/:appointmentId | ID | Appointment or 404 |
| POST /appointments | CreateAppointmentInput | Appointment (PENDING) |
| POST /appointments/:appointmentId/confirm | no body | Appointment (CONFIRMED) |
| PATCH /appointments/:appointmentId/reschedule | RescheduleAppointmentInput | Appointment |
| POST /appointments/:appointmentId/cancel | CancelAppointmentInput | Appointment (CANCELLED; retained) |
| GET /doctors | no body | DoctorOption[] |
| GET /patients | no body | PatientOption[] (distinct from real Sprint 01 Patient DTO) |
| GET /doctors/:doctorId/schedule | date query | DoctorSchedule |
| GET /doctors/:doctorId/availability | date, optional excludeId | TimeSlot[] |

Exact TypeScript payloads and responses are in `features/appointments/types.ts` and shared `types/scheduling.ts`. Dates are ISO YYYY-MM-DD, times HH:mm in Asia/Colombo; timestamps ISO UTC. A real backend must validate identities, current role, doctor hours, past times, conflicts and status transitions atomically. Add server idempotency keys, transactional appointment/queue updates and pagination before production scale.

Errors use existing ApiClientError: 400 validation, 401 expired/missing session, 403 role, 404 unknown ID, 409 slot/state/duplicate conflict, 503 unavailable. Never convert an HTTP failure into mock success. The frontend service returns null for unknown local IDs; a real 404 is rendered through error handling.
