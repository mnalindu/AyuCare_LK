# Backend plan: steps B00 to B08

The app can only be fully real when the hospital system offers this data. Today it has staff sign-in, patients, schedules, appointments, queue, encounters and prescriptions. It has no patient accounts, pharmacy, bills, labs or notifications. These steps add them.

## Ground rules
- **Ownership.** Nalindu owns the backend. Work on the local v3 branch only. Never push. The owner of this project shows him the change list before any pull request.
- **Where code goes.** Everything new is in `backend/src/mobile/<area>/` and `backend/test/mobile/`. Team-owned files that may change, and only like this:

| File | Allowed change |
|---|---|
| `backend/src/app.module.ts` | import `MobileModule` |
| `backend/src/appointments/appointments.module.ts` | `exports: [AppointmentsService]` |
| `backend/src/common/http-exception.filter.ts` | add `code` to the reply when the exception body has a string `code` |
| `backend/prisma/schema.prisma` | new models and the back-relations they need |
| `backend/prisma/migrations/` | new folders only |
| `backend/package.json` and lockfile | packages listed here |
| `backend/.env.example` | new variable names with empty or safe example values |

- **Migrations are additive.** Create the SQL with `npx prisma migrate dev --create-only --name <name>`, read it, and stop if it has DROP, DELETE, a type change or a new NOT NULL column without a default on an existing table. Never reset a database.
- **Reuse the team's services.** Call `AppointmentsService` and `QueueService`. Do not copy their rules. Their advisory locks are what stops double booking.
- **Test database.** Use the team's `SPRINT02_TEST_DATABASE_URL` (its name must contain `/ayucare_sprint02_test`). Ask the owner to set it. Never run tests on `ayucare_db`.
- **Packages allowed:** `@nestjs/throttler`, `expo-server-sdk`, `nodemailer` (and types); dev: `ajv`, `ajv-formats`. Install with exact versions.

## Facts about the present code (checked 20 December 2026 on origin/devops/web-cd)
1. `JwtAuthGuard` is global and knows staff only. Patient controllers must skip it and use their own guard.
2. `Appointment.createdById` is required and points to a staff user, so a patient cannot be the creator. Use one locked system staff user per branch (below).
3. `User` has no name. Doctors need `DoctorProfile`.
4. `AppointmentsService.create` wants `startsAt` and `endsAt` with an offset. The app sends `date` and `time`.
5. Staff availability offers 30-minute slots. Use the same length, or phone and web will disagree.
6. `patients.date_of_birth` and `patients.phone` can be empty. Such a patient cannot claim an account until reception completes the record.
7. Visits are completed in two places, `QueueService.change('complete')` and `ClinicalService.complete`. Both set the appointment to COMPLETED.
8. The request log has method, status and time only. Keep it that way.

## Structure
```
backend/src/mobile/
  mobile.module.ts  mobile.env.ts  errors.ts (ApiException with code)  colombo.ts (dates)
  auth/  public/  booking/  records/  labs/  pharmacy/  billing/  notifications/  family/  privacy/  tracker/  staff/
```
`@PatientRoute()` is one decorator that combines `@Public()` (skips the staff guard), `@UseGuards(PatientJwtGuard, ProfileGuard)` and the Swagger bearer mark. **Danger:** a controller with `@Public()` but without the patient guard is open to the world. So never use `@Public()` alone under `/me`, and keep the B00 test that lists every registered route under `/api/v1/me` and expects 401 without a token.

Patient tokens: HS256, own secret `PATIENT_JWT_SECRET`, claims `sub` (account id), `sid` (session id), `aud: "ayucare-patient"`, `iss: BRANCH_ID`. The guard checks signature, audience, issuer, active account and open session.

`mobile.env.ts` validates `PATIENT_JWT_SECRET` (32+ characters, different from `JWT_ACCESS_SECRET`), `VISIT_PASS_SECRET`, `BRANCH_ID`, `MAIL_*` (optional), `EXPO_PUSH_ENABLED`, `APP_RESET_LINK`. In production a missing secret stops the start. In development and tests a random secret is made for the process with a warning, so the team's existing setup keeps working.

## Models to add (Prisma, snake_case columns like the rest of the schema)
```
DoctorProfile      userId @id, fullName, specialty, registrationNumber?, room?, feeCents Int?, isPublic @default(false)
BranchInfo         id @id @default(1), name, chainName?, city, contact Json, location Json?, openingHours Json, departments Json, services String[], features Json
PatientAccount     id, patientId @unique, email @unique, passwordHash, isActive, failedCount, lockedUntil?, lastLoginAt?, closedAt?
PatientSession     id, accountId, tokenHash @unique, previousTokenHash?, deviceName?, pushToken?, platform?, createdAt, lastUsedAt, expiresAt, revokedAt?
PasswordResetToken id, accountId, tokenHash @unique, expiresAt, usedAt?
IdempotencyRecord  accountId + key @@unique, route, resultId, createdAt
VisitPassUse       jti @id, appointmentId, usedAt
PatientAllergy     id, patientId, substance, reaction?, severity?, recordedById, createdAt, removedAt?
LabReport          id, number @unique autoincrement, patientId, encounterId?, orderedById, title, status, orderedAt, releasedAt?, releasedById?, comment?
LabResult          id, reportId, code, name, value, numericValue Decimal?, unit?, referenceRange?, flag?, position
Medicine           id, name, strength?, form?, unitPriceCents, stockQuantity, isActive, @@unique([name, strength, form])
PharmacyOrder      id, number @unique autoincrement, patientId, prescriptionId, kind, status, statusReason?, note?, createdAt, updatedAt
PharmacyOrderItem  id, orderId, prescriptionItemId, medicineId?, quantity?, available?, unitPriceCents?, pharmacistNote?
PharmacyOrderEvent id, orderId, status, actorId?, at
Bill               id, number @unique autoincrement, kind, patientId, appointmentId? @unique, pharmacyOrderId? @unique, status, discountCents, issuedAt, voidedAt?, voidReason?
BillLine           id, billId, description, quantity, unitPriceCents, position
Payment            id, billId, method, amountCents, reference?, receivedById, paidAt
PatientNotification id, accountId, dedupeKey @unique, type, title, body, target Json?, createdAt, readAt?, pushedAt?
FamilyLink         id, accountId, patientId, relationship, status, expiresAt?, decidedById?, decidedAt?, createdAt
ConsentRecord      id, accountId, version, acceptedAt, withdrawnAt?
AccessLog          id, patientId, actorType, actorId, actorRole, action, at, @@index([patientId, at])
PatientRequest     id, accountId, patientId, type, message?, status, createdAt, decidedAt?, decidedById?
HealthReading      id, patientId, type, value Decimal, value2 Decimal?, unit, takenAt, note?, createdAt
VisitFeedback      id, appointmentId @unique, patientId, rating, comment?, createdAt
```
Use one migration per step. Add foreign keys with `onDelete: Restrict` for clinical and money data.

## B00 Module and merge
1. `git fetch origin`, then `git merge --no-ff origin/devops/web-cd`. If there is any conflict, stop and show it.
2. Tag `baseline/v3-backend` on the merge commit. Run all earlier backend tests.
3. Change the error filter, with tests for a string body, an array message, and a body with `code`.
4. Make `MobileModule`, the env check, the guards and the route-listing test.

## B01 Patient accounts
- Passwords: argon2id, at least 10 characters with one number (the app already says this). Verify a dummy hash for unknown emails, like the staff login does.
- Claim: compare number, date of birth and normalised phone. One message for every failure: `CLAIM_FAILED`. Five tries per 15 minutes for each patient number and for each IP address.
- Login: five wrong tries lock the account for 15 minutes.
- Refresh tokens: 32 random bytes, stored as SHA-256. Each use gives a new one. If the previous one is used again more than 10 seconds later, revoke the session. The 10 seconds cover a lost reply on a weak network.
- Mail: send the reset link through SMTP settings if present. Without them, log "mail is not configured" without address or token, and report it as an open item for the owner.

## B02 Booking and queue
- **System actor.** At start, find or create one staff user `mobile-app@system.invalid`, role RECEPTIONIST, `isActive: false`, random unusable password. Pass its id as `actorId`. It can never sign in because inactive users are refused. Add a test for that.
- Book: check one booking per doctor per day (`DUPLICATE_BOOKING`), check the time is a real slot, build `startsAt` with `+05:30`, `endsAt` 30 minutes later, call `AppointmentsService.create`. Change its overlap conflict into `SLOT_TAKEN`.
- Cancel and reschedule: first load by id **and** patientId, then call the service.
- `DoctorToday`: use today's schedule and queue entries, and the functions in `queue/prediction.ts` for the estimate. If the numbers cannot be known, send `null`.
- Visit pass: signed token with `jti`, appointment id, `aud: "visit-pass"`, 5 minutes. `shortCode` is 8 characters without 0, O, 1, I and lives equally long. Check-in calls `QueueService.checkIn`.

## B03 Records and labs
- Select fields one by one in Prisma. Never return a whole `ClinicalEncounter`; `notes` must not even be loaded.
- Health reads require the current consent version: `403 CONSENT_REQUIRED`.
- Write the access log in the same request. Staff reads through the team's existing endpoints are not logged yet; list this in the web-team notes.

## B04 Pharmacy
- The prescription stores free text, so the pharmacist links each item to a `Medicine` or marks it not available. The system never guesses a match.
- Each status change is one guarded update (`updateMany` with the expected old status). The stock change is in the same transaction, with `stockQuantity >= quantity` in the condition.

## B05 Automatic bills
- `BillingJob` runs every 30 seconds and also before a bill list is read. It finds completed appointments without a bill and ready orders without a bill, and creates them. The unique columns `appointmentId` and `pharmacyOrderId` make repeats harmless. This covers both completion paths without changing the team's services.
- Start date: only visits completed after `BILLING_START_AT`, so old visits do not get surprise bills.
- Consultation price is `DoctorProfile.feeCents` at that moment, copied to the line. No fee set: no bill, and the visit appears in `GET /staff/bills?missingFee=true`.
- Totals are computed on the server from lines. Payment locks the bill row first.
- Online payment stays off. It needs a merchant account and a signed server callback. Do not build a card form.

## B06 Notifications
- One job (15 seconds) turns changes into notifications using `dedupeKey`, for example `queue-called:<entryId>:<calledAt>`. "Two patients ahead" is sent once per visit.
- Push through `expo-server-sdk` after the row is saved, in batches, with receipts. `DeviceNotRegistered` clears the token.
- Push text examples: "It is your turn. Please go to the consultation room." and "You have a new lab report." Never the test name, medicine or amount.

## B07 Family and privacy
- `ProfileGuard` reads `X-AyuCare-Profile`, accepts the owner or an approved, unexpired link, and puts `request.profilePatientId` on the request. Services use only that value.
- `CHILD` links get `expiresAt` = 18th birthday.
- Closing an account: staff approve it, sessions are revoked, email is freed, sign-in is blocked. Clinical and billing records stay with the hospital. How long they must be kept is the hospital's decision; do not write a period in the code or the text.

## B08 Demo data and hand-over
- `backend/scripts/seed-mobile-demo.ts`: refuses unless `NODE_ENV=development`; synthetic names; one patient with an account, a child, three doctors with profiles and fees, schedules, past signed visits, prescriptions, labs, orders and bills. Passwords come from an environment variable, never from the file.
- `docs/mobile/v3/WEB_TEAM_HANDOVER.md`: the staff screens that are missing on the web (branch details, doctor profiles, pass check-in, allergies, labs, medicines and orders, bills and payments, family approval, patient requests), each with endpoint, role and what the patient sees afterwards. Until they exist, staff use Swagger or Postman.
