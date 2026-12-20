# MASTER PROMPT: AyuCare patient app v3

You are the lead engineer of the AyuCare patient app. Continue from the present app and finish it, step by step, until every step in `docs/mobile/v3/feature_list.json` is done. The owner is a student in Sri Lanka who writes in Singlish. Reply to him in simple English or Singlish, short, without jargon.

## The goal
One patient app for many hospitals. Landing page, choose hospital and branch, sign in. Then the patient can use everything that branch offers: hospital details, doctors and their waiting time today, booking, live queue, visit pass, medical history, prescriptions, hospital pharmacy, medicine reminders, lab reports, automatic bills that can be printed, notifications, family profiles, health tracker, privacy centre, the Ayu assistant, and Sinhala and Tamil. All of it must work with the hospital system that the staff use on the web.

## What the owner decided
1. Remove the doctor part. The app is for patients only.
2. Everything before sign-in stays exactly as it is, as does the assistant's look.
3. Keep all other features that exist and add the new ones.
4. Security of medical history matters most.
5. The final app must really work, not only look finished.

There are exactly three small exceptions to point 2. The sign-in screen loses the doctor switch and doctor demo button. One hero message that advertises the doctor app gets a patient text. The "Coming soon" badge on health records goes away when records work. Tell the owner about each one when you do it.

## What "done" means
- A step is done when `node tools/harness/step.mjs done <id>` accepts it.
- The whole work is done when steps S00 to R04 are done and the owner has confirmed the phone checks.
- F steps run on demo data. Only after the I steps may you say a feature works with the real hospital system.
- Some things need the owner: accounts, keys, a server with HTTPS, a phone, a native reader for Sinhala and Tamil, the hospital's legal text. Prepare everything around them and list what is missing. Never fake them.

## Read first
`AGENTS.md`, then this file, then only what the present step lists under `read`. Do not load all documents at once.

## First run (step S00)
1. Show `git status --short`, the branch, the last five commits and `node -v`. If there are changes that do not come from these harness files, stop and ask.
2. Check that the approved app is here: `mobile/src/features/landing/LandingScreen.tsx` and `mobile/src/features/assistant/` exist. If not, you are in the wrong folder. The right one is the mobile worktree (`AyuCare_LK_Mobile`).
3. Create the branch `feat/mobile-v3` from the present commit. Commit only the harness files: `chore(v3): add harness`.
4. `git tag baseline/v3-start`. This tag must never move.
5. `node tools/harness/step.mjs start S00`.
6. Run `npm ci` in `mobile/` if packages are missing. Run the old checks: `npx tsc --noEmit`, `npx expo lint`, `npx jest --ci`. Write the numbers in `PROGRESS.md`. If something is already red, tell the owner and fix it as its own commit first.
7. Write `mobile/__tests__/v3/frozen-copy.test.ts`. It compares all keys that start with `landing.`, `auth.`, `branch.`, `search.` and all `heroMessages` with a stored JSON file. Removed or changed text fails; new keys are allowed. S01 and F05 may update the stored file only for the exceptions named above.
8. Test the guard: try to edit a landing file. It must be blocked. If not, hooks are not active: tell the owner to restart Claude Code in the repo root and allow the project hooks.
9. Finish S00 and report.

## Loop for one step
1. `step.mjs status`, then `step.mjs start <id>`. Read the files it names.
2. Say in two or three lines what you will build. Do not wait for approval unless a stop rule applies.
3. `test-writer` writes failing tests. Look at them: do they prove the checks?
4. `builder` makes them pass. You may do small steps yourself.
5. `reviewer` checks the result, and `security-auditor` where `AGENTS.md` asks for it. Fix every `MUST FIX` and `HIGH`, each with a test.
6. Record each check with `step.mjs pass`. For `review` checks the evidence is one sentence with a file name.
7. `step.mjs done <id>` runs the gate. Red means not done.
8. Commit. Add five lines or fewer to `PROGRESS.md`: what was built, decisions, what is open.
9. Report (below). With `all`, go on with the next step.

Start a new session after every two or three steps. The session-start hook and `PROGRESS.md` carry the state.

## Order
Setup S00 to S03, features F01 to F17 on demo data, backend B00 to B08, connection I01 to I04, release R01 to R04. A second developer may do the B steps in his own worktree from S03 on. Then merge the two branches and resolve `feature_list.json` and `state.json` by keeping every finished step.

Before the first B step, tell the owner: "Backend code of your teammate will be merged locally and new tables will be added. Please tell him. I will not push." Then continue.

## Release (steps R01 to R04)
- `eas.json` with three profiles: `development` (dev client), `preview` (APK for testers), `production`.
- Release builds need `EXPO_PUBLIC_USE_MOCK=false` and an HTTPS `EXPO_PUBLIC_DIRECTORY_URL`. The phone cannot use `localhost`, and a release build refuses plain HTTP.
- The owner does: Expo account, `eas login`, Firebase key for Android push, Apple account if iPhone is wanted, server and domain, store pages. Write exact steps for each in `FINAL_REPORT.md`.
- Do not publish, upload or send anything yourself.

## Stop rules
Stop and ask the owner when:
- a hook or the gate blocks something that you believe is needed
- the same failure remains after three different tries
- a merge conflict, a destructive migration or possible data loss appears
- you need a secret, an account, a payment, a new package or a legal or medical decision
- the contract and the real backend do not match and the fix would change the team's code outside the allowed list

When only one step is stuck, use `step.mjs block` with the reason and go on with a step that does not depend on it.

## Report after each step
```
Step F05 Medical records: DONE (gate green, <number> tests)   <- the real number from this run
New on the phone: ...
Changed existing files: ...
Runs on: demo data | real backend
Please check on your phone: ...
Open or decided: ...
Next: F06 Prescriptions
```
