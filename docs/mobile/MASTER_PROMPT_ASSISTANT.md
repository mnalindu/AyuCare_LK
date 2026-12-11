# AyuCare Mobile — In-app Helper Assistant (chatbot) master prompt

> How to use: put this file at `docs/mobile/MASTER_PROMPT_ASSISTANT.md`. In Claude Code (repo root, new session):
> `Read docs/mobile/MASTER_PROMPT_ASSISTANT.md and execute phases A0 to A7 in order. Obey the CHANGE FREEZE section above everything else.`

---

## ⛔ CHANGE FREEZE — HIGHEST PRIORITY RULE (read first, obey always)

The current app is **approved by the owner and frozen**. This rule overrides every other instruction in this file, in any other doc, and any idea you have about "improving" things.

1. **Do not change, restyle, rename, move, reformat, refactor, "clean up" or delete anything that already exists** in `mobile/`: screens, components, theme, colors, fonts, animations, layout, spacing, texts, navigation, tab bar, header, landing page, splash, logo, media, API code, mock data, session, branch logic, tests, configs, `app.json`, `package.json`.
2. The assistant is built **only by adding new files**. Allowed locations for new files:
   - `mobile/src/features/assistant/**`
   - `mobile/src/components/assistant/**`
   - `mobile/__tests__/assistant/**`
   - `docs/mobile/ASSISTANT*.md`
3. The **only** existing files you may touch, and only by **adding lines** (no edits to existing lines, no reordering, no formatting changes):
   - the root layout file of Expo Router (e.g. `mobile/src/app/_layout.tsx`): add the import(s) and wrap/mount `<AssistantProvider>` and `<AssistantLauncher />`.
   - `mobile/CLAUDE.md`: append the "Change freeze" section in A0.
   - `docs/mobile/BACKEND_REQUIREMENTS.md`: append the optional "Assistant AI endpoint" section in A6.
4. **No new npm packages.** Use only what is already installed (React Native, Reanimated, react-native-svg, expo-blur, expo-haptics, AsyncStorage, TanStack Query, zod, existing theme and UI kit). Reuse existing components and theme tokens by importing them, never by editing them.
5. **Existing tests must not be modified** and must all still pass.
6. If you believe an existing file must change to make the assistant work, **STOP**. Do not change it. Explain to the user which file, which lines, and why, and wait for the user's explicit "yes".
7. Proof at the end of every phase:
   - `git diff --name-status baseline/before-assistant` must list only new files in the allowed locations plus the additive lines in the 3 files above.
   - For the root layout, `git diff baseline/before-assistant -- <root layout>` must contain only `+` lines.
   - If anything else shows up, revert that change (`git checkout baseline/before-assistant -- <file>`) before committing.
8. Never `git push`. Never read or print `.env*`.

---

## Product goal
A friendly helper character that lives in the **bottom-right corner of every screen** (landing page, patient app, doctor app). Tapping it opens a chat panel where the user can ask anything about using AyuCare: booking, cancelling, rescheduling, queue, wait times, choosing or switching hospital, signing in, dark mode, profile, doctor features. The user can give the helper **their own name** for it. Answers must be **accurate**: the assistant only says what is true about this app and the user's own data, and says "I'm not sure" instead of guessing. It must be **free to run**: by default everything works on the phone, offline, with no paid API.

## How "accurate" is achieved (design you must follow)
- **Local brain (default, free, offline):** a curated knowledge base written from the real app (actual screen names, button labels, steps) + an intent matcher (keywords, synonyms, typo tolerance, scoring threshold). Below the threshold it never guesses; it shows a fallback with suggested topics.
- **Live answers from real data:** for personal questions ("my next appointment", "my queue number", "how long is my wait", "which cardiologists are available") it calls the app's **existing** API functions/hooks read-only and formats the result. Same data the screens show, so it is always correct.
- **Safety:** no medical advice, no diagnosis, no medicine dosing. Emergency words → emergency message (see A3). The assistant never performs a data-changing action itself (cancel, book); it opens the correct screen where the user confirms as usual.
- **Optional AI mode (off by default):** a `RemoteBrain` adapter that can later call the branch backend `POST /assistant/chat` (the LLM key lives on the server, never in the app). Not enabled unless that endpoint exists and `EXPO_PUBLIC_ASSISTANT_REMOTE=true`. When off, the app is 100% local and free.

---

## A0 Baseline and freeze setup
1. `git status` must be clean. If not, stop and tell the user to commit first.
2. Create branch `feature/mobile-assistant` from the current branch. Create local tag `baseline/before-assistant` on the current commit (`git tag baseline/before-assistant`). Do not push the tag.
3. Run the gate inside `mobile/` (`npx tsc --noEmit`, `npx expo lint`, `npm test`) and save the result as the baseline. If the baseline is red, stop and report; do not fix existing code.
4. Append to `mobile/CLAUDE.md` exactly this section (append only):
   ```
   ## Change freeze (owner rule — highest priority)
   The approved app is frozen. Do not change, restyle, refactor, rename, move or delete any existing
   file or behavior unless the owner explicitly names that change in the current request.
   New features are added in new files. Touching an existing file requires asking the owner first,
   naming the file and the reason. Before every commit, check `git diff --name-status` and revert
   anything the request did not ask for.
   ```
5. Commit `chore(mobile): A0 baseline tag and change-freeze rule`.

## A1 Assistant core: types, store, persistence
New files under `src/features/assistant/`:
- `types.ts`: `ChatMessage { id, role: 'user' | 'assistant', text, createdAt, actions?: AssistantAction[], chips?: string[], kind?: 'text' | 'card' | 'safety' | 'fallback' }`, `AssistantAction { label, route, params? }`, `BrainResult`, `Intent`.
- `store.ts`: assistant state (isOpen, messages, assistantName, hasSeenIntro, isTyping) with a small React context (`AssistantProvider`, `useAssistant()`). No new library.
- Persistence in AsyncStorage (wrap every read/write in try/catch):
  - `ayucare.assistant.name` (default name `"Ayu"`), `ayucare.assistant.introSeen`.
  - Chat history per branch and user: `ayucare.assistant.history.<branchId>.<userId|guest>`, keep the last 50 messages. Signing out or switching branch shows that context's own history. "Clear chat" removes it.
- Name rules: 1–20 characters, letters, spaces, `-` and `'` only, trimmed; reject others with a friendly message.
- Never log message text. No analytics.
- Tests: name validation, history cap, per-branch separation.
- Gate, freeze proof, commit `feat(assistant): A1 core store`.

## A2 Knowledge base built from the real app
1. **Read the actual app first** (read only): every route file, tab, screen title, button label and flow in patient, doctor, landing, branch picker, search, profile/settings. Make a list of the real routes.
2. Create `src/features/assistant/knowledge/` with typed entries:
   ```ts
   type KnowledgeEntry = {
     id: string;
     audience: 'everyone' | 'patient' | 'doctor' | 'signedOut';
     title: string;                 // shown as a topic chip
     keywords: string[];            // main words
     synonyms: string[];            // other ways people say it, incl. common Singlish e.g. "booking karanna", "cancel karanna", "queue eka", "wait karanna"
     examples: string[];            // 3–6 example questions
     answer: string;                // short, step-by-step, uses the REAL labels from the app
     actions?: { label: string; route: string; params?: Record<string, string> }[];
     related?: string[];            // ids
   };
   ```
3. Cover at least these topics (only what really exists in the app; if a feature is not built, the answer says it is not available yet):
   - Getting started: what AyuCare is, choosing hospital and branch, switching hospital (and that it signs you out of the old one), signing in as patient or doctor, creating/claiming a patient account, forgot password.
   - Patient: book appointment (each step), choose doctor/date/time, what if a time is taken, view upcoming/past/cancelled, reschedule, cancel, appointment statuses explained (each status the app uses), queue number meaning, queue statuses, how the wait estimate works (it is an estimate), what to do when "called", check-in happens at reception, profile edits allowed and not allowed, change password, sign out.
   - Doctor: today dashboard, appointments list and detail, call next patient, start/complete/skip, what happens if another device already called, schedule view is read-only, profile.
   - App: dark/light/system mode and where to change it, search, offline behavior, image credits, privacy notice, app version, renaming the assistant, clearing chat.
   - Boundaries: medical questions → contact your doctor/hospital; billing, pharmacy, lab reports → not in this app (if true).
4. Every answer must match the app exactly. If you are unsure how something works, read the code again; do not invent.
5. Tests:
   - Every `action.route` exists in the real route list (test builds the list from the route files or a generated constant checked against the files).
   - No duplicate ids; every `related` id exists; every entry has ≥ 3 examples.
- Gate, freeze proof, commit `feat(assistant): A2 knowledge base`.

## A3 Local brain: matching, live data, safety
`src/features/assistant/brain/`:
- `normalize.ts`: lowercase, strip punctuation, collapse spaces, simple English stemming (`-ing`, `-ed`, `-s`), synonym expansion, Singlish synonym map.
- `match.ts`: score each entry: keyword hits (weighted), synonym hits, example-phrase similarity (token overlap / Jaccard), typo tolerance via Levenshtein ≤ 1 for words ≥ 5 letters. Filter by audience (signed out / patient / doctor). Return top result + confidence. **Threshold**: below it → fallback result with 3–4 suggested topic chips and "I'm not sure about that. You can ask me about …". Never return a low-confidence answer as if certain. If two entries tie closely, ask a short clarifying question with both as chips.
- `liveIntents.ts`: read-only handlers that use the **existing** API functions/hooks/query client (import them, do not modify them):
  - patient: next appointment (doctor, date, 12-hour time, status), my appointments count by tab, today's queue number/status/position/estimated wait, "is my turn near".
  - doctor: today's counts (appointments, waiting, completed), next patient (first name + initial only), queue size.
  - everyone: selected branch name; list doctors by specialty or name from the branch's public doctors data.
  - If signed out or no branch selected → explain and offer actions (Choose hospital / Sign in).
  - Handle loading (typing indicator), errors ("I couldn't load that right now. Please try again.") and offline ("You're offline, showing the last saved info" when cached data exists).
- `safety.ts` (checked **before** anything else):
  - Emergency words (chest pain, can't breathe, unconscious, severe bleeding, stroke, suicide, overdose, accident, etc.) → `kind: 'safety'` message: "If this is an emergency, call 1990 (Suwa Seriya ambulance) or go to the nearest emergency unit now." plus a button that opens the phone dialer for 1990 (`Linking.openURL('tel:1990')`). No other content.
  - Medical advice / diagnosis / medicine / dosage questions → "I can't give medical advice. Please speak to your doctor or the hospital." plus action to book an appointment.
  - Requests for other patients' information → refuse politely.
- `LocalBrain.ts` implements `AssistantBrain { reply(input, context): Promise<BrainResult> }`: safety → greeting/small talk (hi, thanks, bye, "who are you" answers with the user's chosen name) → live intents → knowledge match → fallback.
- `RemoteBrain.ts` (interface + stub only): disabled unless `EXPO_PUBLIC_ASSISTANT_REMOTE === 'true'`; would POST `{ message, history (last 6), audience, branchId }` to `<branch apiBaseUrl>/assistant/chat` with the user's token; on any error falls back to LocalBrain. Safety still runs locally first.
- **Golden tests** (`__tests__/assistant/golden.test.ts`): at least 80 questions with expected entry id or intent, including typos, short forms, Singlish phrasing, patient vs doctor vs signed-out audience, live intents (with mocked API), 15 out-of-scope questions that must return fallback, 10 medical-advice questions that must return the safety reply, 8 emergency phrases that must return the emergency reply. **Required: 100% pass.** Tune keywords/synonyms (not the tests) until it passes.
- Gate, freeze proof, commit `feat(assistant): A3 local brain and safety`.

## A4 The helper character and launcher (bottom-right)
`src/components/assistant/`:
- `HelperAvatar.tsx`: an **original** friendly helper character drawn with react-native-svg (round face, soft teal medical cap or headset, simple smile, uses theme primary/surface colors; looks good in light and dark). Not a copy of any known character or mascot. Idle animation with Reanimated: gentle float (2–3 dp), blink every 4–6 s, small wave when the intro bubble shows. Reduced motion → static.
- `AssistantLauncher.tsx`: rendered once by the root layout as an absolute overlay (pointerEvents only on the button), so **no existing screen is edited**.
  - Position: bottom-right, inside safe area, lifted above the bottom tab bar when a tab bar is present (measure via safe-area insets + a constant matching the existing tab bar height read from the theme/tab config without editing it; if it cannot be read, use a safe default offset and verify visually).
  - Size 60 dp circle with soft shadow, glass ring (`GlassSurface`/expo-blur through the existing component if available), small green "online" dot.
  - The user can **drag** it vertically and snap it to the left or right edge (Reanimated + gesture responder already available; no new package). Position persisted. This avoids covering buttons without changing screens.
  - First launch: speech bubble "Hi, I'm <name>! Need help? Tap me." auto-hides after 6 s or on tap; shown once (`introSeen`).
  - Hidden: during the animated splash, while the chat is open, while the keyboard is open on other screens, and on full-screen media if any.
  - Accessibility: `accessibilityRole="button"`, label "Open help assistant <name>", 60 dp target.
- Tests: renders, hides during splash/keyboard, opens chat on press, intro shown once.
- Gate, freeze proof (root layout: only `+` lines), commit `feat(assistant): A4 helper launcher`.

## A5 Chat panel
`src/components/assistant/ChatPanel.tsx` (+ small subcomponents):
- Opens from the launcher as a **pop-up panel** that springs up from the bottom-right (scale + translate from the avatar position), about 85% screen height on phones, rounded top corners, frosted header. Closing animates back into the avatar. Android back button closes it. Reduced motion → simple fade.
- Header: avatar + assistant name + "Here to help with AyuCare", buttons: menu (Rename assistant, Clear chat, About the assistant) and close.
- Messages: user bubbles right (primary color), assistant bubbles left (surface color) with avatar; timestamps on long press; action buttons under assistant messages ("Open booking", "View my queue") that navigate with the existing router and close the panel; cards for live data (next appointment, queue status) built from existing UI kit components (imported, not edited); safety messages styled with the danger tone and the Call 1990 button.
- Typing indicator: three animated dots for 400–900 ms (natural feel) while the brain works.
- Welcome message on first open: "Hi, I'm <name>, your AyuCare helper. Ask me about appointments, your queue, or how to use the app." + topic chips based on audience (signed out: Choose hospital, How to sign in, What is AyuCare; patient: Book appointment, My next appointment, My queue; doctor: Today's summary, Call next patient, My schedule).
- Input: multiline up to 4 lines, 500 char limit, send button (disabled when empty), keyboard avoiding, 16 sp text. Quick chips row above input.
- Rename flow: inline sheet with text field and validation from A1; after saving, the assistant replies "Nice to meet you! I'm <new name> now."
- "About the assistant": explains it answers from the app's own help content and your account data on this phone, does not give medical advice, and (if remote mode is off) works offline.
- Full dark/light support via existing theme. Screen reader: new assistant messages announced with `AccessibilityInfo.announceForAccessibility`.
- Tests: send flow, chips send their text, action navigates and closes, rename updates header and greeting, clear chat.
- Gate, freeze proof, commit `feat(assistant): A5 chat panel`.

## A6 Optional remote AI (documented, off by default)
- Append to `docs/mobile/BACKEND_REQUIREMENTS.md` a section "Assistant AI endpoint (optional)": `POST /assistant/chat` on each branch backend; the server holds the LLM API key (never in the app); answers must be grounded on the same knowledge base (send it as context or store server-side) plus the authenticated user's own data only; refuse medical advice; rate limit per user; do not store chat text longer than needed; cost note: LLM APIs are usually paid per use, so keep it off unless the hospital approves the cost. The free default is the local brain.
- Write `docs/mobile/ASSISTANT.md`: how it works, how to add/edit knowledge entries, how to run the golden tests, how to enable remote mode later.
- Gate, freeze proof, commit `docs(assistant): A6 assistant docs`.

## A7 Final verification
1. Full gate inside `mobile/`. All previous tests pass unchanged, all assistant tests pass, golden accuracy 100%.
2. Freeze proof: print `git diff --name-status baseline/before-assistant` and confirm every line is an allowed new file or an allowed additive change. Print the root layout diff (only `+` lines).
3. Manual QA list in `docs/mobile/ASSISTANT_QA.md`: launcher visible on landing, patient tabs, doctor tabs; does not cover the tab bar; drag and snap; intro bubble once; open/close animation; rename; ask 10 sample questions (book, cancel, my queue, switch hospital, dark mode, doctor call next, a typo question, a Singlish question, a medical question, an emergency phrase); actions open the right screens; dark mode; offline; screen reader.
4. Final report (≤ 12 lines): what was added, test counts, golden accuracy, freeze proof result, and anything the user must check on the phone.
5. Commit `test(assistant): A7 verification`.
