---
description: Mobile step M0 — scaffold the Expo app, theme, UI kit, API client, session and mock adapter (run once)
---

Build the mobile foundation exactly as specified in `docs/mobile/FOUNDATION.md` (steps M0.1 to M0.8).

Before starting:
- Confirm the current branch is `feat/mobile-foundation`. If not, stop and tell the user to create it.
- Read `docs/mobile/ARCHITECTURE.md`, `docs/mobile/MOBILE_RULES.md`, `docs/mobile/FOUNDATION.md`.
- Check git log for commits starting `feat(mobile): M0.`; skip steps already committed.

For each unfinished step, delegate to one subagent with the step text and the rules. The subagent must run the gate inside `mobile/` (`npx tsc --noEmit`, `npx expo lint`, `npm test`), fix failures, commit `feat(mobile): M0.n <title>` and return at most 6 lines: files changed, gate result, anything left.

Rules: never push, never edit `frontend/` or `backend/`, never read or print `.env*`, no `any` / `@ts-ignore`, install packages only with `npx expo install` and only those listed in the spec. If a package cannot be installed, stop and report it. If the gate fails 3 times with the same error, stop and report the exact error.

At the end run `npx expo-doctor` once, then print the "Done when" checklist from FOUNDATION.md with a tick or cross each. Remind the user that you cannot see the app on a phone: they must scan the QR code with Expo Go and look at the sign-in and tab screens.
