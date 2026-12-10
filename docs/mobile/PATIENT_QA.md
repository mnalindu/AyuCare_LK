# Patient app — manual QA checklist

Run on a real phone with Expo Go (`cd mobile && npx expo start`). Tick each line. Repeat the layout checks on a small phone (360 dp wide / iPhone SE) and with system font size at its largest step.

## Sign-in and account
- [ ] Demo mode: "Continue as demo patient" opens Home with the yellow "Demo data" banner.
- [ ] Email sign-in with a wrong password shows "Email or password is incorrect."
- [ ] Doctor account in Patient mode shows "This is a doctor account. Switch to "Doctor" to sign in."
- [ ] Staff account (e.g. reception) shows "Use the AyuCare staff web portal." and stays signed out.
- [ ] Close the app fully and reopen: still signed in.
- [ ] Create patient account: wrong date of birth shows the generic message (never says which field was wrong). Demo: patient number `PT-010233`, use the date of birth and phone of that patient from the mock data.
- [ ] Forgot password always shows "If the details match, you will receive instructions."
- [ ] Profile → Sign out asks for confirmation, then returns to sign-in. Signing in again as another user shows none of the previous user's data.

## Home
- [ ] Greeting uses the first name and the Colombo date.
- [ ] Today's queue card appears (demo patient has a visit today) and opens the Queue tab.
- [ ] Next appointment card opens the detail screen. Quick actions work.
- [ ] Pull to refresh works.

## Appointments
- [ ] Upcoming / Past / Cancelled tabs show the right lists; times are 12-hour (`09:30 AM`).
- [ ] Detail: status timeline, clinic info, Reschedule and Cancel only on changeable appointments.
- [ ] Cancel: confirmation sheet, optional reason, button shows a spinner, toast "Appointment cancelled.", lists and Home update.
- [ ] Double-tapping "Yes, cancel" cancels once.

## Book
- [ ] Search doctors by name and by specialty.
- [ ] Days without free times are greyed out; the strip shows "N free".
- [ ] Taken times are greyed and struck through; Continue is disabled until a free time is chosen.
- [ ] Back navigation keeps the doctor, date, time and reason.
- [ ] Confirm shows a spinner, then the success screen. "View my appointments" lands on the Appointments tab.
- [ ] Slot taken meanwhile (book the same time from the web, or a second phone): app returns to the time step with "That time was just taken. Please choose another."
- [ ] Booking the same doctor twice on one day shows the backend message.
- [ ] Reschedule from detail: starts at the date step with the same doctor; success says "Appointment rescheduled".

## Live queue
- [ ] Large queue number, status badge, "N patients ahead", "About N min" with the estimate note.
- [ ] Demo: the queue moves about every 20 s; when called, a teal banner "Please proceed to Dr …'s room" appears and the phone vibrates once (not on every refresh).
- [ ] "Updated hh:mm AM" changes every ~10 s while the tab is open; polling stops when you leave the tab or background the app.
- [ ] No other patient's name or number is ever shown.

## Profile
- [ ] Name, patient number and date of birth are read-only with "contact the clinic" note.
- [ ] Phone/email/address validate (Sri Lankan mobile format), Save is disabled until something changes, toast on success.
- [ ] Change password validates (10+ chars, one number, match).
- [ ] Privacy notice is clearly marked "to be provided by the clinic". App version shows.

## Offline
- [ ] Turn on airplane mode: dark "Offline — showing last saved data" banner; lists still show last data.
- [ ] Cancel, Reschedule, Confirm booking and Save are disabled with "You are offline…".
- [ ] Turn the network back on: banner disappears and data refreshes.

## Accessibility
- [ ] TalkBack / VoiceOver reads every button with a clear name (date chips, time slots, tabs).
- [ ] All buttons are easy to tap (48 dp); nothing is cut off at the largest font size.

## Open questions for the supervisor
- Account deletion request is not in v1. Should patients be able to request deletion from the app?
- Final privacy notice text and consent wording.
- Whether patients may self-register (claim) or only by clinic invitation.
