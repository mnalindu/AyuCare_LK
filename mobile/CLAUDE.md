# AyuCare Mobile: rules for code in `mobile/`

Expo (React Native) + TypeScript strict app for **patients only**. First read `../AGENTS.md`. Feature details: `../docs/mobile/v3/`. Older background: `../docs/mobile/ARCHITECTURE.md` (its doctor parts are out of date).

## Commands (inside `mobile/`)
- `npx tsc --noEmit`, `npx expo lint`, `npx jest <file>`, `npx expo start`
- Gate from the repo root: `node tools/harness/gate.mjs mobile`
- Install with `npx expo install <pkg>` only, and only packages listed in `AGENTS.md`. Run `npx expo-doctor` after adding one.

## Rules
1. Screens never call `fetch`. Screen, hook in `src/features/**/hooks.ts`, function in `src/api/**`. Mock or real is chosen only in `src/api/index.ts`.
2. Tokens and keys only in `expo-secure-store`. Health data on the phone only in the encrypted cache (`src/lib/secureCache.ts`, from step S02). No `console.log`.
3. Route group `src/app/(patient)` is guarded by `RequireRole role="PATIENT"`. The server enforces rights as well.
4. Dates `YYYY-MM-DD`, times `HH:mm` shown as `09:30 AM`, Asia/Colombo, with the helpers in `src/lib/datetime.ts`. Money with `formatLkr(cents)`.
5. Theme tokens through `useTheme()` and `createThemedStyles`. No fixed colours, sizes or durations in screens. Text through `t()` in `src/i18n/`.
6. Every data screen: skeleton, empty, error with Retry, pull to refresh, offline banner. Deleting and cancelling ask first.
7. Accessibility: role and label on everything that can be pressed, 48 dp, large font, AA contrast in both themes, reduced motion respected.
8. Mock mode is for development only. `assertSafeConfig` stays. No banner; only "Sample data mode" in Profile.
9. No `any`, `@ts-ignore`, `@ts-expect-error`.
10. The base URL comes from the selected branch. Sessions, cache and query keys are separate for each branch. Never write a backend URL in code.
11. Sample hospitals have no logos and no invented contact details.
12. A new route must also be added to `src/features/assistant/knowledge/routes.ts`.
13. The app uses the React Compiler (`reactCompiler: true`). Do not change refs during render.

## Change freeze
Approved files are listed in `../docs/mobile/v3/frozen.json`. A hook blocks edits and the gate checks them again. New features go in new files: components in `src/components/v3/`, screens in `src/app/(patient)/`, logic in `src/features/<area>/`.
