---
description: Mobile preflight — check environment, repo state and branch before any mobile step
---

Mobile app preflight. Do not change any files.

1. Run `node -v`, `npm -v`, `git status --short`, `git branch --show-current`, `ls` (repo root).
2. Report whether `mobile/` exists, and whether `docs/mobile/ARCHITECTURE.md` is present. Read `docs/mobile/ARCHITECTURE.md` and `docs/mobile/MOBILE_RULES.md` (not any `.env*` file).
3. If `mobile/` exists, run the gate inside it (`npx tsc --noEmit`, `npx expo lint`, `npm test`) and report pass/fail with the first error only.
4. Say which command to run next:
   - no `mobile/` → create branch `feat/mobile-foundation` and run `/mob-foundation`
   - foundation merged → `/mob-patient all` on `feature/mobile-patient-app` or `/mob-doctor all` on `feature/mobile-doctor-app`
5. Output at most 10 lines.
