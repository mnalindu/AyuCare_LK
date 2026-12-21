# AyuCare LK rules
- Preserve Sprint 01; follow existing NestJS/PostgreSQL/Prisma architecture and versions.
- Inspect only task-relevant files; avoid unnecessary refactoring, installs and upgrades.
- Do not modify frontend source in backend phases. Reuse auth, RBAC and Prisma.
- Use synthetic data and targeted tests. Never expose credentials, JWT secrets or patient information.
- Never reset databases, change applied migrations, or apply a migration with data loss.
- No Git commits, pushes, merges or branch changes unless explicitly requested.
- Update `docs/sprint-02-progress.md` after each phase and report only actual checks.
