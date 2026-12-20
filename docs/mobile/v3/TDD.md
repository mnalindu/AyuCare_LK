# TDD: how every step is built

Test first. A check in `feature_list.json` counts as passed only when a test proves it and the gate is green.

## The loop for one check
1. **Read** the check. Say in one sentence what the patient would see or what the server must refuse.
2. **RED.** Write one test. Run only that file. It must fail **for the expected reason**. A wrong import or a typo is not RED.
3. **GREEN.** Write the least code that makes it pass.
4. **REFACTOR.** Clean names and duplicates. Tests stay green.
5. Run the area's tests, then record it: `node tools/harness/step.mjs pass F05.2 "mobile/__tests__/records/visits.test.tsx::hides clinical text until signed"`. The tool checks that the file and the test name exist.
6. Next check. One at a time.

Commit after each green check or small group of checks: `feat(F05): hide unsigned visits`. Never commit a red state.

## Commands
| What | Run in | Command |
|---|---|---|
| One test file | `mobile/` | `npx jest __tests__/records/visits.test.tsx` |
| Watch | `mobile/` | `npx jest --watch records` |
| One backend file | `backend/` | `npm test -- test/mobile/booking.e2e.spec.ts` |
| Gate | repo root | `node tools/harness/gate.mjs mobile` (or `backend`, `all`) |

Use the helpers that exist: `setupMock()` and `signInAs()` in `mobile/__tests__/helpers.ts`, `renderWithProviders()` in `render.tsx`. The fixed "now" is Thursday 10 December 2026, 07:00 in Colombo. Screen tests mock `expo-router` as in `restyle.test.tsx`. New native packages need a mock in a **new** setup file `mobile/jest.setup.v3.ts`, added to `setupFiles`.

## Which test for what
| Level | For | Tool |
|---|---|---|
| Unit | money, dates, frequency reading, status mapping, profile rules | Jest |
| Contract | zod types, fixtures, JSON Schemas, real replies | zod, ajv |
| Screen | what the patient sees and can press, all states | Testing Library |
| Server e2e | rules, rights, parallel requests, database | supertest with the isolated test database |
| Path | visit to bill to payment | backend e2e |
| Phone | camera, push, print, fingerprint | the owner, with PHONE_TEST.md |

## Every new screen needs these tests
loading, data, empty, error then Retry, offline, large font (1.3) and dark theme render, labels for buttons, and the wrong or missing profile case for health data.

## Every new server route needs these tests
no token 401, staff token 401, other patient's id 404, wrong body 400, the normal case validated against the JSON Schema, and for writes: repeated request and wrong status.

## Good tests here
- Find things as a patient does: text, role, label. `testID` only when there is no text.
- Check the result, not how the code works inside.
- Fixed clock. No real network. No waiting with fixed sleeps.
- Parallel cases really run in parallel: `Promise.all` with two requests, then count rows.
- Names say the rule: `does not show a price before the pharmacy confirms it`.

## Never
- Change, skip or delete a test to get green. `check-code.mjs` finds `.only`, `.skip`, `.todo` and empty assertions.
- Snapshots of whole screens. The frozen-copy test is the only snapshot-like test.
- Mock the thing being tested. Screen tests may use the mock API; contract tests use the real adapter with `fetch` doubled.
- `any`, `@ts-ignore`, lint disabling, longer timeouts to hide a race.
- Say "tests pass" without having run them in this session.

## When a test will not go green
Try to understand first: read the error, make the case smaller, check your assumption. After **three** different tries on the same failure: stop, undo the half-finished change, run `step.mjs block <id> "<exact error and what was tried>"`, write it in PROGRESS.md and tell the owner.

## Bugs
First a test that shows the bug, then the fix. Keep the test.
