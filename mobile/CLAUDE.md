# AyuCare LK Mobile — rules for Claude Code (copied to `mobile/CLAUDE.md` by step M0)

Expo (React Native) + TypeScript strict app for **patients and doctors**. Full spec: `../docs/mobile/ARCHITECTURE.md` (read it before any mobile work). Step specs: `../docs/mobile/*.md`.

## Commands (run inside `mobile/`)
- `npx tsc --noEmit` · `npx expo lint` · `npm test` · `npx expo start` (dev server, QR code)
- **Gate = typecheck + lint + test, all green.** Also run `npx expo-doctor` once per foundation/polish step and report warnings.
- Install packages only with `npx expo install <pkg>` (compatible versions). Only packages listed in ARCHITECTURE §1 (including the UI v2 additions) unless the step says otherwise. State the reason for any addition in the commit message.

## Rules
1. Screens never call `fetch`. They use TanStack Query hooks in `src/features/**/hooks.ts` that call functions in `src/api/**`. Switch mock/real inside `src/api/index.ts` only.
2. Tokens only in `expo-secure-store`. Never log tokens or personal data. No `console.log` left in code.
3. Role scoping is server-side; the UI additionally guards routes with the session role (`src/app/(patient)` PATIENT only, `src/app/(doctor)` DOCTOR only).
4. Enums, dates (`YYYY-MM-DD`), times (`HH:mm`, shown 12-hour `09:30 AM`), timezone Asia/Colombo: same as `docs/sprint02/ARCHITECTURE.md` §3 and §5.
5. Use theme tokens (via `useTheme()`, light **and** dark; Appearance System / Light / Dark) and UI kit components. No hard-coded colors, spacing, radii, font sizes or durations inside screens. Strings through `src/i18n/en.ts`.
6. Every data screen: skeleton, empty, error + Retry, pull-to-refresh, offline banner. Destructive actions confirm.
7. Accessibility: `accessibilityRole`/`accessibilityLabel` on touchables, 48 dp targets, font scaling safe, contrast AA in both themes, reduced motion respected (Reanimated animations on the UI thread).
8. Mock mode is dev only: `assertSafeConfig` throws at startup when `!__DEV__ && USE_MOCK` (keep it). No top "Demo data" banner; mock mode shows only a small "Sample data mode" line in Profile → About this app. No real-looking personal data.
9. TypeScript strict. No `any`, `@ts-ignore`, `@ts-expect-error` to pass the gate.
10. Do not edit `frontend/` or `backend/`.
11. Multi-hospital: the API base URL comes from the selected branch (`src/session/branch.ts`); sessions are namespaced per branch and every query key includes `branchId`. Never hard-code a backend URL. Sample hospital names have no logos, no invented contact details. See ARCHITECTURE §10.

## Working style
- Do exactly the requested step. Delegate each numbered step to a subagent; it returns ≤ 6 lines (files, gate result, leftovers).
- Tests with the code in `mobile/__tests__/`. Commit after each green step, never push, never commit `.env*`, `node_modules`, `.expo`.
- Gate fails 3 times on the same error → stop and report the exact error.
- Do not read or print `.env*` files.

## Change freeze (owner rule — highest priority)
The approved app is frozen. Do not change, restyle, refactor, rename, move or delete any existing
file or behavior unless the owner explicitly names that change in the current request.
New features are added in new files. Touching an existing file requires asking the owner first,
naming the file and the reason. Before every commit, check `git diff --name-status` and revert
anything the request did not ask for.
