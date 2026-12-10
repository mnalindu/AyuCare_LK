# AyuCare Mobile (Patients + Doctors) — A to Z guide

This builds the **phone app** for patients and doctors. The hospital staff web app (`frontend/`) stays as it is. Both use the same backend, so data stays in sync.

> Honest notes first
> - Claude Code writes the code on your PC. You still scan the QR code and look at the screens on your phone and approve them. "Gate green" means type-check, lint and tests pass, not that it looks perfect.
> - The backend does **not** yet have patient accounts, appointments, queue or doctor profiles. So the app is built first on **demo (mock) data**, and it becomes fully synchronized when the backend member builds `BACKEND_REQUIREMENTS.md` and you run `/mob-integrate`.
> - Android is easy to test. iPhone testing with Expo Go works from Windows too. Publishing to the App Store needs a Mac-based/EAS build and an Apple Developer account (paid). Play Store needs a Google Play developer account (one-time fee). Decide that later.

## 1. One-time install (Windows)
1. **Git**: git-scm.com → install with defaults.
2. **Node.js LTS**: nodejs.org → install. Open PowerShell and check `node -v` and `npm -v`.
3. **Claude desktop app**: log in with a **Pro / Max / Team** account (Free has no Code tab).
4. **Expo Go on your phone**: Play Store (Android) or App Store (iPhone) → search "Expo Go" → install.
5. Optional: **Android Studio** only if you want an emulator. Not needed with Expo Go.
6. VS Code is optional. Useful extensions: ESLint, "React Native Tools" optional. Do not enable format-on-save with a different formatter than the repo's.

## 2. Get the files into the repo
1. Unzip `AyuCare_Mobile_ClaudeCode_Harness.zip` into the **repo root** (the folder that contains `frontend/` and `backend/`). Say yes to merge/overwrite for `CLAUDE.md` and `.claude/settings.json` (they only add lines).
2. You should now have: `docs/mobile/*.md`, `.claude/commands/mob-*.md`, updated `CLAUDE.md`.
3. In the repo: `git checkout -b feat/mobile-foundation` then `git add CLAUDE.md .claude docs/mobile` and `git commit -m "docs: add mobile harness"`.

## 3. Open the project in Claude desktop (Code tab)
1. Open Claude desktop → **Code** tab → **Local** → **Open folder** → choose the repo root.
2. Pick a model (a strong model for the foundation step), permission mode **Accept edits** (or Auto if available to you).
3. Open a new session. Type `/` to see `/mob-start`, `/mob-foundation` etc. If they do not appear, type: `Read .claude/commands/mob-start.md and do exactly what it says.` and do the same for each command.

## 4. Backend running locally (needed only for real data, later)
Follow `docs/sprint02/README_A_TO_Z.md` section for backend (Postgres, `.env`, `npx prisma migrate deploy`, seed, `npm run start:dev` on port 3001). You do not need it for the demo-data phase.

## 5. Build order (one person at a time at the start)
1. **Preflight**: `/mob-start`.
2. **Foundation** (one person, once): branch `feat/mobile-foundation` → `/mob-foundation`. Wait. When it ends, run the app (section 6), look at it, then merge to `dev`.
3. **Patient app**: `git checkout dev && git pull && git checkout -b feature/mobile-patient-app` → `/mob-patient all`. Or a step at a time: `/mob-patient P1`, `/mob-patient P3-P5`.
4. **Doctor app** (can run in parallel on another person's machine): branch `feature/mobile-doctor-app` → `/mob-doctor all`.
5. After each step Claude commits. **You** push: `git push -u origin <branch>` and open a Pull Request into `dev`.
6. Start a **new session** after each big step to save tokens.

## 6. See the app on your phone
1. PC and phone on the **same Wi-Fi**.
2. In Claude's terminal pane (Ctrl + `) → `cd mobile` → `npm install` (first time, if Claude has not) → `npx expo start`.
3. A QR code appears. **Android**: open Expo Go → Scan QR code. **iPhone**: open the normal Camera app, scan, tap the Expo Go prompt.
4. If it cannot connect: `npx expo start --tunnel` (slower but works across networks; may ask to install a helper) or check Windows Firewall allows Node on private networks.
5. In the app tap **Continue as demo patient** or **demo doctor**.
6. Shake the phone (or press `r` in the terminal) to reload. After changing `.env`, restart with `npx expo start -c`.

## 7. Check every step
- `/mob-verify patient` (or `doctor`, `foundation`) → read the report → fail? say "fix the failures from the verify report".
- Look at the screens: small phone, big font (phone Settings → Font size), no cut-off text, buttons easy to tap.
- Something looks wrong: `/mob-polish app/(patient)/queue.tsx the number is too small and the wait text is cut off`.

## 8. Connect to the real hospital system (sync)
1. Backend member builds the endpoints in `BACKEND_REQUIREMENTS.md` and the patient/doctor accounts exist (seeded or claimed).
2. Find your PC's IP: PowerShell `ipconfig` → IPv4 (example `192.168.1.23`).
3. Copy `mobile/.env.example` to `mobile/.env` and set:
   `EXPO_PUBLIC_API_URL=http://192.168.1.23:3001/api/v1` and `EXPO_PUBLIC_USE_MOCK=false`.
   (`localhost` does not work from a phone.) Allow port 3001 in the firewall for private networks.
4. Run `/mob-integrate auth`, then `/mob-integrate patient`, `doctor`, `queue`. If it says endpoints are missing, send that list to the backend member.
5. **Sync test**: (a) receptionist books an appointment on the web → patient pulls to refresh on phone and sees it. (b) Patient cancels on phone → web shows CANCELLED. (c) Doctor taps Call next on phone → receptionist's queue page and the patient's phone show the change within about 10 seconds.

## 9. Make an installable app (later)
- `npm install -g eas-cli` → `eas login` → `eas build:configure` → `eas build -p android --profile preview` gives an APK you can install on Android phones.
- iPhone installs outside the App Store need Apple Developer membership. TestFlight/App Store also need it.
- Push notifications need a **development build** (not Expo Go) and backend support.
- Production builds must use `EXPO_PUBLIC_USE_MOCK=false` and an **HTTPS** API URL.
- Before real patients use it: privacy notice text, consent, and security review with your supervisor/hospital. The app does not claim any compliance.

## 9a. UI v2: hospitals, theme, media credits
**Switch hospital (branch).** Each branch is its own AyuCare system with its own backend URL; sign-in and cached data are kept per branch.
- Before sign-in: tap the hospital chip under the logo on the landing page (or **Sign in** with no hospital chosen) → **Choose hospital** → pick the hospital, then the branch.
- After sign-in: **Profile → Switch hospital** (the Hospital row above it shows the current one). The app asks to confirm, signs you out of the current branch and clears its cached data, then you sign in to the new branch.

**Theme.** Light, Dark or System (follows the phone). Change it from the sun/moon button in the landing header or the header of every signed-in tab, or from **Profile → Appearance**. The choice is remembered on the device.

**Media credits.** Every bundled photo and video is credited in three places (a unit test checks `credits.ts` against `media.ts`):
- `mobile/assets/CREDITS.md` (human-readable list: source page, author, license, download date);
- `mobile/src/config/credits.ts` (the same data used by the app);
- in the app: **Profile → About this app → Image credits**, or **Image credits** in the landing page footer.
Files themselves are indexed in `mobile/src/config/media.ts`. To add or replace a photo: put the file under `mobile/assets/images/...`, add it to `media.ts` and to both credit lists.

**Hospital directory (`EXPO_PUBLIC_DIRECTORY_URL`).** The list of hospitals and branches is a JSON file on a web server (HTTPS in release builds):
```json
{
  "chains":   [{ "id": "c1", "name": "Example Hospitals", "shortName": "Example", "isSample": false }],
  "branches": [{ "id": "c1-kandy", "chainId": "c1", "name": "Kandy", "city": "Kandy",
                 "apiBaseUrl": "https://kandy.example.org/api/v1", "services": ["OPD"],
                 "contact": null, "isActive": true, "isSample": false }]
}
```
- Set it in `mobile/.env` as `EXPO_PUBLIC_DIRECTORY_URL=https://.../directory.json` (with `EXPO_PUBLIC_USE_MOCK=false`), then restart with `npx expo start -c`. For EAS builds set it as an EAS environment variable.
- Only put contact details the hospital has given you; the app never invents them.
- **Release builds without `EXPO_PUBLIC_DIRECTORY_URL` show no hospitals** ("No hospitals available yet"). The bundled **sample** hospitals (`mobile/src/config/directory.sample.ts`) appear only in development or mock mode and are labelled as samples.
- The last downloaded directory is cached on the phone, so the list still shows when offline.

Manual check-list for the whole UI v2: `docs/mobile/UI_V2_QA.md`.

## 10. Troubleshooting
| Problem | Fix |
|---|---|
| QR scans but app does not load | Same Wi-Fi? Try `npx expo start --tunnel`. Disable VPN. Firewall. |
| "Network request failed" with real API | Used `localhost`? Use PC IP. Backend running? Port 3001 open? |
| Red error screen after install | `npx expo install --check`, then `npx expo start -c` |
| Package version warnings | `npx expo install --fix` |
| Claude stops after 3 failed gates | Paste the exact error back: "fix this, do not weaken tests" |
| `/mob-*` commands not shown | Use the "Read .claude/commands/…" fallback |
| Login says "Use the staff web portal" | That account is not a patient or doctor. Use a DOCTOR staff account or a patient account. |
