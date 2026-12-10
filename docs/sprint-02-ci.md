# Sprint 02 backend CI

Workflow: `../.github/workflows/web-ci.yml` (display name **Backend CI**, required job/check name **Backend checks**). It runs for every PR targeting `main` and every push to `main`; there is no path filter, so a required check is present even on future frontend-only PRs. A separate frontend job can be added later without changing the backend check name.

The single Ubuntu 24.04 job uses Node.js 24.18.0, SHA-pinned maintained `actions/checkout` v7.0.1 and `actions/setup-node` v7.2.0, npm lockfile cache, one runner-side `npm ci`, and a test-only PostgreSQL 18.6 service named `ayucare_sprint02_test`. It runs `format:check` (trailing whitespace/final newline), lint, typecheck, Prisma migrations/status, the complete unit/API/database suite, production build and Docker image build. Test database credentials and JWT key are static **CI-only** values, not GitHub secrets or local credentials. `pull_request` (not `pull_request_target`), read-only `contents` permission, checkout without persisted credentials, job timeout and concurrency cancellation limit exposure and wasted work.

## Manual GitHub branch protection

After the workflow has run at least once, in repository **Settings → Rules → Rulesets** (or Branches → branch protection), create a rule for `main`:

1. Require a pull request before merging, with your team's chosen review approvals.
2. Require the **Backend checks** status check from **Backend CI**. Select the exact check name shown by GitHub after its first run; do not select another workflow with the same job name.
3. Require branches to be up to date before merging (or enable merge queue with equivalent required checks).
4. Restrict force pushes/deletions and apply the rule to administrators if that matches team policy.

These settings are **not configured automatically** by this task. No repository secrets are required for this workflow. If a frontend job is later added, make its check separately required after its first successful run.

## Local verification boundary

Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npx prisma migrate deploy`, `npm run db:status`, `npm test`, and `npm run build` from `backend/` against an **isolated** PostgreSQL test database. Run `docker build --file Dockerfile --tag ayucare-backend:ci .` in `backend/` to exercise the image build. Local checks do not constitute a GitHub Actions run; confirm the first PR run in the GitHub UI before enforcing the required status check.
