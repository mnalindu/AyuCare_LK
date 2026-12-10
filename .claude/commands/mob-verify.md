---
description: Verify the mobile app — gate plus audit against the mobile quality bar
argument-hint: [foundation | patient | doctor | all]
---

Verify the mobile app for scope: $ARGUMENTS (default `all`). Read-only unless a fix is explicitly asked for later.

1. Run the gate inside `mobile/`: `npx tsc --noEmit`, `npx expo lint`, `npm test`. Report each result.
2. Audit the code against `docs/mobile/ARCHITECTURE.md` and `docs/mobile/MOBILE_RULES.md`. Check and report pass/fail with file:line for failures:
   - no `fetch` in screens or components; API only through `src/api`
   - tokens only in SecureStore; no token or personal data in logs; no `console.log`
   - no `any`, `@ts-ignore`, `@ts-expect-error`
   - route groups guarded by role; patient code never requests other patients' data; doctor code uses only `/doctor/*` endpoints
   - every data screen has skeleton, empty, error + Retry, pull-to-refresh
   - touchables have `accessibilityRole` and `accessibilityLabel`, targets ≥ 48 dp
   - no hard-coded colors or font sizes in screens; strings via `src/i18n/en.ts`
   - mock mode shows the Demo banner and throws in a non-dev build
   - no claims of compliance, certification or encryption in UI text; no real-looking personal data
3. Output a table (check, result, note) and the list of failures. End with "Needs visual check on phone:" and the screens to look at.
