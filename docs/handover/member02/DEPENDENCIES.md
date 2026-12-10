# Dependency and ownership review

The maintained shared foundation is `ffce6c1eeccb889ef5f5f3d54c2b3dd24d929c41`; the original common fork is `8772cbd4a9720226ff374dcf13cd4f5049020bef`. The Member 02 implementation `439c953145a1717227aa239438b49795d0e54331` already contains that maintained foundation as an ancestor. Member 01 `466ba1a75d5b3339e74baa2806bc106d7dc713ff` remains untouched and is not an ancestor of the Member 02 branch.

## Ownership

| Area | Responsibility |
| --- | --- |
| `frontend/src/features/queue/**`, `frontend/src/app/(staff)/queue/**`, `frontend/tests/queue/**` | Member 02 queue implementation and tests |
| `docs/SPRINT02_MEMBER02.md`, `docs/SPRINT02_QUEUE_API.md` | Existing queue implementation and proposed API documentation |
| `frontend/src/features/appointments/**`, appointments/reception/doctor-schedules routes, appointment tests | Member 01; absent from standalone Member 02 |
| `frontend/src/types/scheduling.ts`, `frontend/src/lib/demo/**` | Shared scheduling types, identifiers, synthetic data and storage |
| `frontend/src/components/layout/**`, `frontend/src/components/ui/**`, global CSS, Tailwind config, authentication and animated login | Shared foundation; coordinate changes with Member 01 |
| `docs/handover/member02/**` | Handover documentation and provenance, added in this preparation |

The older `docs/TEAM_FILE_OWNERSHIP.md` describes Sprint 01 patient/auth ownership, not Sprint 02 queue ownership. It has not been rewritten or reinterpreted as evidence that a different person authored the current queue commits.

## Shared runtime boundary

- Queue imports `AppointmentQueueBoundary` and `AppointmentRecord` from `frontend/src/types/scheduling.ts`, implemented by `frontend/src/lib/demo/appointments.ts`. It imports no `features/appointments` files. Member 01 does not import `features/queue` source files.
- Shared identifiers: appointmentId, patientId, doctorId, queueEntryId. Shared appointment status: PENDING / CONFIRMED / COMPLETED / CANCELLED. Preserve schemas and storage versions unless both members agree on a migration.
- Browser-local keys: `ayucare.demo.appointments.v1` and `ayucare.demo.queue.v1`. `DEMO_CHANGE` (`ayucare:demo-change`) and storage events notify refresh consumers. Both modules must use the same browser origin for a combined demo; localhost and 127.0.0.1 have different browser storage.
- Confirmed appointments for the current Asia/Colombo date, with an available doctor and no active attendance, are eligible. Shared seed patients/doctors use DEMO identifiers; none are real patient records. Queue seeding derives three waiting entries from eligible appointments.
- Check-in links queueEntryId to the appointment. Member 01 prevents appointment cancellation/rescheduling while linked. Queue cancellation unlinks it; completion sets appointmentStatus to COMPLETED. Synchronous local rollback attempts to restore the appointment if queue persistence fails. This does not provide server transactions or cross-tab locking.
- Queue transitions: WAITING -> CALLED/SKIPPED/CANCELLED; CALLED -> IN_CONSULTATION/SKIPPED/CANCELLED; IN_CONSULTATION -> COMPLETED; SKIPPED -> WAITING/CANCELLED. Requeue appends to the tail. Only one called/consulting patient per doctor; terminal states have no transitions.
- The standalone branch uses synthetic appointments, so it does not require Member 01 pages to compile or to test queue behavior. Creating an appointment in the UI and navigating directly to check-in requires a combined integration checkout.
- Existing staff session checks remain active. Admin/receptionists manage; doctors read in this frontend baseline. Test-only role/session doubles must never be moved into runtime code. Waiting-room UI remains authenticated and omits patient identities and staff profile chrome.

## Integration-only adjustments deliberately preserved separately

`integration/sprint02-frontend` remains at `a33b321597a19b36d05ff566207e88c77b0fbc37`. The Member 02 handover is based on the original isolated queue tip, not the combined branch. Three queue paths differ:

1. `frontend/src/app/(staff)/queue/check-in/page.tsx`: accepts the appointmentId query parameter.
2. `frontend/src/features/queue/components/patient-check-in-form.tsx`: initializes the selected appointment from that parameter.
3. `frontend/src/features/queue/components/queue-dashboard.tsx`: replaces a stray question mark separator with a middle dot.

The first two changes originate in `87bc9fcfa8b9103cca61a91384659666e9e08e6f`; the separator in `3295e2a365181cf37717c3fa96c951ffcc95a7bc`. Exact existing changes are in INTEGRATION_QUEUE_ADJUSTMENTS.patch. They have not been automatically applied or represented as another person's work. In a clean clone, inspect with `git apply --stat docs/handover/member02/INTEGRATION_QUEUE_ADJUSTMENTS.patch` and validate context with `git apply --check` before deciding how to carry them forward. If applying unchanged existing work, record its original commits in the new commit/PR; do not claim it as an independent implementation.

Additional integration differences include combined navigation, Member 01's check-in link, shared auth/toast/guard copy and spacing, teal contrast adjustment (#0D8585 to #0C8080), shared resource tests and the cross-module integration test. Full paths are in INTEGRATION_DIFFERENCES.txt. Keep these in a later integration review; do not copy the combined navigation into a standalone queue branch, where appointment routes are absent. The source animated orbit component itself is unchanged between the isolated queue and integration tips. The navy/teal theme and login remain present in both; no redesign was performed in this handover.

## Real API compatibility remains a separate task

`docs/SPRINT02_QUEUE_API.md` is a proposal, not the deployed backend contract. The unused frontend HTTP adapter proposes `/api/scheduling` BFF and `/api/v1/scheduling` Nest paths, array responses and PATCH status changes. The separately inspected `origin/feature/intelligent-queue-api` (`3ca66e58b17d6c3519d378ab48830367ef186791`) instead defines `/queue`, `/appointments/:id/check-in`, action-specific POST routes, paginated list responses, and `/waiting-room`. It allows doctor mutation actions, limits start/complete to doctors, and exposes a privacy-safe public waiting-room endpoint. Its cancellation description also differs from the frontend's unlink behavior.

These differences require a jointly reviewed frontend adapter/BFF contract and agreed authorization/cancellation behavior before real API integration. No backend branch was merged, endpoint activated, authentication bypassed, or backend functionality changed. Keep the frontend's present authentication/privacy guarantees until a separate change is authorized and reviewed. Mock waiting estimates are illustrative fixed-duration calculations, not backend intelligent predictions.
