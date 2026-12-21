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
| 2026-12-20 | While locked, the app is not rendered at all | Dialogs are drawn above an overlay and could show health data; after unlocking the app opens at its first page |
| 2026-12-20 | Private pages are protected by route name in `src/lib/screenPrivacy.ts` | New health, bill and pass pages are covered without extra work; appointment detail and booking reason/review are included because they show the reason for the visit |
| 2026-12-20 | With app lock on, screenshots are blocked in the whole signed-in app | The app-switcher picture would otherwise show what the lock hides |
| 2026-12-20 | A signed-in user's chat with Ayu is unreadable after sign-out | It is encrypted with the cache key, which is deleted at sign-out (SECURITY 3). The unreadable entry itself stays, because the approved test `assistant/store.test.tsx` expects it |
| 2026-12-20 | `DETECT_SCREEN_CAPTURE` stays in the Android permissions | `expo-screen-capture` registers a listener at start that needs it on Android 14; the two photo permissions are blocked |
| 2026-12-20 | Removed `@tanstack/query-async-storage-persister` | The encrypted persister in `queryClient.ts` replaces it |
| 2026-12-20 | Gaps in API_CONTRACT.md filled: unread count, feedback, consent body, request fields and status, readings | The contract named these paths without their exact shape; the backend plan has the same fields |
| 2026-12-20 | Notification `type` and `target.screen` are plain text in the zod type | A newer server must not break the list in an older app; the app still opens only its fixed list |
| 2026-12-20 | Pages of features that can be off are wrapped in `FeatureGate`; a test checks every file | The tile alone is not enough: a notification or link could open the page |
| 2026-12-20 | Demo: Wattala has no lab reports, Narahenpita has no pharmacy | So that hiding a feature can be seen on the phone |
| 2026-12-20 | New pages say "Not ready yet" until their own step | Tiles and rows need a real page now, and an invented one would mislead |
| 2026-12-20 | On Android a shared PDF is deleted after one minute, on iPhone at once; both again when the signed-in part opens or closes | Android reports "shared" before the other app has read the file |
| 2026-12-20 | Old PDFs are cleaned when the signed-in part opens or closes, not at the very start of the app | `src/app/_layout.tsx` is frozen; if Android stops the app within that minute the PDF stays in the private app cache until the next sign-in |
| 2026-12-20 | Before sign-in Ayu uses only saved hospital details to know what is switched off | The answer must come as fast as before |
| 2026-12-20 | For F10: `GET /me/bills?status=` takes one status, the "To pay" tab needs two | Settle it in F10, before B05 builds it |
| 2026-12-21 | A phone text is a Call button only when it is clearly one number; otherwise it is only shown | Calling a wrong number, above all an emergency number, is worse than no button |
| 2026-12-21 | Directions: `geo:` link on Android, Apple Maps link on iPhone | Opens the phone's own maps app, no library; only the place of the hospital is in the link |
| 2026-12-21 | For B02: opening hours have no value for "open 24 hours" | Agree on one in the contract before the backend builds it |
| 2026-12-21 | Favourite doctors: ids only, in SecureStore, one list per branch tagged with the account, deleted on sign-out | Which doctor a patient sees can say something about their health |
| 2026-12-21 | The "Today" card shows numbers only when their date is today | A saved copy from yesterday must never look like the live queue |
| 2026-12-21 | Demo doctors show a fee: the same sample fee the demo bills use | So the fee row can be seen; real fees come only from the server |
| 2026-12-21 | Link to the doctor page from past visits comes with F05 | The visit pages are built there |
| 2026-12-21 | Visit reminders only for status CONFIRMED (a new booking is REQUESTED), 24 h and 2 h before; times that passed are skipped | Check F03.3 says "confirmed"; the server decides the status |
| 2026-12-21 | The app never asks for notification permission by itself; "Remind me" asks. With permission, reminders follow every appointment the app receives, and a visit missing from the upcoming list loses them | Ask only when the patient wants it; nothing left for a visit the hospital cancelled |
| 2026-12-21 | Notification text says only the time, never doctor, reason or name; each one carries its branch and a hash of its group so a lost id can still be removed | SECURITY.md rule 4 |
| 2026-12-21 | Add to calendar opens the phone's own new-event screen (expo-calendar legacy API): title "Hospital visit" and start time; end = start because the app does not know the length | Nothing invented; permission only on iPhones before iOS 17, and only on tap |
| 2026-12-21 | Android READ_CALENDAR and WRITE_CALENDAR are blocked; expo-notifications has remote push off until F11 | The new-event screen needs no permission on Android; push comes in F11 |
| 2026-12-21 | Exact alarm permission is not asked; Android may show a reminder a little late | A reminder minutes late is fine; one less permission |
| 2026-12-21 | Prettier added (owner approved). Files from before v3 that differ are listed in `mobile/.prettierignore`; v3 files were formatted | No approved file is reformatted; every new file is checked |
| 2026-12-21 | CI APK is a labelled demo build: `EXPO_PUBLIC_DEMO_BUILD=true` lets a release build use sample data (owner approved) | There is no HTTPS directory URL yet; store builds never set the flag |
| 2026-12-21 | For R03: the store build profile must set `EXPO_PUBLIC_USE_MOCK=false` and must fail if `EXPO_PUBLIC_DEMO_BUILD` is set | The demo flag must never reach Google Play |
| 2026-12-21 | CI checks that the APK starts on an Android 14 emulator (still running after 40 s, no crash in the log) | Check C01.4 asks for an APK that does not crash on start |

## Later (not in v3)
- Online payment, medicine delivery, video consultation, AI service for the assistant
