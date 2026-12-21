# Mobile CI (step C01)

File: `.github/workflows/mobile-ci.yml`. GitHub Actions runs it on its own servers. A public repository runs it free; a private one uses its monthly free minutes, and the emulator job takes the most.

## When it runs
- On every **pull request**. A small first job (`changes`) looks at the changed files. If nothing in `mobile/` (or the workflow file) changed, the other jobs are **skipped**. GitHub counts a skipped job as passed, so a backend-only pull request into `dev` is not stuck waiting.
- On a **push** to `dev` or `main` that changes `mobile/`. Pushes to other branches are checked through their pull request, so nothing runs twice.
- If you push again to the same branch, the older run is stopped, so only the newest code is checked.

## The jobs, in simple words

### 1. Format, lint, typecheck and tests (`checks`)
1. **Checkout**: takes a copy of the code.
2. **Node 24**: installs Node. The downloaded npm packages are kept in a cache, so the next run is faster.
3. **`npm ci`**: installs the exact package versions written in `package-lock.json`. It fails if `package.json` and the lock file do not match, so everyone tests the same packages.
4. **Format check** (`npm run format:check`): Prettier checks that the code is laid out the same way everywhere. Old files from before v3 that were formatted by hand are listed in `mobile/.prettierignore`, so no approved (frozen) file is changed. Every new file must pass.
5. **Lint** (`npm run lint`): ESLint finds mistakes such as unused code or wrong React hook use.
6. **Typecheck** (`npm run typecheck`): TypeScript checks that the types fit together, without running the app.
7. **Tests** (`npm test`): all Jest tests. They use sample data, not a real hospital.

If any one of these fails, the job is red and the next jobs do not run. Nothing is allowed to fail quietly.

### 2. Demo Android APK (`android-apk`)
Runs only when job 1 is green.
1. Installs Node, Java 17 and Gradle (with a cache).
2. `npx expo prebuild --platform android` makes the Android project from `app.json`.
3. `./gradlew assembleRelease` builds the APK.
4. The APK is uploaded as a **build artifact** named `ayucare-demo-apk` and is kept for 14 days.

This is a **demo build**: `EXPO_PUBLIC_USE_MOCK=true` and `EXPO_PUBLIC_DEMO_BUILD=true`, both set on purpose; the demo flag does nothing without the first one. It shows sample data and connects to no hospital server. Profile shows "Sample data mode". A release build with sample data but without `EXPO_PUBLIC_DEMO_BUILD=true` stops at start on purpose (`assertSafeConfig`), so a store build can never carry sample data by mistake. The APK is signed with the standard debug key, so it is for testers only, not for Google Play. The store build comes in step R03.

### 3. APK starts on an emulator (`android-start`)
Runs when job 2 is green. Starts an Android 14 emulator, installs the APK, opens the app, waits 40 seconds, and then checks that the app is still running and that Android wrote no crash for it.

## How to get the APK
GitHub, then the **Actions** tab, then **Mobile CI**, then a green run, then **Artifacts** at the bottom, then `ayucare-demo-apk`. Unzip it and copy `app-release.apk` to the phone. Android asks to allow installing from this source.

## Branch protection for pull requests into `dev` (the owner sets this)
Only a repository admin can do this, on github.com:
1. Open the repository, then **Settings**, then **Branches** (or **Rules**, then **Rulesets**).
2. **Add branch ruleset** (or **Add rule**). Name: `dev`. Target branch: `dev`.
3. Turn on **Require a pull request before merging**. Optional: **Require approvals: 1**.
4. Turn on **Require status checks to pass**. Add these checks (they appear after the workflow has run once):
   - `Does this change mobile/?`
   - `Format, lint, typecheck and tests`
   - `Demo Android APK`
   - `APK starts on an emulator`
5. Turn on **Require branches to be up to date before merging**.
6. Turn on **Block force pushes** and keep **Restrict deletions** on.
7. Save.

After this, a pull request into `dev` can be merged only when the jobs are green (or skipped because it does not change `mobile/`).

## What was and was not checked
- Checked on this computer: format check, lint, typecheck and tests are green; a test reads the workflow file and checks its parts.
- Not yet checked: the workflow has not run on GitHub (nothing is pushed), and the APK has not been built or opened on a phone (check C01.7).
