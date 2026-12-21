# Member 01 appointment frontend

Branch: `feature/appointment-management-ui`. Shared foundation: `8772cbd4a9720226ff374dcf13cd4f5049020bef`. Both member branches start from this same commit. Original main is unchanged.

Routes: `/dashboard` (receptionist only receives the new view; other staff dashboards retained), `/reception`, `/appointments`, `/appointments/new`, `/appointments/[appointmentId]`, `/doctor-schedules`. All are under the existing protected staff layout. New workspaces additionally validate identity and roles using backend auth/me; booking and reception are admin/receptionist only, doctors may read appointments and schedules.

Features: dynamic daily summary counts and upcoming visits; paginated table; search by patient, doctor and reference; date/doctor/status filters and clear/no-results; searchable selectors; React Hook Form + Zod booking; doctor schedule with daily/rolling-seven-day views; available/booked/unavailable slots; appointment details and audit timestamps; explicit pending-to-confirmed workflow; reschedule/cancel dialogs; slot release; retained cancelled records; duplicate, past-date/time, doctor-unavailable, patient and doctor conflict checks; storage error/retry, skeleton, empty, toast and keyboard dialog states. Figma layout structure retained using the new navy/teal palette.

All appointment data is explicitly synthetic and separate from the real Sprint 01 patient registry. Shared localStorage key `ayucare.demo.appointments.v1` supplies appointment and queue integration. Synthetic patients/doctors use DEMO identifiers. No failed HTTP request becomes mock data. Future HTTP adapter is opt-in only; see [API proposal](SPRINT02_APPOINTMENT_API.md).

Demo: sign in with a provisioned receptionist account; create a future booking; view it; confirm it; reschedule it and check the old/new schedule slots; cancel another booking and verify its retained record. When both features are integrated, a confirmed booking for today appears in queue check-in. Checked-in records cannot be rescheduled or cancelled from appointment actions.

Validation: `npm.cmd ci` installed locked packages. Shared baseline 83 tests passed. Member 01 complete suite: 18 files / 100 tests passed. `npm.cmd run lint` and `npm.cmd run typecheck` passed. Production build result is recorded in the final implementation report. Tests include booking/validation, searchable selection, conflicts, filtering, schedule availability, details, confirmation, reschedule/cancel, dashboard summaries, loading and storage errors/retry. No real authentication was bypassed; UI tests inject role context only in Vitest.

Deficiency audit: a reproduced failing regression showed filters retained page two; remounting the paginated table on filter changes fixes this. A JSX apostrophe rejected by lint was corrected. React async test warnings were resolved. Fixes live on this member branch before integration.

Run from `frontend`: `npm.cmd run dev`; frontend at http://localhost:3000. Follow backend/README.md for PostgreSQL, environment, existing staff seeding and backend startup on port 3001. Never commit credentials or local environment files. This checkout has no configured backend .env or installed backend dependencies, so authenticated browser walkthroughs require local backend setup.

Limitations: browser-local synthetic state, not multi-user real-time synchronization; fixed fictional options and recurring schedule template; no backend scheduling endpoints, production idempotency or concurrent transactional booking. Existing real patient pages remain independent. Queue navigation appears only when its module is integrated. Visual browser review and final integration results are documented in the final report.

## Final shared maintenance and integration

Final member branch tip: `466ba1a75d5b3339e74baa2806bc106d7dc713ff`. Maintained common foundation: `ffce6c1eeccb889ef5f5f3d54c2b3dd24d929c41`; the original fork remains 8772cbd. Shared schedule, session recovery and modal-focus fixes were merged into this branch. Final targeted member/auth/accessibility checks: 22 tests passed. The final combined branch passed 135 tests, explicit lint/typecheck and its production build. See [the final implementation report](SPRINT02_IMPLEMENTATION_REPORT.md) for exact validation points, source hashes, limitations and all commits.
