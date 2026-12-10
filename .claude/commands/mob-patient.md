---
description: Patient mobile app — build steps P1 to P7 (all, one step, or a range)
argument-hint: [P1..P7 | P3-P5 | all]
---

Build the patient mobile app from `docs/mobile/PATIENT_APP.md`. Argument: $ARGUMENTS (default `all`; a single step like `P4` or a range like `P3-P5`).

Before starting:
- Branch must be `feature/mobile-patient-app`, created from a branch that already contains the foundation (`mobile/` exists with the UI kit and mock adapter). If not, stop and say so.
- Read `docs/mobile/ARCHITECTURE.md`, `docs/mobile/MOBILE_RULES.md` and the requested step sections only.
- Check git log for `feat(mobile-patient): P<n>` commits and skip finished steps.

Only edit what the patient app owns: `app/(patient)/**`, `app/(auth)/register*`, `src/features/patient/**`, `src/api/patient.ts` and its mock. Shared files (components, client, session, theme, types) may only get additions needed by the step, and the commit message must say so.

Per step: delegate to one subagent, which implements with tests, runs the gate inside `mobile/` (`npx tsc --noEmit`, `npx expo lint`, `npm test`), commits `feat(mobile-patient): P<n> <title>` and returns at most 6 lines. Never push. Never read or print `.env*`. No `any` / `@ts-ignore`. A patient must only ever see their own data. 3 identical gate failures: stop and report the exact error.

After the last requested step, list the screens that need a visual check on a phone, and the backend endpoints (BACKEND_REQUIREMENTS §3) the screens depend on.
