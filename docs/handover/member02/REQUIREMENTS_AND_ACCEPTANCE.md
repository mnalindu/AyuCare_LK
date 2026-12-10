# Member 02 review and acceptance checklist

The inherited code is an implemented baseline, not an assignment to recommit it. Review against ORIGINAL_MEMBER02_REQUIREMENTS.md, existing tests and these acceptance checks. Record evidence and commit only genuine changes.

| Area | Review evidence required |
| --- | --- |
| Queue dashboard `/queue` | Counts, loading/error/retry/empty states, filters, sorting, pagination, historical read-only view |
| Patient check-in `/queue/check-in` | Confirmed-today eligibility, assigned doctor, correct patient/appointment match, duplicate appointment and active-patient rejection, mock number/success result |
| Patient queue | Status badges, check-in and appointment times, estimates, position and role-appropriate actions |
| Call next | Per-doctor FIFO, one called/consulting patient, no-waiting/doctor-unavailable feedback and confirmation |
| Status transitions | Start, skip, return at tail, complete, cancel; invalid transitions rejected; terminal states retained |
| Appointment boundary | Check-in links appointment; linked appointment actions blocked; cancellation unlinks; completion marks appointment complete; storage-write failure rollback |
| Waiting room `/queue/waiting-room` | Current/upcoming numbers, doctor/room, estimates/progress/fullscreen; no patient identities or staff chrome; authenticated access |
| Refresh | Controlled ten-second polling after prior refresh completes, storage/same-document events, offline/reconnect, error recovery and cleanup |
| Authentication | Real authorized synthetic receptionist/admin login for writes; doctor read-only baseline; unauthorized/expired session behavior; no bypass |
| UI and animation | Preserve supplied Figma structure and navy/teal theme; central hospital stationary; six icons orbit upright; arrows rotate; continuous loop; pause/resume; mobile and reduced motion |
| Quality | Queue service/UI/refresh/guard tests, full frontend suite, lint, typecheck and production build; document actual outcomes |

Use synthetic records only. The original five uploaded references are conversation attachments and have not been copied as image files into this package. Obtain them from the project owner for visual comparison. Historical requirements are included as text; their old implementation/commit instructions do not authorize fabrication or duplicate delivery.

Manual workflow after authorized local backend setup:

1. Sign in as the provisioned synthetic receptionist; verify failed/expired login cases without bypassing auth.
2. On a combined integration checkout, create and confirm a booking for an available doctor on today's Asia/Colombo date. Outside booking hours, use an existing confirmed-today synthetic appointment for arrival checks and a future booking for scheduling checks; do not change the system clock.
3. In queue check-in, select an eligible appointment; verify its doctor, confirm attendance and record the mock queue number. Repeat the submission to verify duplicate prevention.
4. Search/filter the queue, call next for that doctor, start the consultation and observe waiting-room updates. Attempt a second active call and verify rejection.
5. Skip another waiting patient, return them to the tail, complete the active consultation and verify the linked appointment becomes COMPLETED.
6. Cancel a different queue entry and verify the shared appointment link is released. Confirm historical queues remain read-only.
7. Test offline/reconnect, retry, another tab on the same origin, small mobile viewport, keyboard focus and reduced-motion preference.
8. Capture queue dashboard, check-in, queue list, call-next and waiting-room screenshots, plus animated login states. Record browser, viewport, role, date, commit and actual result.

Current limitation: browser visual verification and real authentication testing remain pending because the existing PostgreSQL configuration has no authorized DATABASE_URL/password. Browser automation was also unavailable in the previous runtime audit. Unit/component tests do not establish real login or screenshot success.
