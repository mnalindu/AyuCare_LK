# Historical Member 02 requirements

This is an excerpt from the user-provided original Sprint 02 request. It is evidence for review, not a new instruction to recreate work, fabricate contribution history, or execute obsolete Git/startup steps. The current handover restrictions and README.md take precedence. Existing stages are already implemented; the receiving teammate should review them and commit only actual new work.

# SECTION 11 — MEMBER 02: INTELLIGENT QUEUE MANAGEMENT FRONTEND

Branch:

`feature/intelligent-queue-ui`

Create or switch to this branch from the same shared foundation.

Do not carry unrelated Member 01 commits into this branch.

## Stage 01 — Queue feature foundation

Create typed models for:

- QueueEntry
- QueueStatus
- QueueFilters
- PatientCheckInInput
- QueueSummary
- EstimatedWaitingTime
- WaitingRoomDisplay

Use provisional queue statuses:

- WAITING
- CALLED
- IN_CONSULTATION
- COMPLETED
- SKIPPED
- CANCELLED

Align with existing contracts where available.

Commit:

`feat(queue): initialize queue feature structure`

## Stage 02 — Queue synthetic mock data and service layer

Implement:

- Fictional patient records.
- Synthetic confirmed appointments.
- Mock queue records.
- Mock consultation durations.
- Synthetic waiting-time estimates.
- Typed mock service functions.
- Consistent mock state.

Reuse the shared appointment integration contract.

Do not import unfinished Member 01 feature files.

Commit:

`feat(queue): add synthetic queue data and mock services`

## Stage 03 — Queue Management Dashboard

Implement:

- Total patients in queue.
- Waiting patients.
- Current patient.
- Completed consultations.
- Queue progress.
- Estimated waiting time.
- Current queue overview.
- Quick patient check-in action.
- Call Next Patient action.

Ensure summary values update dynamically.

Follow the established Figma dashboard structure and navy/teal theme.

Commit:

`feat(queue): implement queue management dashboard`

## Stage 04 — Patient Check-in Page

Implement:

- Patient search.
- Eligible appointment search.
- Confirmed appointment verification using mock data.
- Assigned doctor display.
- Patient check-in confirmation.
- Duplicate check-in prevention.
- Mock queue number display.
- Success and error notifications.

Use mock behaviour only.

Do not implement actual backend queue-number generation.

Commit:

`feat(queue): implement patient check-in interface`

## Stage 05 — Patient Queue List

Implement:

- Queue number.
- Patient name.
- Assigned doctor.
- Appointment time.
- Check-in time.
- Queue position.
- Estimated waiting time.
- Queue status.
- Available actions.
- Search.
- Filters.
- Sorting.

Commit:

`feat(queue): implement patient queue list and filters`

## Stage 06 — Queue Status Management

Create reusable status badges.

Implement valid mock status transitions.

Prevent invalid status changes and duplicate actions.

Update the queue dashboard and waiting room state after changes.

Commit:

`feat(queue): implement queue status management`

## Stage 07 — Call Next Patient

Implement:

- Call next eligible waiting patient.
- Display current called patient.
- Start consultation.
- Skip patient.
- Complete consultation.
- Confirm relevant actions.
- Update queue position.
- Update mock waiting-time estimates.

Prevent multiple conflicting active consultations within the same mock doctor queue.

Commit:

`feat(queue): implement call next patient workflow`

## Stage 08 — Estimated Waiting Time

Implement:

- Estimated waiting-time display.
- Mock estimated times.
- Dynamic UI updates after queue changes.
- Appropriate labels identifying estimates.
- Queue progress indicators.

The actual intelligent waiting-time prediction algorithm is outside this frontend assignment.

Do not claim that a real AI or prediction backend has been implemented.

Commit:

`feat(queue): display dynamic estimated waiting times`

## Stage 09 — Waiting Room Display

Develop a responsive waiting room screen suitable for large displays.

Include:

- Current queue number.
- Upcoming queue numbers.
- Doctor or consultation room.
- Estimated waiting time.
- Queue progress.
- Clear call-next indicators.

Use readable typography and a professional healthcare design.

Do not display patient names, contact details or medical information on the public-facing screen.

Do not weaken existing authentication or route protection.

Commit:

`feat(queue): implement waiting room display`

## Stage 10 — Dynamic queue refresh

Implement controlled queue refresh or polling.

Ensure:

- No overlapping requests.
- Proper timer cleanup.
- Dynamic queue updates.
- Loading state.
- Offline and error handling.
- Retry functionality.
- Consistent state after check-in and status changes.

Commit:

`feat(queue): implement dynamic queue refresh`

## Stage 11 — Reusable queue components and UI states

Create or reuse:

- QueueSummaryCards
- QueueTable
- QueueSearchBar
- QueueFilters
- QueueStatusBadge
- PatientCheckInForm
- CallNextPatientCard
- WaitingRoomDisplay
- EstimatedWaitTime
- QueueProgressIndicator

Implement:

- Loading states.
- Empty states.
- No results states.
- Success notifications.
- Error states.
- Responsive layouts.
- Accessible controls.

Commit:

`feat(queue): improve reusable components and UI states`

## Stage 12 — Queue API integration preparation

Create typed frontend services:

- getQueue()
- getQueueEntry()
- getEligibleAppointments()
- checkInPatient()
- callNextPatient()
- updateQueueStatus()
- getEstimatedWaitingTime()
- getWaitingRoomDisplay()

Separate mock implementations from future HTTP adapters.

Document proposed API endpoints, payloads, response types and authentication requirements.

Commit:

`feat(queue): prepare backend API integration`

## Stage 13 — Member 02 testing

Add relevant frontend tests for:

- Patient check-in.
- Appointment eligibility.
- Duplicate check-in prevention.
- Queue search and filtering.
- Queue status transitions.
- Calling next patient.
- Consultation completion.
- Estimated waiting-time display.
- Waiting room updates.
- Dynamic queue refresh.
- Loading and error states.

Execute available validation commands.

Fix verified errors.

Commit:

`test(queue): cover queue management workflows`

Perform a Member 02 deficiency audit and commit actual fixes separately.

Document completed work and limitations.

Commit:

`docs(queue): document frontend implementation and API contracts`

Record the Member 02 branch name, final commit hash and validation results.
