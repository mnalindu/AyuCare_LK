# AyuCare LK — project memory for Claude Code

Clinic and dispensary management system (Sri Lanka). Monorepo:
`frontend/` Next.js 15 (App Router), React 19, TypeScript strict, Tailwind 3, Vitest.
`backend/` NestJS 11, Prisma 7, PostgreSQL (Sprint 01: auth + patients only).

**Sprint 02 (frontend only):** Member 01 = Appointment Management UI, Member 02 = Intelligent Queue UI.
Read `docs/sprint02/ARCHITECTURE.md` before any Sprint 02 work. Step specs live beside it.
The Sprint 01 code is the style source of truth. Copy its patterns. Never redesign or reformat it.

**Mobile app (`mobile/`, patients + doctors):** Expo (React Native + TypeScript), separate from the staff web app. Rules in `docs/mobile/ARCHITECTURE.md` and `mobile/CLAUDE.md`. Web rules below apply to `frontend/` only; mobile work follows the mobile docs and never edits `frontend/` or `backend/`.

## Commands (run inside `frontend/`)
- `npm run typecheck` · `npm run lint` · `npm test` · `npm run build` · `npm run dev` (port 3000)
- **Gate = typecheck + lint + test + build, all green.** A step is not done before the gate passes.
- No network for installs may be available. Never add dependencies. `package.json` is SHARED.

## Architecture rules (do not break)
1. Browser → Next route handlers `src/app/api/**` → NestJS `/api/v1`. The browser never calls the backend.
2. The JWT lives only in the HttpOnly cookie. Use `lib/auth/session-contract.ts`. Never read tokens in client code.
3. Route handler recipe = `src/app/api/patients/route.ts`: auth token check, `validateCsrfOrigin` on mutations, zod validation, `backendFetch`, `Cache-Control: no-store`.
4. Client code calls `clientFetch` from `lib/api/http-client.ts` through a feature service file. Components never call fetch.
5. Pages are client components using `useState`/`useEffect` + service calls, like `(staff)/patients/page.tsx`. No react-query, SWR, date-fns, chart libraries, UI kits, or animation libraries.
6. The backend has **no** appointments, queue or doctors API yet. Those routes use the mock layer in `src/lib/mock/` when `USE_MOCK_API=true` (server-only env), else proxy to the backend path. Mock state lives on `globalThis`. Demo data must always show the "Demo data" banner.
7. Response shapes: lists use `PaginatedResponse<T>` from `types/api.ts` (`items,page,limit,total,totalPages`). Errors use `ApiErrorResponse`.
8. Enums are UPPER_SNAKE strings (match Prisma style). Dates `YYYY-MM-DD`, times `HH:mm` (24h), timestamps ISO. Display in Asia/Colombo; show times as 12-hour `09:30 AM`.

## Design system — "Clinical Clarity" (use existing tokens only)
- Colors: `navy-950` sidebar, `teal-700` primary (`bg-teal-700 hover:bg-primary-hover`), `bg-bg-canvas`, `border-border-subtle`, `text-text-strong` / `text-text-muted`, status `success|warning|danger` (+ `-bg`).
- Cards: `rounded-xl border border-border-subtle bg-white shadow-level1`. Dialogs `shadow-level3`.
- Fonts: titles `font-headline`, body default. Numbers use `tabular-nums`. Icons: `lucide-react` only, 16–20px.
- Reuse `components/ui/*` first (Button variants: primary|secondary|ghost|destructive|outline). Extra primitives come from the foundation step only.
- No emoji in UI. No gradients except existing skeleton. No unverified claims (SLMC, compliance, encryption, audit). No fabricated "live" numbers outside mock mode.
- Do not use `animate-in` classes (plugin not installed). Use the foundation keyframes.

## Quality bar for every screen
Loading = skeleton shaped like final content. Empty = `EmptyState` with next action. Error = message + Retry. Success = toast.
Buttons show pending state and disable while submitting. Destructive actions confirm in a `Dialog`.
Works at 360 / 768 / 1280 px, no horizontal page scroll, tables become cards below `md`, tap targets ≥ 44px, inputs ≥ 16px text on mobile.
Keyboard usable, visible focus, labels on all inputs, `aria-live` for async results, `prefers-reduced-motion` respected.
RBAC: use helpers in `lib/auth/rbac.ts`. Doctors read-only for patient data. PHARMACIST and CASHIER have no access to Sprint 02 screens.

## Ownership (Sprint 02) — see ARCHITECTURE.md §Ownership
Only edit files your step owns. SHARED files change only in the foundation step, additions only.
Never edit the other member's folders. Never touch `backend/` in Sprint 02 steps.

## Working style (token-saving)
- Do exactly the step requested. Read only files you must touch plus the step spec. Do not re-read the whole repo.
- Delegate each numbered step to a subagent so the main context stays small. Subagent returns ≤ 6 lines: files changed, gate result, anything left.
- Write tests with the code (`frontend/tests/<feature>/`). Prefer editing over rewriting. Reuse before creating.
- Commit after each green step: `feat(appointments): A3 reception dashboard`. Never `git push`. Never commit `.env*`, `.next`, `node_modules`.
- If a gate fails 3 times on the same error, stop and report the exact error. Do not weaken tests, add `any`, or use `@ts-ignore` to pass.
- Do not read or print `.env*` files.
