# Doctor app — manual QA checklist

Run on a real phone with Expo Go (`cd mobile && npx expo start`). Repeat layout checks on a small phone (360 dp / iPhone SE) and at the largest system font size.

## Sign-in
- [ ] Demo mode: "Continue as demo doctor" opens the Today tab with the "Demo data" banner.
- [ ] Real backend: the doctor signs in with the same DOCTOR account used on the staff web portal.
- [ ] Patient account in Doctor mode shows "This is a patient account. Switch to "Patient" to sign in."
- [ ] Receptionist / admin / pharmacist / cashier accounts show "Use the AyuCare staff web portal." and stay signed out.

## Today
- [ ] Greeting "Hello, Dr <last name>" and the Colombo date.
- [ ] Stat cards: appointments today, waiting now, completed, average consult (only when the API sends it).
- [ ] Next patient card shows the current or first waiting patient; button opens the Queue tab.
- [ ] Today's appointments are in time order with status badges; tapping opens the detail.
- [ ] Pull to refresh; auto refresh about every 30 s while on the tab.

## Appointments
- [ ] Today / Tomorrow / This week ranges; This week rows show the day.
- [ ] Search by patient name only searches this doctor's appointments.
- [ ] Detail shows only the patient fields the API returns (age, gender, phone, allergies, notes).
- [ ] "Mark completed" / "Mark no show" appear only when the API allows them; both ask for confirmation; toast on success.

## Queue
- [ ] Counts header (Waiting / Done / Skipped) and ordered list with queue number, first name + initial, priority, status, minutes waiting.
- [ ] "Call next patient" is disabled with a reason when nobody is waiting or someone is already current.
- [ ] Call next → toast "Patient called." and the phone vibrates; current patient card shows Start consultation / Skip.
- [ ] Start → Complete moves the patient to Done; Skip asks for confirmation.
- [ ] Conflict test: open the same doctor's queue on the web (or a second phone) and call next there first. Tapping Call next on the phone shows "The queue changed on another device. Showing the latest." and the screen updates.
- [ ] The list refreshes about every 10 s while the tab is open, and stops in the background.

## Schedule
- [ ] Two-week day strip (this week and next) with booked counts.
- [ ] Day detail: working hours, booked/free counts, slots with patient initials only.
- [ ] Leave and non-working days show "Not available".
- [ ] Header note: "Schedule changes are made by clinic administration."

## Profile
- [ ] Name, specialty, registration number only if the API sends it, phone/email read-only.
- [ ] Change password, privacy notice placeholder, app version, sign out with confirmation.

## Offline
- [ ] Airplane mode: offline banner, last data still visible; Call next, Start, Complete, Skip and status buttons disabled with "You are offline…".

## Sync with the web portal (real backend only)
- [ ] Receptionist checks a patient in on the web → the patient appears as Waiting on the phone within ~10 s.
- [ ] Doctor taps Call next on the phone → the receptionist's queue page and the patient's phone show the change within ~10 s.
