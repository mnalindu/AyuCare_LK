# AyuCare Mobile — Fix: back navigation from Sign-in to the intro (landing) page

> How to use: put this file at `docs/mobile/FIX_SIGNIN_BACK.md`. In Claude Code (repo root, new session):
> `Read docs/mobile/FIX_SIGNIN_BACK.md and do exactly what it says. Obey the CHANGE FREEZE.`

## ⛔ CHANGE FREEZE (highest priority)
The app is approved and frozen. This task fixes **one thing only**: the user cannot go back from the Sign-in screen to the intro/landing page.
- Do not change anything else: no restyling, no layout or text changes, no refactoring, no renaming, no formatting changes, no changes to the landing page, splash, header, branch card, Patient/Doctor switch, form, buttons, demo note, helper assistant, theme, tabs, or any other screen.
- No new packages. Do not modify existing tests.
- Prefer **adding** lines over editing lines. Only edit an existing line if it is the direct cause of this bug, and say which line and why in the report.
- If the fix needs a change outside the files listed in "Allowed files", **stop and ask the owner first**.
- Never `git push`. Never read or print `.env*`.

## Problem
Splash → intro/landing page → user taps the person (login) icon in the top bar → Sign-in screen (shows "Signing in to <branch>", Patient/Doctor, email, password). From the Sign-in screen there is **no way back** to the landing page: no back button, and the Android back button / iOS swipe-back does not return to the landing page.

## Required behavior
1. **Back button** on the Sign-in screen: a small icon button (lucide/`@expo/vector-icons` arrow-left, same icon set the app already uses) with label "Back", at the top-left, above the existing "Signing in to …" card, inside the safe area. 48 dp touch target, `accessibilityRole="button"`, `accessibilityLabel="Back to home"`. Use existing theme tokens and existing components (`IconButton` / `AnimatedPressable` if they exist). It must not overlap or move anything else except pushing the content down by the height of this one row.
2. **Where back goes:**
   - If the Sign-in screen was opened from another screen in the stack (for example the branch picker), go back to that screen (`router.back()`); from there, back continues to the landing page.
   - If there is no previous screen (for example Sign-in was opened with `router.replace` or as an auth redirect), go to the landing page with `router.replace(<landing route>)`. Find the real landing route in the code; do not guess.
   - Use one helper: `if (router.canGoBack()) router.back(); else router.replace(LANDING_ROUTE)`.
3. **Android hardware back** on the Sign-in screen does the same as the back button (use `BackHandler` with `useFocusEffect`, remove the listener on blur). It must never close the app from Sign-in.
4. **iOS swipe-back** works on the Sign-in screen when there is a previous screen (do not disable the gesture). If the screen is not inside a stack that allows it, the visible back button is enough; do not restructure navigation to force it.
5. The same rule applies to the **branch picker** if it is opened from the landing page and has no way back: add the same back button/handler there. Check it; if it already works, leave it untouched.
6. Signed-in users must not be able to go "back" into Sign-in after signing in (keep whatever the app already does; do not change it).
7. Going back keeps the selected branch and theme as they are. Nothing is reset.

## Allowed files
- The Sign-in screen file (find it, e.g. `mobile/src/app/(auth)/sign-in.tsx`).
- The branch picker screen file, only if point 5 is needed.
- One new tiny helper, e.g. `mobile/src/lib/navigation/goBackOrHome.ts`.
- New test file `mobile/__tests__/navigation/signin-back.test.tsx`.

## Steps
1. `git status` must be clean; if not, stop and ask the owner to commit. Create branch `fix/mobile-signin-back`. Tag `baseline/before-signin-back`.
2. Read only: the Sign-in screen, the branch picker, the landing screen route name, the auth/root layouts (read only, to understand how Sign-in is opened). Do not edit layouts.
3. Implement points 1–5.
4. Tests (new file only): back button exists with the accessibility label; pressing it calls `router.back()` when `canGoBack()` is true and `router.replace(LANDING_ROUTE)` when false; Android back handler is registered on focus and returns `true`.
5. Gate inside `mobile/`: `npx tsc --noEmit`, `npx expo lint`, `npm test`. All old tests must pass unchanged.
6. Freeze proof: print `git diff --name-status baseline/before-signin-back`. Only the allowed files may appear. Print the diff of the Sign-in screen and confirm it only adds the back button/handler (plus the import lines). Revert anything else.
7. Commit `fix(mobile): back navigation from sign-in to landing`.
8. Report in ≤ 6 lines: files changed, gate result, freeze proof result, and what the owner should test on the phone: landing → login icon → Sign-in → Back button → landing; same with Android back; landing → Change hospital → branch picker → Sign-in → Back → branch picker → Back → landing.
