---
description: Doctor mobile app — build steps D1 to D6 (all, one step, or a range)
argument-hint: [D1..D6 | D2-D4 | all]
---

Build the doctor mobile app from `docs/mobile/DOCTOR_APP.md`. Argument: $ARGUMENTS (default `all`; a single step like `D3` or a range like `D2-D4`).

Before starting:
- Branch must be `feature/mobile-doctor-app`, created from a branch that already contains the foundation (`mobile/` exists). If not, stop and say so.
- Read `docs/mobile/ARCHITECTURE.md`, `docs/mobile/MOBILE_RULES.md` and the requested step sections only.
- Check git log for `feat(mobile-doctor): D<n>` commits and skip finished steps.

Only edit what the doctor app owns: `app/(doctor)/**`, `src/features/doctor/**`, `src/api/doctor.ts` and its mock. Shared files may only get additions needed by the step, and the commit message must say so.

Per step: delegate to one subagent, which implements with tests, runs the gate inside `mobile/` (`npx tsc --noEmit`, `npx expo lint`, `npm test`), commits `feat(mobile-doctor): D<n> <title>` and returns at most 6 lines. Never push. Never read or print `.env*`. No `any` / `@ts-ignore`. The doctor sees only their own appointments, queue and schedule; use the `allowedActions` returned by the API instead of re-implementing transition rules. 3 identical gate failures: stop and report the exact error.

After the last requested step, list the screens that need a visual check on a phone, and the backend endpoints (BACKEND_REQUIREMENTS §4) the screens depend on.
