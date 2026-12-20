# Feature guide: S02, S03, F01 to F17

The checks that decide "finished" are in `feature_list.json`. This file says what each feature is and where it goes. Data shapes are in `API_CONTRACT.md`.

## Rules for every screen
- Build with the existing kit: `Screen`, `TabScreen`, `Card`, `ListRow`, `KeyValueRow`, `SectionHeader`, `Badge`, `Button`, `ConfirmSheet`, `SkeletonCard`, `EmptyState`, `ErrorState`, `OfflineBanner`, `OfflineWriteNote`, `useToast`. Same look as the approved screens, light and dark.
- New shared components go in `mobile/src/components/v3/`. Existing components are frozen.
- Screens use hooks in `src/features/<area>/hooks.ts`, which use `src/api/`. No `fetch` in screens.
- Every data screen has: skeleton, empty, error with Retry, pull to refresh, offline (last saved data, writes disabled).
- All text through `t()`. Plain words, short sentences.
- Each new route is added to `features/assistant/knowledge/routes.ts`; an existing test checks this.
- Do not guess medical or money information. Show what the server sent, or say it is not available.

## Map of the app after sign-in
Tabs: **Home, Appointments, Health (new), Queue, Profile**. All new routes sit in `src/app/(patient)/`.

| Area | Routes |
|---|---|
| Hospital | `/hospital`, `/doctors/[id]` |
| Visit | `/pass/[id]`, `/feedback/[id]` |
| Health tab | `/health`, `/visits`, `/visits/[id]`, `/prescriptions`, `/prescriptions/[id]`, `/labs`, `/labs/[id]`, `/reminders`, `/reminders/edit`, `/tracker`, `/tracker/[type]` |
| Pharmacy and money | `/pharmacy`, `/pharmacy/new`, `/pharmacy/[id]`, `/bills`, `/bills/[id]` |
| Account | `/notifications`, `/family`, `/family/add`, `/privacy-centre`, `/consent`, `/language`, `/help` |

Home keeps its present hero, queue card, next appointment, four quick actions and find-doctor row. Below them add one new section, "Your hospital", with tiles: Hospital, Pharmacy, Records, Lab reports, Bills, Reminders. Show the bell in the tab header through a new wrapper, not by editing frozen files.

## Flow the owner asked for
Landing page, choose hospital and branch, sign in, then everything belongs to that branch. The choice stays **before** sign-in as it is today, because accounts belong to one branch and the owner does not want the pages before sign-in changed. After sign-in the patient can open the hospital page or switch hospital at any time.

---
## (S02) Security base
Files: `src/lib/secureCache.ts`, `src/lib/queryClient.ts`, `src/features/lock/`, `src/lib/screenPrivacy.ts`. Details in `SECURITY.md`. Why now: today the whole query cache, including the profile, is stored unencrypted in AsyncStorage (`ayucare.queryCache.v1`). Medical records must not arrive on top of that.

App lock: off by default, offered once after the first sign-in, set in Profile. Uses `expo-local-authentication` with the device PIN as fallback. Face ID does not work in Expo Go on iPhone; test it in a development build.

## (S03) Shared base
- zod types in `src/types/` for everything in `API_CONTRACT.md` sections 3 to 8; fixtures in `mobile/__tests__/fixtures/`; a test writes and compares `docs/mobile/v3/schemas/*.json`.
- `Api` gets new groups: `hospital`, `records`, `pharmacy`, `bills`, `notifications`, `family`, `privacy`, `tracker`. Real and mock adapters for each.
- Mock: split new data into `src/api/mock/v3/`. Numbers are synthetic. Phone numbers use `070 000 XXXX`. Mock events follow the demo queue: a completed demo visit makes a bill; an order moves to Ready after a while.
- `useFeature(name)` reads `BranchInfo.features`.
- `src/lib/money.ts` (`formatLkr(cents)`), `src/lib/printDocument.ts` (one HTML template, escaped text, A4, print and share with `expo-print` and `expo-sharing`).
- Health tab: allergies strip, then rows for visits, prescriptions, labs, reminders, tracker, each with its latest item.
- Until F14 exists, mock mode treats consent as given.

## (F01) Hospital page
Header with branch name and city. Then: today's opening hours, quick buttons (call, directions, book), services, departments, doctors (first six, link to all), links to pharmacy, labs and bills, contact. Directions use `Linking` with coordinates or address; no map library. A sample branch keeps its "Sample" badge.

## (F02) Doctor page and waiting time
Opened from the hospital page, bookings and past visits. The sheet on the search page stays as it is. Shows profile, "Today" card and the next seven days with free counts. The estimate is always labelled as an estimate. Text when running: "Now serving 12. 5 people waiting. About 40 min." Not-started text: "Starts at 4:00 PM."

## (F03) Booking extras
"Book again" on past visits and doctor page. After booking: "Add to calendar" and "Remind me". Local notifications through one service, `src/lib/localNotifications.ts`, which is also used by F08. It keeps its own list of ids per branch and profile so that nothing is left behind.

## (F04) Visit pass
On the visit day the appointment screen and Home show "Show visit pass". The pass has the QR, the short code, doctor, time and a countdown. Draw the QR with `react-native-qrcode-svg` (uses the installed `react-native-svg`). Raise brightness only if it needs no new permission. Offline: show the last pass until it expires, then say "Connect to the internet or show your patient number at the desk."

## (F05) Records
List by year. Detail in this order: diagnosis, complaints, findings, vital signs, prescriptions, labs, bill. "Something is wrong" opens a correction request. The landing card "Health records access" loses its "Coming soon" badge in this step; nothing else there changes. Update `boundaries.ts` for records.

## (F06) Prescriptions
Card per prescription with doctor, date, number of medicines and pharmacy status. Text of each item exactly as issued. Actions: Send to pharmacy, Set reminders, Print or share.

## (F07) Pharmacy
Choose an issued prescription, see the items, add a note, send. Order screen with a status timeline, items, prices once confirmed, bill link when ready. Pick up at the hospital pharmacy. Delivery stays hidden unless the branch flag is on, and v3 does not build it.

## (F08) Medicine reminders
Suggested times only for clear frequencies: once, twice, three times, four times a day and the abbreviations OD, BD, TDS, QDS, "mane" (morning), "nocte" (night). "As needed", PRN, SOS, weekly and everything else: no suggestion. The patient sees the doctor's original words beside the times. Android and iPhone limit how many notifications can wait, so plan seven days ahead and top up when the app opens; tell the patient to open the app at least weekly. Reminder data stays on the phone, encrypted.

## (F09) Lab reports
List with status. Detail table with flag as text plus icon, not colour alone. Trend chart with `react-native-svg`. Line at the end: "Please discuss these results with your doctor."

## (F10) Bills
Tabs: To pay, Paid, All. Detail looks like a paper bill. Buttons: Print, Share PDF. "Pay at the hospital counter" with the balance. Titles: "Bill (unpaid)", "Receipt", "Void bill". Footer: "Generated by the AyuCare app from hospital records."

## (F11) Notifications
In-app list works everywhere. Push needs a development build, because Expo Go on Android has no remote push. Install `expo-notifications` already in F03 for local reminders. Foreground notifications show as a toast. Tap goes through a fixed list of screens.

## (F12) Family
"People I care for". Add with patient number, date of birth and relationship; staff approve. Profile switcher as a chip on Home and health screens: "Viewing: Nimal (son)". A coloured strip stays visible while viewing someone else. Same clean-up as a branch switch: cancel, remove, then load.

## (F13) Tracker
Add in two taps, list and chart per type. Optional note. No targets, no advice. One line: "For your own record. Show it to your doctor." Blood sugar keeps the unit the patient chose; never convert silently.

## (F14) Privacy and security centre
Consent, devices, who viewed my record, request a copy, request account closing, app lock, screen privacy, medicine names in notifications. Sensitive actions ask for the password again.

## (F15) Ayu assistant
Keep the local brain: free, offline, no data leaves the phone. Add knowledge and live answers for the new areas. The safety list blocks words such as "dose" and "mg"; a question like "when is my next medicine reminder" must reach the reminder answer **without** loosening the safety list: match a small set of exact reminder questions after the emergency check and before the medical check, and test near-misses such as "how many tablets should I take". The remote AI brain stays off (`EXPO_PUBLIC_ASSISTANT_REMOTE` not set). It needs the hospital's approval, a server-side key and a decision on which data may be sent.

## (F16) Sinhala and Tamil
`si.ts` and `ta.ts` with the same keys as `en.ts`, plus `reviewed.json` with the keys a native reader has checked. `t()` keeps its signature. Unreviewed keys show English in release builds. Fonts: Noto Sans Sinhala and Noto Sans Tamil from `@expo-google-fonts`. English look stays exactly as it is.

## (F17) Help, emergency, feedback
Help: hospital contacts, common questions, "Ask Ayu". Emergency: "Call 1990 (Suwa Seriya)" opens the dialler. Feedback: 1 to 5 and an optional comment after a completed visit.

---
## Not in v3 (do not build)
Online card payment, medicine delivery, video consultation, AI symptom checker, AI reading of lab results, chat with doctors, step or watch data. Each needs a contract, licence, staff process or medical approval that the project does not have yet. Write new ideas in `DECISIONS.md` under "Later".
