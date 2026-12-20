---
description: Check the present state honestly, without changing code
argument-hint: "[mobile | backend | all]"
---
Verify without fixing. Scope: $ARGUMENTS (empty means `mobile`).

1. Run `node tools/harness/gate.mjs <scope>` and give the real result of each part.
2. Pick five passed checks from `docs/mobile/v3/feature_list.json` at random, open the test named as evidence and say if it truly proves the check.
3. Use the `reviewer` agent on the changes since the last finished step.
4. Report: green or red, weak evidence, problems by severity, open phone checks for the owner. Do not change any file.
