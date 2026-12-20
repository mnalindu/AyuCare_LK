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

## Later (not in v3)
- Online payment, medicine delivery, video consultation, AI service for the assistant
