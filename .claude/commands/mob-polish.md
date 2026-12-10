---
description: Polish one mobile screen from a description or screenshot — visual fixes only
argument-hint: <screen path or name> <what looks wrong>
---

Polish this mobile screen: $ARGUMENTS

Rules:
- Visual and layout fixes only: spacing, alignment, typography, safe areas, small-screen overflow (360 dp wide, iPhone SE), font scale 1.3, contrast, touch target size, skeleton shape matching the final content.
- Use theme tokens and the UI kit. Do not change behavior, API calls, navigation or tests' intent.
- If a screenshot was attached, describe the problems you see first (max 5 bullets), then fix them.
- Run the gate inside `mobile/` (`npx tsc --noEmit`, `npx expo lint`, `npm test`), commit `fix(mobile): polish <screen>`. Never push.
- Return at most 5 lines.
