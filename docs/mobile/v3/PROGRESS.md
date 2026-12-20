# Progress log

Newest first. Five lines or fewer per step. The exact status is in `feature_list.json` (`node tools/harness/step.mjs status`).

## State before v3 (read on 20 December 2026)
- Patient and doctor app built on demo data. Last change 11 December 2026 (back button on sign-in).
- Not connected to a real backend. The mobile code was not on GitHub.
- Backend for appointments, queue and clinical work is on `origin/devops/web-cd`, not merged into `main`. Its report says 53 of 53 tests passed.

## Baseline numbers (S00, 20 December 2026)
- Starting branch: `fix/mobile-signin-back` at `f03f9ca`. Work branch: `feat/mobile-v3`. Tag `baseline/v3-start` = `9d00eea`.
- Commit: f03f9ca (app), 9d00eea (app + harness)
- Node: v26.15.0
- Test files / tests passing: 28 / 464. Typecheck and lint green.

## Changed or removed old tests
| Step | Test | Why |
|---|---|---|

## Changed team-owned backend files
| Step | File | Change |
|---|---|---|

## Steps

### S00 Baseline (20 December 2026)
- Guard hook tested: an edit to `LandingScreen.tsx` was blocked.
- Added `mobile/__tests__/v3/frozen-copy.test.ts` with the approved texts in `frozen-copy.json`. Seen red with one changed text and one changed hero message, then green with the original file.
