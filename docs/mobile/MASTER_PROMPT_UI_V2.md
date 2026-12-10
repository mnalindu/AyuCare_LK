# AyuCare Mobile — UI v2 + Multi-hospital master prompt

> How to use: put this file at `docs/mobile/MASTER_PROMPT_UI_V2.md`. In Claude Code (inside the repo, new session) say:
> `Read docs/mobile/MASTER_PROMPT_UI_V2.md and execute all phases V0 to V8 in order.`
> Or one phase at a time: `... execute phase V3 only.`

You are upgrading the existing Expo (React Native + TypeScript) app in `mobile/` into a premium, production-quality patient and doctor app. All existing features (sign-in, patient appointments/booking/queue/profile, doctor today/appointments/queue/schedule/profile, mock adapter, tests) must keep working. Do not delete working features. Do not edit `frontend/` or `backend/` (except docs listed below).

## 0. Ground rules (apply to every phase)
- Work on branch `feature/mobile-ui-v2` created from the branch that already contains the mobile app. If it does not exist, create it. Never `git push`.
- First detect the real structure (for example Expo Router root may be `mobile/src/app`, not `mobile/app`). Follow the existing structure; do not move folders.
- Install packages only with `npx expo install <pkg>` so versions match the installed Expo SDK. Allowed new packages: `react-native-reanimated` (and whatever it requires, e.g. `react-native-worklets`, only if `npx expo install` says so), `expo-blur`, `expo-image`, `expo-video`, `expo-linear-gradient`, `react-native-svg`, `expo-haptics`, `expo-system-ui`. Check what is already installed first. Everything must keep working in **Expo Go** (all of these are included in Expo Go).
- Gate after every phase, inside `mobile/`: `npx tsc --noEmit`, `npx expo lint`, `npm test`. Fix until green. Commit `feat(mobile-ui): V<n> <title>`. If the same error fails 3 times, stop and report it.
- Delegate each phase to one subagent. It returns at most 6 lines: files changed, gate result, anything left.
- TypeScript strict. No `any`, `@ts-ignore`, `@ts-expect-error`. No `console.log` left. Never read or print `.env*`.
- All colors, spacing, radii, font sizes, durations come from theme tokens. No hard-coded values in screens.
- No emoji in UI. No fabricated statistics ("10,000+ patients", ratings, "No.1 hospital"), no compliance, accreditation or encryption claims, no invented addresses or phone numbers for real hospitals.
- Animations run on the UI thread (Reanimated shared values / `useAnimatedScrollHandler`). Never call `setState` on every scroll frame. Target 60 fps on a mid-range Android phone.
- Respect reduced motion: use Reanimated's `useReducedMotion()` (or `AccessibilityInfo.isReduceMotionEnabled`). When on: no parallax, no Ken Burns zoom, no auto-advancing carousel motion (swap with a short fade), splash shortened to a simple fade.
- Accessibility: every touchable has `accessibilityRole` and `accessibilityLabel`; touch targets at least 48 dp; text contrast AA in **both** light and dark; supports font scale 1.3 without clipping.

## V0 Prep and rule updates
1. Read `docs/mobile/ARCHITECTURE.md`, `mobile/CLAUDE.md`, and skim the current `src` folders.
2. Update `docs/mobile/ARCHITECTURE.md` and `mobile/CLAUDE.md` so they no longer contradict this prompt:
   - Dark mode is supported (System / Light / Dark).
   - The top "Demo data" banner is **removed** from the UI. Keep the safety guard: the app must still throw at startup if mock mode is on in a non-dev build (`!__DEV__ && USE_MOCK`). In mock mode, show only a small "Sample data mode" line inside Profile → About this app.
   - Multi-hospital (chains and branches) architecture from V5.
3. Add a "Multi-hospital directory" section to `docs/mobile/BACKEND_REQUIREMENTS.md` (content in V5.7).
4. Install the allowed packages that are missing. Configure Reanimated as its docs require for the installed version (babel plugin only if that version needs it). Add Jest mocks so tests still run (Reanimated mock, `expo-video`, `expo-blur`, `expo-haptics`, `expo-image` render as simple Views).
5. Gate, commit `feat(mobile-ui): V0 prep, rules and packages`.

## V1 Design system 2.0 (light + dark)
Create/upgrade `src/theme/`:
- `palette.ts`, `tokens.ts` with **two** themes. Starting values (adjust only to pass contrast):
  - Light: background `#F6F8FB`, surface `#FFFFFF`, surfaceAlt `#EEF3F8`, border `#E2E8F0`, textStrong `#0F1B2D`, textMuted `#526176`, primary `#0B6D77`, primaryPressed `#09565E`, primarySoft `#E3F3F4`, accent `#1F4FD1`, success `#167347`/`#E9F7EE`, warning `#A15C07`/`#FFF5E2`, danger `#B42318`/`#FFF0EE`, info `#0369A1`/`#E0F2FE`, glass `rgba(255,255,255,0.72)`, glassBorder `rgba(15,27,45,0.08)`, scrim `rgba(6,12,22,0.55)`.
  - Dark: background `#0A111D`, surface `#111A2A`, surfaceAlt `#172338`, border `#22314A`, textStrong `#EAF0F8`, textMuted `#9AA9BE`, primary `#2BB3BE`, primaryPressed `#1F9AA4`, primarySoft `#0F2E33`, accent `#7C9BFF`, success `#4CC38A`/`#0F2A1E`, warning `#F0B45B`/`#2E2210`, danger `#F2786B`/`#331614`, info `#5BB8F0`/`#0E2533`, glass `rgba(10,17,29,0.62)`, glassBorder `rgba(255,255,255,0.08)`, scrim `rgba(0,0,0,0.6)`.
  - Spacing 4/8 grid, radius `sm 8, md 12, lg 16, xl 24, pill 999`, elevation tokens (light: soft shadow; dark: border + subtle shadow), typography scale (display 34/40, h1 28/34, h2 22/28, h3 18/24, body 16/24, small 14/20, caption 12/16) with Plus Jakarta Sans for display/headings and Inter for body.
  - Motion tokens: `fast 150ms`, `base 250ms`, `slow 400ms`, `hero 700ms`; spring `{ damping: 18, stiffness: 180 }`; easing `Easing.out(Easing.cubic)`.
- `ThemeProvider` + `useTheme()`: mode `system | light | dark`, persisted in AsyncStorage (`ayucare.theme`), follows `useColorScheme()` when `system`. Set status bar style and `expo-system-ui` background per theme. `app.json` `userInterfaceStyle` becomes `"automatic"`.
- Upgrade every UI kit component to read from `useTheme()` (Button, TextField, Card, Badge, StatusBadge, Skeleton, EmptyState, ErrorState, ConfirmSheet, Toast, ListRow, SegmentedControl, DateStrip, SlotGrid, etc.). Skeleton becomes a shimmer (Reanimated, reduced-motion safe).
- New components (in `src/components/`): `AnimatedPressable` (scale 0.97 on press + optional light haptic), `IconButton`, `GlassSurface` (BlurView with theme tint; on Android use the expo-blur option that the installed version documents for real blur, and fall back to the solid `glass` color if blur is unavailable or slow), `GlassHeader`, `SearchField`, `ThemeToggle` (sun/moon icon, cycles system → light → dark, with accessible label stating the current mode), `AvatarButton` (person icon when signed out, initials when signed in), `SectionHeading` (eyebrow + title + optional action), `FeatureCard`, `InfoCard`, `Accordion`, `FadeInView` (fade + translateY 16 → 0 when it enters the viewport, stagger prop), `PageIndicator` (animated dots).
- Update the dev gallery screen to show every component in both themes.
- Gate, commit `feat(mobile-ui): V1 design system 2.0 with dark mode`.

## V2 Logo and animated opening
- `src/components/brand/AyuCareLogo.tsx`: an **original** SVG logo (react-native-svg): rounded-square mark in primary teal with a white medical cross whose lower arm curves into a leaf, plus the wordmark "AyuCare" (Plus Jakarta Sans 800, "Ayu" in textStrong, "Care" in primary). Props: `size`, `variant: mark | full`, `animated`. Do not copy any real hospital's logo.
- `AnimatedSplash`: keep the native splash (`expo-splash-screen`, `preventAutoHideAsync`) until fonts and theme are ready, then hide it only after the first frame of `AnimatedSplash` is mounted so there is no flicker (native splash background and logo position must match the first frame).
  Sequence (total ≤ 1.8 s): mark scales 0.6 → 1 with spring and fades in → cross stroke draws (SVG `strokeDashoffset`) → wordmark slides up 12 dp and fades in → short tagline "Care, on your time" fades in → whole layer fades out and the landing/home fades in underneath. Reduced motion: logo fades in and out in 400 ms. Plays once per cold start.
- If a one-off `npx` tool can render the SVG to PNG without adding a dependency, regenerate `assets/icon.png`, `assets/adaptive-icon.png` (foreground with safe padding) and `assets/splash-icon.png` from the logo. Otherwise keep the existing icons and report it.
- Gate, commit `feat(mobile-ui): V2 logo and animated splash`.

## V3 Media assets (pictures and short videos from the internet)
Get real, high-quality, **free-to-use** media. Allowed sources only: **Pexels** (pexels.com, Pexels License) and **Unsplash** (unsplash.com, Unsplash License). Both allow free commercial use without permission. Do not use Google Images, hospital websites, news sites or anything with unclear rights.
- Subjects: doctor speaking with a patient, friendly nurse, modern clinic reception, hospital corridor, family with a doctor, senior patient care, stethoscope/medical detail, someone booking on a phone, calm waiting area. Prefer South Asian people where available. No photos of public figures, no visible real hospital names or logos, no images that look like a specific real hospital building, no graphic medical content.
- Images: 6 hero images + 6 section images. Download already-sized versions using the source's URL parameters (Unsplash: `?w=1600&q=75&fm=jpg&fit=crop`; Pexels: `?auto=compress&cs=tinysrgb&w=1600`). Each hero ≤ 350 KB, each section image ≤ 200 KB (use `w=1000` for sections). Save to `mobile/assets/images/hero/hero-01.jpg …` and `mobile/assets/images/sections/…` with descriptive names.
- Videos: 1–2 clips from **Pexels Videos**, 8–15 s, calm and generic (clinic hallway, doctor at work), muted. Choose the SD/HD (≤ 720p) file link, ≤ 4 MB each. Save to `mobile/assets/video/`. Also save a poster frame image for each (use a related still image).
- For each file record in `mobile/assets/CREDITS.md`: file name, source page URL, author name, license name, download date. Also add an "Image credits" list screen reachable from Profile/Landing → About → Credits that reads from a typed `src/config/credits.ts`.
- Use `curl -L -o <file> "<url>"` (or PowerShell `Invoke-WebRequest`) to download. Ask for approval if the tool asks. If downloading is not possible in this environment, stop this phase, write `mobile/assets/MEDIA_TODO.md` listing for each slot: the search term, the intended file name, size limits, and keep tasteful placeholder gradients/illustrations so the app still looks finished; then continue with V4.
- Never use `require()` paths that may not exist; keep one typed index `src/config/media.ts` exporting all image/video modules.
- Gate, commit `feat(mobile-ui): V3 media assets with credits`.

## V4 Public landing page (before login)
The first screen after the splash when the user is signed out. Route: the existing signed-out entry (replace the plain sign-in as entry; sign-in stays as its own screen).

### Top bar (GlassHeader)
- Left: `AyuCareLogo variant="mark"` + "AyuCare" text. Below or beside it a small branch chip "Choose hospital" or the selected branch name (tap → branch picker, V5).
- Center/expanded row: `SearchField` placeholder "Search doctors, specialties, services" (tap → Search screen, V6).
- Right: `ThemeToggle` and `AvatarButton` (person icon). Avatar tap: signed out → branch picker if none selected, else Sign in; signed in → account menu (My account, Switch hospital, Theme, Sign out).
- Behavior: transparent over the hero; after the user scrolls ~40 dp it smoothly becomes frosted glass (blur + `glass` tint + hairline `glassBorder`), logo slightly shrinks, and the search row collapses into a search icon. Interpolate from the scroll shared value. Safe-area aware; status bar text color follows the header state and theme.

### Hero carousel
- Full-bleed, ~70% of screen height. Uses the 6 hero images with `expo-image` (`transition` crossfade ~600 ms, memory-disk cache, `contentFit="cover"`), a bottom scrim (`expo-linear-gradient` from transparent to `scrim`) so white text is readable.
- Auto-advances every 5 s; pauses while the user is touching, while the screen is not focused, and when the app is in background. Swipe left/right to change manually. `PageIndicator` dots animate width.
- Ken Burns: the active image slowly scales 1.0 → 1.08 over its 5 s. Parallax: hero translates at 0.4× scroll speed.
- Each slide has its own message that animates in (eyebrow fades, title slides up, subtitle fades with 80 ms stagger). Messages (honest, no claims):
  1. "Book your doctor in under a minute" — "Pick a specialist, choose a time, done."
  2. "Know your queue before you leave home" — "See your number and an estimated wait on your phone."
  3. "One app for your hospital" — "Choose your hospital and branch, then sign in."
  4. "All your appointments in one place" — "Reschedule or cancel when plans change."
  5. "Care that respects your time" — "Less waiting at the counter, more time with your doctor."
  6. "For doctors, too" — "Your day, your queue and your schedule at a glance."
  Keep these in `src/i18n/en.ts` as an array so content can be changed later or loaded from the hospital in future.
- Primary CTA "Book an appointment" (signed out → sign-in flow, then booking), secondary CTA "Find a doctor" (→ Search).

### Sections (each enters with `FadeInView`, cards staggered 60 ms)
1. **Choose your hospital**: horizontal cards for chains, each expanding to branch list (from the directory, V5). Selected branch shows a check.
2. **Our services**: grid of `FeatureCard`s with icons (General consultation, Specialist channelling, Online appointment booking, Live queue tracking, Doctor schedules, Health records access — label the last one "Coming soon" because it is not built).
3. **How it works**: 3 numbered steps (Choose hospital → Book a time → Track your queue) with a connecting line that draws as it scrolls into view.
4. **Video band**: one looping, muted `expo-video` clip with poster image and overlay text "Your visit, simplified". Plays only while visible on screen and app is active, pauses otherwise, never autoplays with sound; reduced motion → show the poster only.
5. **Find a doctor**: horizontal list of doctors from the selected branch (public fields only: name, specialty), "See all" → Search filtered to doctors. If no branch selected, show a prompt card "Choose a hospital to see its doctors".
6. **About AyuCare**: what AyuCare is, plain and honest: "AyuCare is a clinic and dispensary management system used by partner hospitals. This app connects you to the hospital you choose, so your appointments and queue status come straight from that hospital's system." Plus a section image and small "Our values" row (Clear, Respectful of your time, Private by design — no compliance claims).
7. **FAQ**: `Accordion` with 5 questions (How do I get an account? Can I use more than one hospital? What if I am late? How is the wait time estimated? Who do I contact for medical questions? → "Please contact your hospital directly. This app does not give medical advice.").
8. **Footer**: selected branch contact block (only fields the directory provides; if none, "Contact details are provided by your hospital"), links: About, Privacy notice, Image credits, App version.
- Loading skeletons for directory/doctor data, error state with Retry, pull-to-refresh.
- Gate, commit `feat(mobile-ui): V4 landing page`.

## V5 Multi-hospital: chains, branches and per-branch systems
Business rule: each hospital branch runs its **own** AyuCare system (its own backend URL and database). The mobile app is one app for everyone; the user chooses the hospital chain and branch, and from then on every request goes to that branch's system only.

1. **Types** (`src/types/directory.ts` + zod): `HospitalChain { id, name, shortName, isSample }`, `Branch { id, chainId, name, city, apiBaseUrl, services: string[], contact: { phone?: string; email?: string; address?: string } | null, isActive, isSample }`.
2. **Directory source** `src/api/directory.ts`: if `EXPO_PUBLIC_DIRECTORY_URL` is set and mock mode is off → fetch the JSON directory (validated by zod, cached for offline). Otherwise use the bundled `src/config/directory.sample.ts`:
   - Chain "Hemas Hospitals": branches "Thalawathugoda", "Wattala".
   - Chain "Asiri Health": branch "Narahenpita".
   - All `isSample: true`, `contact: null` (do not invent addresses or phone numbers), `apiBaseUrl` placeholders like `https://thalawathugoda.hemas.example.invalid/api/v1`. Text names only, **no logos** of these companies. Add a code comment: real hospital names are sample configuration; replace with the hospital's approved details when onboarding.
3. **Selected branch store** `src/session/branch.ts`: persisted in AsyncStorage (`ayucare.branch`), `useBranch()`, `selectBranch()`, `clearBranch()`.
4. **API client**: base URL = selected branch `apiBaseUrl` (no global `EXPO_PUBLIC_API_URL` any more except as a dev override for a local branch backend: if `EXPO_PUBLIC_API_URL` is set in `__DEV__`, it overrides the selected branch's URL and the Profile → About screen says so). Requests without a selected branch throw a typed error. In non-dev builds reject non-`https` URLs.
5. **Sessions per branch**: SecureStore keys namespaced `session.<branchId>`. One active branch at a time. Switching branch: `ConfirmSheet` "You will be signed out of <branch>" → sign out → clear TanStack Query cache → select new branch → go to sign-in for that branch. All query keys include `branchId`.
6. **Mock mode**: each branch has its own seeded mock database (seed = hash of branch id) so doctors, appointments and queues differ per branch. Demo sign-in buttons stay (patient / doctor) and sign in to the selected branch.
7. **Screens and flow**:
   - `BranchPicker` (full screen, glass header with search): step 1 choose chain (cards), step 2 choose branch (list with city and services chips). Animated transitions between steps. Remembers last choice.
   - Sign-in screen shows the selected branch at the top ("Signing in to Hemas Hospitals — Thalawathugoda", "Change" link) and keeps the Patient / Doctor segmented control.
   - Signed-in header shows a branch chip; patient Home and doctor Today show the branch name.
   - Avatar button → sign in when signed out; account menu when signed in.
8. **Docs**: append to `docs/mobile/BACKEND_REQUIREMENTS.md` a section "Multi-hospital directory": a central directory (static JSON on HTTPS or a small service run by the AyuCare team) listing chains and branches with `apiBaseUrl`; each branch backend exposes public, no-PII endpoints `GET /public/branch-info`, `GET /public/doctors` (id, name, specialty), `GET /public/services`; patient and doctor accounts are per branch; tokens issued by one branch must be rejected by others (different signing secrets per branch).
9. Tests: branch switch clears cache and session, API client uses branch URL, query keys include branch id, picker selection persists.
- Gate, commit `feat(mobile-ui): V5 multi-hospital branches`.

## V6 Search
- Search screen opened from the header search field with a shared-element-like transition (search field animates to the top).
- Searches the **selected branch's public data**: doctors (name, specialty), specialties, services; and the directory (chains/branches) so a user can also find a hospital. Debounce 250 ms, recent searches (AsyncStorage, max 8, clearable), grouped results with section headings, empty state "No results for …", skeleton while loading.
- Tapping a doctor → doctor public profile sheet (name, specialty, available days if provided) with "Book" (signed out → sign in first, then continue to booking with that doctor preselected).
- Tests: debounce, grouping, recent searches.
- Gate, commit `feat(mobile-ui): V6 search`.

## V7 Signed-in experience restyle (patient and doctor)
- Keep the existing bottom tab bars and all tabs. Restyle: frosted `GlassSurface` background, active tab shows an animated pill behind the icon, labels always visible, haptic selection.
- Same `GlassHeader` on tab screens (title, branch chip, ThemeToggle, AvatarButton) that turns frosted on scroll.
- Patient Home: compact hero card (rotating 3 images + greeting "Good morning, <first name>" based on Asia/Colombo time), next appointment card with gradient accent border, today's queue card with animated progress ring, quick actions grid with icons, "Find a doctor" row. Smooth number transitions for queue position.
- Doctor Today: header summary card (counts with animated count-up on first load only), next patient card, timeline list of today's appointments.
- Profile (both): account card, Settings group (Appearance: System / Light / Dark segmented; Hospital: current branch + "Switch hospital"; Notifications placeholder marked "Coming soon"), About this app (version, sample-data line only in mock mode, Image credits, Privacy notice), Sign out.
- Screen transitions: native stack slide; modals as bottom sheets with spring.
- Make every existing screen look right in dark mode (no white flashes, images with scrim, borders visible).
- Gate, commit `feat(mobile-ui): V7 signed-in restyle`.

## V8 Polish, performance and QA
- Check on small Android (360 dp), large Android, iPhone SE size and a modern iPhone size; font scale 1.3; both themes; reduced motion on. Fix clipping, overlaps and contrast.
- Performance: images through `expo-image` with caching; lists use `FlatList`/`FlashList`-style best practices already available (no new list library); no re-render storms from scroll; videos paused off screen; hero timer cleared on unmount.
- Remove dead code and unused assets. Run `npx expo-doctor` and fix what is reasonable.
- Update `docs/mobile/README_A_TO_Z_MOBILE.md` with: how to switch hospital, theme, where media credits live, how to set `EXPO_PUBLIC_DIRECTORY_URL`.
- Write `docs/mobile/UI_V2_QA.md`: a manual checklist — splash animation, landing hero auto-rotation and swipe, header blur on scroll, theme toggle (both places), search, branch picker, sign in per branch, switch branch clears data, patient flows, doctor flows, offline, reduced motion, dark mode on every screen.
- Final report (≤ 15 lines): what was built per phase, gate results, anything not done (for example media download blocked), and the list of screens the user should look at on the phone.
- Gate, commit `feat(mobile-ui): V8 polish and QA`.
