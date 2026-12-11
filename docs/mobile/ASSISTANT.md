# AyuCare Mobile — In-app helper assistant

A friendly helper (default name "Ayu", the user can rename it) sits in the bottom-right corner of every screen.
Tapping it opens a chat panel that answers questions about using AyuCare and shows the user's own
appointments and queue. By default everything runs on the phone: no paid API, works offline for help topics.

## Where the code lives
| Path | What |
| --- | --- |
| `mobile/src/features/assistant/types.ts`, `store.ts`, `persistence.ts`, `strings.ts` | Types, React context store, AsyncStorage persistence, UI strings |
| `mobile/src/features/assistant/brain/` | `normalize.ts`, `match.ts`, `safety.ts`, `liveIntents.ts`, `LocalBrain.ts`, `RemoteBrain.ts` |
| `mobile/src/features/assistant/knowledge/` | Curated help entries (`gettingStarted.ts`, `patient.ts`, `doctor.ts`, `app.ts`, `boundaries.ts`), `routes.ts`, `index.ts` |
| `mobile/src/components/assistant/` | `HelperAvatar`, `AssistantLauncher`, `ChatPanel` and its subcomponents, `useChatController` |
| `mobile/__tests__/assistant/` | Unit, component, knowledge and golden tests |

The launcher and provider are mounted once in `mobile/src/app/_layout.tsx` (additive lines only). No existing screen was edited.

## How it works (local brain, the default)
`LocalBrain.reply(input, context)` runs these steps in order and stops at the first that answers:

1. **Safety** (`brain/safety.ts`), always first:
   - Emergency words (chest pain, can't breathe, unconscious, severe bleeding, stroke, suicide, overdose, accident, ...) →
     emergency message with a **Call 1990** button (Suwa Seriya ambulance). Nothing else is added.
   - Medical advice, diagnosis, medicine or dosage questions → "I can't give medical advice. Please speak to your doctor or the hospital." plus a booking action.
   - Requests for another person's information → polite refusal.
   - A booking question that mentions a symptom ("book a doctor for my fever") gets the booking answer plus a short medical note;
     if it is not clearly about booking, the medical reply is given instead.
2. **Small talk** (`LocalBrain.ts`): whole-message greetings, thanks, bye, "who are you", "how are you" (English and common Singlish). Replies use the user's chosen assistant name.
3. **Live intents** (`brain/liveIntents.ts`): read-only answers from the app's existing API functions and query cache, so they show the same data as the screens:
   - patient: next appointment, appointment counts by tab, today's queue number/status/position/estimated wait, "is my turn near";
   - doctor: today's counts, next patient (first name + initial only), queue size;
   - everyone: selected hospital/branch, doctors by specialty or name (public doctors list).
   If signed out or no hospital is chosen, it explains and offers "Choose hospital" / "Sign in". On error: "I couldn't load that right now. Please try again."
   Offline with cached data: "You're offline, showing the last saved info."
4. **Knowledge match** (`brain/match.ts`): scores every entry for the current audience (`signedOut`, `patient`, `doctor`; `everyone` entries are always included).
   - Text is normalised first (`brain/normalize.ts`): lowercase, strip punctuation, join phrases ("log in" → `signin`), map short forms, typos and Singlish words to English (`WORD_MAP`), drop stop words, light stemming (`-ing`, `-ed`, `-s`).
   - Score 0..1 = `0.45 × keyword + 0.30 × synonym + 0.35 × example` (`MATCH_WEIGHTS`), then scaled by how much of the question the entry's vocabulary covers (`× (0.25 + 0.75 × coverage)`).
     - keyword: share of question words that are entry keywords (2 hits = full);
     - synonym: a whole synonym phrase appears in the question (multi-word phrase 1.0, single word 0.6);
     - example: best Jaccard overlap with an example question.
   - Typo tolerance: Levenshtein ≤ 1 for words of 5+ letters (`TYPO_MIN_LENGTH`).
   - A question that is exactly one of an entry's synonyms or examples scores at least `0.6` (`EXACT_PHRASE_SCORE`).
   - **Threshold `MATCH_THRESHOLD = 0.3`**: below it the brain never guesses.
   - If the top two entries are within `CLARIFY_MARGIN = 0.03`, it asks "Do you mean A or B?" with both as chips.
5. **Fallback**: "I'm not sure about that. You can ask me about ..." with 3–4 topic chips for the audience (`FALLBACK_TOPICS`).

The assistant never changes data itself. Action buttons only open an existing screen, where the user confirms as usual.

## Privacy
- Chat history is stored **only on this phone** in AsyncStorage, one history per branch and user:
  `ayucare.assistant.history.<branchId|none>.<userId|guest>`, newest 50 messages. "Clear chat" removes it.
- Other keys: `ayucare.assistant.name` (chosen name), `ayucare.assistant.introSeen` (intro bubble shown once).
- The local brain does not log message text and there is no analytics. In local mode no chat text leaves the phone;
  live answers use the same read-only API calls the screens already make.

## Adding or editing knowledge entries
1. Pick the file by area in `mobile/src/features/assistant/knowledge/`: `gettingStarted.ts`, `patient.ts`, `doctor.ts`, `app.ts` or `boundaries.ts`.
   New entries in those arrays are picked up by `knowledge/index.ts` automatically.
2. Fill every field of `KnowledgeEntry` (`knowledge/types.ts`):
   - `id`: unique, kebab-case (e.g. `cancel-appointment`).
   - `audience`: `everyone | patient | doctor | signedOut`.
   - `title`: short; shown as a topic chip.
   - `keywords`: main words (e.g. `cancel`, `appointment`).
   - `synonyms`: other ways people say it, including common Singlish ("cancel karanna", "queue eka", "wait karanna").
     If a new Singlish or short-form word should map to an English word everywhere, add it to `WORD_MAP` in `brain/normalize.ts`.
   - `examples`: 3 to 6 real-sounding questions.
   - `answer`: short, step by step, using the **real** screen names and button labels. Read the screen code first; if a feature is not built, say it is not available yet.
   - `actions` (optional): `{ label, route, params? }`. `route` must be a static path in `APP_ROUTES` (`knowledge/routes.ts`), not a `[param]` route.
   - `related` (optional): ids of other entries (must exist).
3. If you add a new screen to the app, add its path to `APP_ROUTES`. The route test in `__tests__/assistant/knowledge.test.ts`
   rebuilds the list from the files in `mobile/src/app` and fails if the two differ. The same file checks unique ids, valid
   `related` ids, 3–6 examples, required fields and audiences.
4. Add golden questions for the new entry (see below) and run the tests.

## Golden tests
Run inside `mobile/`:
```
npx jest __tests__/assistant/golden.test.ts
```
The golden file has 138 questions with the expected entry id or intent: typos, short forms, Singlish, each audience,
live intents (mocked API, no network), out-of-scope questions (must give the fallback), medical-advice questions and
emergency phrases (must give the safety replies). It also has matcher, safety and `RemoteBrain` tests.

**The 100% rule:** golden accuracy must stay at 100%. When a question fails, tune the knowledge entries
(keywords, synonyms, examples) or `WORD_MAP`, **not the tests**. Do not lower `MATCH_THRESHOLD` to make a test pass.
Each failing case prints the top-ranked entries and their scores to help tuning.

Full assistant suite: `npx jest __tests__/assistant`. Full gate: `npx tsc --noEmit`, `npx expo lint`, `npm test`.

## Remote AI mode (optional, off by default)
`brain/RemoteBrain.ts` can send questions to the branch backend instead of answering locally. It is off unless both are true:
1. The branch backend implements `POST /assistant/chat` as described in
   `docs/mobile/BACKEND_REQUIREMENTS.md` §8 "Assistant AI endpoint (optional)" (server-held LLM key, grounded on this knowledge base
   and the user's own data, no medical advice, per-user rate limit, minimal retention). Build the endpoint first.
2. The app is built with `EXPO_PUBLIC_ASSISTANT_REMOTE=true`.

How it behaves when on:
- Safety still runs **on the phone first**; emergency, medical and privacy messages are never sent to the server.
- Request: `{ message, history (last 6, role + text), audience, branchId }`, sent through the app's HTTP client to the selected branch with the user's token.
- Response `{ text, actions?, chips? }` is validated with zod; action routes must be in `APP_ROUTES`.
- Offline, on any error, timeout or invalid reply, it falls back to the local brain, so the app keeps working.
- The "About the assistant" sheet says whether the assistant works offline (remote mode off) or not.

LLM APIs are usually paid per use. Keep remote mode off unless the hospital approves the cost; the local brain is the free default.
