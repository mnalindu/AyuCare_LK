# API contract: patient app v3

One contract for the app (zod, `mobile/src/types/`) and the backend (`backend/src/mobile/`). If code and this file differ, stop and fix the difference; do not let each side guess.

## 1. Rules for every endpoint
- Base path `/api/v1` of the selected hospital branch. Each branch is its own system with its own database and its own patient accounts.
- Dates `YYYY-MM-DD`, times `HH:mm`, timestamps ISO 8601 with offset or `Z`. The day changes at midnight in Asia/Colombo.
- Money is whole cents in LKR: `amountCents: 150000` means `LKR 1,500.00`. Never a decimal number.
- Lists: `?page=1&limit=20` (max 100) and `{ items, page, limit, total, totalPages }`.
- Errors: `{ statusCode, message, code?, path, timestamp }`. `code` is new in v3. The filter `backend/src/common/http-exception.filter.ts` drops it today, so step B00 adds it.
- Another patient's id always gives `404`, never `403`, so ids cannot be probed.
- `Cache-Control: no-store` on everything except `/public/*`.
- `POST` requests that create something accept `Idempotency-Key: <uuid>`. The same key from the same account returns the first result.
- Profile: requests for a family member carry `X-AyuCare-Profile: <patientId>`. Without it, the account owner is meant. Not linked or expired: `403 PROFILE_NOT_LINKED`.
- Optional data is `null`, not an empty string. The app hides it. Never fill it with an invented value.

Error codes: `INVALID_CREDENTIALS` `ACCOUNT_LOCKED` `CLAIM_FAILED` `WRONG_PASSWORD` `REFRESH_INVALID` `REAUTH_REQUIRED` `RATE_LIMITED` `SLOT_TAKEN` `DUPLICATE_BOOKING` `NOT_CANCELLABLE` `NOT_RESCHEDULABLE` `PASS_NOT_AVAILABLE` `ORDER_EXISTS` `ORDER_NOT_CANCELLABLE` `PROFILE_NOT_LINKED` `CONSENT_REQUIRED` `FEATURE_OFF` `FEEDBACK_EXISTS`

## 2. Patient sign-in: new paths
The staff backend already owns `/auth/login`, `/auth/me` and `/auth/logout`, and these accept staff only. The app's present adapter (`mobile/src/api/auth.ts`) calls `/auth/mobile/login`, `/auth/me`, `/auth/refresh`, `/auth/logout` and `/auth/change-password`. A patient token would be refused on `/auth/me` and the app would sign out at once. So v3 moves all patient sign-in to `/auth/patient/*`. Change the adapter in step I01.

| Method and path | Body | Reply |
|---|---|---|
| POST `/auth/patient/login` | `{ email, password, deviceName? }` | `{ accessToken, refreshToken, expiresIn, user }` |
| POST `/auth/patient/refresh` | `{ refreshToken }` | `{ accessToken, refreshToken, expiresIn }` |
| POST `/auth/patient/logout` | `{ refreshToken? }` | 204 |
| GET `/auth/patient/me` | | `user` |
| POST `/auth/patient/claim/verify` | `{ patientNumber, dateOfBirth, phone }` | 204 |
| POST `/auth/patient/claim` | the same plus `{ email, password }` | 204 |
| POST `/auth/patient/forgot-password` | `{ email }` | always 204 |
| POST `/auth/patient/reset-password` | `{ token, newPassword }` | 204 |
| POST `/auth/patient/change-password` | `{ currentPassword, newPassword }` | 204 |
| POST `/auth/patient/reauth` | `{ password }` | `{ reauthToken, expiresIn: 300 }` |

`user = { id, role: "PATIENT", fullName, email, patientId }`

Staff accounts do not exist on this path, so a doctor who tries gets the normal "Email or password is incorrect." The message "Use the AyuCare staff web portal." stays for any reply whose role is not PATIENT.

`patientNumber` is a number in the database and text in the app. Show it as `PT-` plus at least 6 digits (`10233` becomes `PT-010233`). Accept `PT-010233`, `010233` and `10233` as input. Phone numbers are compared after changing `+94 7X`, `0094 7X` and `07X` to the same form.

## 3. Public, no sign-in (no patient data)
| Method and path | Reply |
|---|---|
| GET `/public/branch` | `BranchInfo` |
| GET `/public/doctors` | `PublicDoctor[]` (path already used by the app) |
| GET `/public/doctors/:id/today` | `DoctorToday` |

```ts
BranchInfo = { name, chainName: string|null, city,
  contact: { phone, email, address, emergencyPhone } /* each string|null */,
  location: { latitude, longitude } | null,
  openingHours: { day: 0..6, open: "HH:mm", close: "HH:mm" }[],
  departments: { name, description: string|null }[],
  services: string[],
  features: { pharmacy, labs, bills, family, push, onlinePayment, delivery } /* booleans */,
  updatedAt }
PublicDoctor = { id, fullName, specialty, availableDays?: number[], room?: string|null, feeCents?: number|null }
DoctorToday = { doctorId, date,
  session: "NOT_WORKING" | "NOT_STARTED" | "RUNNING" | "ENDED",
  startsAt: "HH:mm"|null, endsAt: "HH:mm"|null,
  nowServing: string|null, waitingCount: number, estimatedWaitMinutes: number|null, updatedAt }
```

## 4. Booking and queue (paths the app already uses)
| Method and path | Notes |
|---|---|
| GET `/me`, PATCH `/me/profile` | `PatientProfile`; only phone, email, address can change |
| GET `/doctors` | `Doctor[]` with `nextAvailableDate` |
| GET `/doctors/:id/availability?from&to` | `[{ date, freeCount }]`, at most 31 days |
| GET `/doctors/:id/slots?date` | `[{ time, available }]`, 30-minute slots like the staff availability |
| GET `/me/appointments?scope=upcoming\|past\|cancelled` | page of `Appointment` |
| GET `/me/appointments/:id` | `Appointment` |
| POST `/me/appointments` | `{ doctorId, date, time, reason? }`, reason at most 200 characters |
| POST `/me/appointments/:id/cancel` | `{ reason? }` |
| POST `/me/appointments/:id/reschedule` | `{ date, time }` |
| GET `/me/queue` | `PatientQueue` or `null` |
| GET `/me/appointments/:id/pass` | `VisitPass` |
| POST `/me/appointments/:id/feedback` | `{ rating: 1..5, comment? }`, reply 204 |

`VisitPass = { token, shortCode, expiresAt, appointmentId }`

### Status mapping (done in the backend mobile layer, nowhere else)
| Database `AppointmentStatus` | App status |
|---|---|
| SCHEDULED | CONFIRMED |
| CHECKED_IN | CHECKED_IN |
| IN_PROGRESS | IN_CONSULTATION |
| COMPLETED / CANCELLED / NO_SHOW | same name |

`REQUESTED` stays in the app's type but the backend does not send it.

| Today's situation | App queue reply |
|---|---|
| Appointment today, no queue entry, SCHEDULED | status `NOT_CHECKED_IN`, `queueNumber: "-"`, ahead 0, estimate null |
| Queue entry WAITING, CALLED, IN_CONSULTATION, COMPLETED, SKIPPED | same name |
| Queue entry CANCELLED, or nothing today | `null` |

`queueNumber` is the database `position` as text, because the waiting-room screen shows that number. `patientsAhead` and `estimatedWaitMinutes` come from `QueuePrediction`. With more than one visit today, return the active one, else the next one.

## 5. Records
| Method and path | Reply |
|---|---|
| GET `/me/visits` | page of `VisitSummary` |
| GET `/me/visits/:id` | `VisitDetail` |
| GET `/me/health-summary` | `{ allergies: Allergy[], allergiesReviewedAt: string\|null, history: { id, summary, recordedAt }[] }` |
| GET `/me/prescriptions`, `/me/prescriptions/:id` | page of, or one, `Prescription` |
| GET `/me/labs`, `/me/labs/:id` | page of, or one, `LabReport` |
| GET `/me/labs/trend?testCode&unit` | `{ testCode, name, unit, points: { at, value }[] }` |
| POST `/me/requests` | `{ type: "CORRECTION", message, relatedType?, relatedId? }` |

```ts
VisitSummary = { id, date, time, doctor: { id, fullName, specialty }, released: boolean, diagnosis: string|null }
VisitDetail  = VisitSummary & { complaints, findings /* string|null */,
  vitals: { code, label, value: number, unit: string|null }[],
  prescriptionIds: string[], labReportIds: string[], billId: string|null }
Allergy = { id, substance, reaction: string|null, severity: "MILD"|"MODERATE"|"SEVERE"|null }
Prescription = { id, number, issuedAt, doctor: { id, fullName, specialty }, visitId, notes: string|null,
  items: { id, medicineName, strength: string|null, dose, route: string|null, frequency, durationDays: number|null,
           quantity: number|null, instructions: string|null }[],
  pharmacyOrderId: string|null }
LabReport = { id, number, title, status: "ORDERED"|"COLLECTED"|"PROCESSING"|"RELEASED",
  orderedAt, releasedAt: string|null, doctor: { id, fullName }|null, comment: string|null,
  results: { code, name, value: string, numericValue: number|null, unit: string|null,
             referenceRange: string|null, flag: "LOW"|"HIGH"|"ABNORMAL"|null }[] } /* [] until RELEASED */
```
All paths in this section except `POST /me/requests` need consent (section 8); without it `403 CONSENT_REQUIRED`.

`released` is true only for encounter status `SIGNED`. The database field `ClinicalEncounter.notes` is the doctor's own note. It is never part of any patient reply. Existing encounters also keep free-form `observations`; do not send them.

## 6. Pharmacy
| Method and path | Notes |
|---|---|
| GET `/me/pharmacy/orders`, `/:id` | `PharmacyOrder` |
| POST `/me/pharmacy/orders` | `{ prescriptionId, kind: "NEW"\|"REFILL", note? }` |
| POST `/me/pharmacy/orders/:id/cancel` | `{ reason? }` |

```ts
PharmacyOrder = { id, number, kind, prescriptionId, createdAt, updatedAt, note: string|null,
  status: "SUBMITTED"|"ACCEPTED"|"READY"|"COLLECTED"|"REJECTED"|"CANCELLED",
  statusReason: string|null, canCancel: boolean, billId: string|null, totalCents: number|null,
  items: { id, medicineName, strength: string|null, quantity: number|null, available: boolean|null,
           unitPriceCents: number|null, lineTotalCents: number|null, pharmacistNote: string|null }[],
  history: { status, at }[] }
```
Changes: SUBMITTED to ACCEPTED, REJECTED or CANCELLED; ACCEPTED to READY, REJECTED or CANCELLED; READY to COLLECTED. Nothing else.

## 7. Bills
| Method and path | Reply |
|---|---|
| GET `/me/bills?status=` | page of `Bill` without lines |
| GET `/me/bills/:id` | `Bill` |

```ts
Bill = { id, number, kind: "CONSULTATION"|"PHARMACY"|"OTHER", issuedAt,
  status: "UNPAID"|"PART_PAID"|"PAID"|"VOID",
  patient: { fullName, patientNumber }, branch: { name, address: string|null, phone: string|null },
  lines: { id, description, quantity: number, unitPriceCents, totalCents }[],
  subtotalCents, discountCents, totalCents, paidCents, balanceCents,
  payments: { id, method: "CASH"|"CARD"|"BANK"|"OTHER", amountCents, paidAt }[],
  appointmentId: string|null, pharmacyOrderId: string|null }
```

## 8. Notifications, family, privacy, tracker
| Method and path | Notes |
|---|---|
| GET `/me/notifications`, GET `/me/notifications/unread-count` | page of `{ id, type, title, body, target: { screen, id: string\|null }\|null, createdAt, readAt: string\|null }`; the count is `{ count }` |
| POST `/me/notifications/:id/read`, `/me/notifications/read-all` | 204 |
| PUT `/me/devices/push`, DELETE `/me/devices/push` | `{ expoPushToken, platform }`, tied to this device session, reply 204 |
| GET `/me/sessions`, DELETE `/me/sessions/:id`, POST `/me/sessions/revoke-others` | `{ id, deviceName: string\|null, createdAt, lastUsedAt, current }` |
| GET `/me/family` | `{ id, patientId: string\|null, fullName: string\|null, relationship, status, expiresAt: string\|null }[]` |
| POST `/me/family` | `{ patientNumber, dateOfBirth, relationship }`; same reply whether or not a match exists: one link with status `PENDING`, `fullName` and `patientId` null |
| DELETE `/me/family/:id` | 204 |
| GET `/me/access-log` | `{ id, actorRole, action, at }` page |
| GET `/me/consent`, POST `/me/consent`, DELETE `/me/consent` | `{ requiredVersion, acceptedVersion: string\|null, acceptedAt: string\|null }`; POST sends `{ version }`, DELETE gives 204 |
| GET `/me/requests`, POST `/me/requests` | types `CORRECTION`, `DATA_COPY`, `CLOSE_ACCOUNT`; the last two need header `X-Reauth: <reauthToken>`; `{ id, type, status, message: string\|null, createdAt, decidedAt: string\|null }`, status `PENDING` `COMPLETED` `REJECTED`; GET gives a page |
| GET, POST `/me/readings`; PATCH, DELETE `/me/readings/:id` | `{ id, type, value, value2: number\|null, unit, takenAt, note: string\|null }`; GET `?type=` gives a page, DELETE gives 204 |

`fullName` and `patientId` of a family link stay `null` until staff approve it. Relationship: `CHILD` `PARENT` `SPOUSE` `OTHER`. Status: `PENDING` `APPROVED` `REJECTED` `REVOKED` `EXPIRED`.

Owner-only paths ignore the profile header: everything under `/auth/patient`, `/me/sessions`, `/me/devices`, `/me/consent`, `/me/family`, and `CLOSE_ACCOUNT`.

`target.screen` is one of `appointment` `queue` `prescription` `pharmacyOrder` `lab` `bill` `family` `requests`. The app maps it to a route from a fixed list and ignores anything else.

Reading types and entry limits (entry mistakes only, not medical limits): `BLOOD_PRESSURE` mmHg, value 40 to 300 and value2 20 to 200, value above value2; `BLOOD_SUGAR` mg/dL 10 to 1000 or mmol/L 0.5 to 55; `WEIGHT` kg 0.5 to 400; `TEMPERATURE` °C 25 to 45; `PULSE` bpm 20 to 300.

## 9. Staff endpoints that feed the app
Used by the staff web app. Guarded by the existing staff JWT and `@Roles`.

| Method and path | Roles |
|---|---|
| PUT `/staff/branch` | CLINIC_ADMIN, SUPER_ADMIN |
| PUT `/staff/doctors/:userId/profile` (name, specialty, room, fee, public or not) | CLINIC_ADMIN, SUPER_ADMIN |
| POST `/staff/visit-pass/check-in` `{ token }` or `{ shortCode }` | RECEPTIONIST, CLINIC_ADMIN |
| POST `/staff/patients/:id/allergies`, DELETE `/staff/allergies/:id` | DOCTOR with this patient assigned |
| POST `/staff/labs`, PATCH `/staff/labs/:id` | DOCTOR, CLINIC_ADMIN |
| POST `/staff/labs/:id/release` | DOCTOR |
| GET, POST, PATCH `/staff/medicines` | PHARMACIST, CLINIC_ADMIN |
| GET `/staff/pharmacy/orders`; PATCH `/staff/pharmacy/orders/:id/items`; POST `.../:id/accept`, `/ready`, `/collect`, `/reject` | PHARMACIST |
| GET `/staff/bills`; POST `/staff/bills` for other charges; POST `.../:id/payments`, `/discount`, `/void` | CASHIER, CLINIC_ADMIN |
| GET `/staff/family-links`; POST `.../:id/approve`, `/reject` | RECEPTIONIST, CLINIC_ADMIN |
| GET `/staff/requests`; POST `.../:id/complete`, `/reject` | CLINIC_ADMIN |

## 10. JSON Schemas
Step S03 writes `docs/mobile/v3/schemas/<Type>.json` from the zod types with `z.toJSONSchema`. Backend tests validate real replies against these files (dev dependency `ajv`, plus `ajv-formats` if a format needs it). This is how both sides stay equal. Regenerate the files when a zod type changes; a test fails when they are out of date.
