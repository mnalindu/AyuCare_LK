# AyuCare Mobile UI v2 — manual QA checklist

Run on a phone with Expo Go (`cd mobile && npx expo start`). Tick each box in **both themes** unless stated.
Devices: small Android (360 dp wide), large Android, iPhone SE size, a modern iPhone. Repeat the starred (*) items at
**font size 130 %** (phone Settings → Display/Accessibility → Font size) and with **reduce motion on**.

Automated gate (inside `mobile/`): `npx tsc --noEmit`, `npx expo lint`, `npx jest`, `npx expo-doctor`.

## 1. Splash and opening
- [ ] Cold start shows the AyuCare mark animating in, then fades to the landing page (no white flash in dark mode).
- [ ] Reduce motion on: splash is a short simple fade, no scaling or drawing.
- [ ] Status bar icons readable over the splash in both themes.

## 2. Landing page (signed out) *
- [ ] Hero photos crossfade and advance by themselves about every few seconds; messages change with them.
- [ ] Swipe left/right on the hero changes slide; touching the hero pauses auto-advance.
- [ ] Leaving the screen or backgrounding the app stops auto-advance; coming back resumes it.
- [ ] Reduce motion on: no Ken Burns zoom, no parallax, no auto-advance; swiping still works.
- [ ] Hero text, **Book appointment** and **Find a doctor** buttons are fully visible at 360 dp and font 130 % (hero grows, nothing clipped).
- [ ] Page dots: current slide is clear; screen reader announces "page X of Y" and supports swipe up/down to change.
- [ ] Sections fade in once as they scroll into view (hospitals, services, how it works, video, doctors, FAQ, about, footer).
- [ ] Video band plays muted only while on screen, pauses when scrolled away, when another screen opens and when the app is in the background. Poster shows until it plays.
- [ ] FAQ items expand/collapse; screen reader announces expanded/collapsed.
- [ ] Footer links: Privacy notice, Image credits open; contact shows only details from the directory (or "Contact details are provided by your hospital").
- [ ] Pull to refresh works.

## 3. Header blur on scroll
- [ ] At the top the header is transparent over the hero with white text.
- [ ] Scrolling down turns it into frosted glass with dark (light theme) / light (dark theme) text; the search row collapses to a search icon; status bar icons switch colour.
- [ ] Scrolling back up reverses it. No jank or flicker at the threshold.
- [ ] Signed-in tab headers: glass appears after scrolling; title stays readable.

## 4. Theme toggle (both places)
- [ ] Landing header toggle cycles System → Light → Dark; label/hint read by screen reader.
- [ ] Signed-in tab header toggle does the same.
- [ ] Profile → Appearance segmented control matches the current mode and changes it.
- [ ] Choice survives an app restart. System mode follows the phone setting live.

## 5. Search *
- [ ] Opens from the landing search field and the header search icon with a short fade.
- [ ] Typing shows grouped results (doctors, services/specialties, hospitals/branches); no results shows an empty state.
- [ ] Recent searches appear and the clear action removes them.
- [ ] Doctor result opens the profile sheet; **Book** goes to booking (asks for hospital / sign-in first when needed).

## 6. Branch picker
- [ ] Step 1 lists hospitals, step 2 the branches of the chosen hospital; search filters by hospital, branch or city.
- [ ] Sample hospitals show the **Sample** label (dev/mock only). A release build without `EXPO_PUBLIC_DIRECTORY_URL` shows "No hospitals available yet".
- [ ] Last chosen branch is marked; selecting shows a toast and returns.
- [ ] Offline: the last downloaded list still shows.

## 7. Sign in per branch
- [ ] Sign in with no hospital chosen opens the branch picker first, then sign-in ("Signing in to ...").
- [ ] Demo patient and demo doctor sign-in work for the chosen branch.
- [ ] Wrong role (staff account) shows the "Use the staff web portal" message.

## 8. Switch branch clears data
- [ ] Profile → Switch hospital → choose another branch → confirm dialog explains you will be signed out.
- [ ] After confirming: signed out, toast "Switched to ...", previous branch's appointments/queue are not shown anywhere.
- [ ] Signing back in to the first branch restores its own session data only.

## 9. Patient flows *
- [ ] Home: greeting, next appointment card, queue status, quick actions, banner photo with readable text.
- [ ] Appointments: Upcoming / Past / Cancelled tabs; skeleton, empty state with action, error + Retry, pull to refresh.
- [ ] Book: doctor → date → time → reason → review → success; back navigation keeps choices; cancel confirms.
- [ ] Appointment detail: timeline, cancel (confirm dialog), reschedule.
- [ ] Queue: number, people ahead, status, updates on refresh.
- [ ] Profile: details, change password, appearance, hospital, About this app (version, Sample data mode line in mock only, Image credits, Privacy notice), sign out confirms.

## 10. Doctor flows *
- [ ] Today: summary cards, timeline of today's appointments.
- [ ] Appointments list and detail (read-only patient data).
- [ ] Queue: Call next, mark done/skip with confirmation where destructive; list updates.
- [ ] Schedule: week view with blocks and slots.
- [ ] Profile: as for patients.

## 11. Offline
- [ ] Airplane mode: offline banner on data screens, last saved data still visible.
- [ ] Actions that change data are disabled or show "You are offline..." and nothing is lost.
- [ ] Reconnect: data refreshes automatically.

## 12. Reduced motion (phone setting on)
- [ ] Splash: simple fade. Hero: no zoom/parallax/auto-advance. Sections appear without slide-in.
- [ ] Button press scale, skeleton shimmer, progress ring and count-up numbers are static or instant.
- [ ] Sheets and dialogs open with a short fade.

## 13. Dark mode on every screen
- [ ] Landing (all sections, footer), splash, branch picker, search, doctor profile sheet.
- [ ] Sign in, register, forgot password, change password, privacy, image credits.
- [ ] Patient: home, appointments, booking steps, appointment detail, queue, profile.
- [ ] Doctor: today, appointments, appointment detail, queue, schedule, profile.
- [ ] Dialogs, sheets, toasts, badges, chips, tab bar pill: text readable, no light-only backgrounds.

## 14. Layout and accessibility (all screens) *
- [ ] No clipped or overlapping text at 360 dp and font 130 %; long hospital/doctor names truncate with "..." only in chips and rows.
- [ ] Every button and row is at least 48 dp tall and has a screen-reader label.
- [ ] Focus order is logical with TalkBack / VoiceOver; headers are announced as headings.
