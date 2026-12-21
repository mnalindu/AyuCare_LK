# Proposed queue API (not implemented on the backend)

The frontend explicitly uses synthetic browser-local services. `createQueueHttpAdapter` is an opt-in adapter using existing clientFetch; it is never selected automatically and never falls back to mock data. TypeScript payloads/responses are in `features/queue/types.ts` and shared `types/scheduling.ts`.

Proposed BFF base `/api/scheduling`, NestJS base `/api/v1/scheduling`:

| Method / path | Payload/query | Response |
| --- | --- | --- |
| GET /queue | date, doctorId, status, search, sort | QueueEntry[] |
| GET /queue/:queueEntryId | ID | QueueEntry or 404 |
| GET /queue/eligible-appointments | search | AppointmentRecord[] |
| POST /queue/check-in | {appointmentId, patientId} | QueueEntry |
| POST /queue/call-next | {doctorId} | QueueEntry (CALLED) |
| PATCH /queue/:queueEntryId/status | {queueStatus} | QueueEntry |
| GET /queue/:queueEntryId/estimate | ID | EstimatedWaitingTime |
| GET /queue/waiting-room | no body | WaitingRoomDisplay |

Use existing HttpOnly session cookies and BFF Bearer forwarding. Mutation handlers must validate CSRF origin, backend identity and role. Admin/receptionist manage queues; doctor reads require appropriate backend doctor assignment in a future real implementation. The waiting room remains authenticated and returns only queue numbers, doctor/room, estimates and progress. It must never include patient names, contacts, IDs or clinical records. A route under the same authenticated staff layout hides staff profile chrome on the display.

Error handling: existing ApiClientError, 400 validation, 401 session, 403 role, 404 record, 409 duplicate/transition/active-consultation conflict, 503 unavailable. Never convert errors to synthetic success. Real backend must atomically verify appointment confirmation, date and assignment, allocate queue numbers, enforce one active consultation per doctor, prevent duplicate attendance and complete the linked appointment transactionally. Real numbering and intelligent predictions are outside this frontend implementation.

Provisional transitions: WAITING -> CALLED/SKIPPED/CANCELLED; CALLED -> IN_CONSULTATION/SKIPPED/CANCELLED; IN_CONSULTATION -> COMPLETED; SKIPPED -> WAITING/CANCELLED; COMPLETED and CANCELLED terminal. Requeue places skipped patients at the tail. Queue cancellation releases the appointment link, permitting a fresh check-in with a new number. Consultation completion marks the shared appointment completed.

Browser-local refresh polls every 10 seconds after completion of the previous refresh and cleans up timers/listeners; it also reacts to same-document mutations and browser storage events. Polling pauses offline and resumes on reconnect. It provides no remote multi-user synchronization. Local multi-key writes use rollback on queue persistence failures; this does not replace database transactions or cross-tab concurrency control.
