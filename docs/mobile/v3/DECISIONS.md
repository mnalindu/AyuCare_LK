# Decisions

One line each: date, decision, reason.

| Date | Decision | Reason |
|---|---|---|
| 2026-12-20 | Hospital is chosen before sign-in | Each branch has its own accounts and database, and pages before sign-in are frozen |
| 2026-12-20 | One new tab, Health | Records need a clear place; the four old tabs stay |
| 2026-12-20 | Patient sign-in under `/auth/patient/*` | `/auth/me` and `/auth/logout` already belong to staff |
| 2026-12-20 | Bills are made by a repeating server job | Visits end in two places in the team's code, and this way neither is changed |
| 2026-12-20 | Phone bookings use one locked system staff user | `Appointment.createdById` must point to a staff user |
| 2026-12-20 | Pay at the counter; no online payment | Needs a merchant account and a signed callback |
| 2026-12-20 | Assistant stays on the phone | Free, offline, and no health data goes to an AI service |

## Later (not in v3)
- Online payment, medicine delivery, video consultation, AI service for the assistant
