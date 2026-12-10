# AyuCare LK working rules

- Preserve working Sprint 01 functionality and follow the existing NestJS, PostgreSQL, Prisma and dependency versions.
- Inspect only task-relevant files; avoid unnecessary refactoring, installations and upgrades.
- Sprint 02 Member 03 owns backend, database, Docker, CI/CD and later integration. Do not modify frontend source during backend/database phases.
- Reuse existing authentication, RBAC and Prisma infrastructure. Use synthetic data and targeted TDD.
- Never expose credentials, JWT secrets or patient information. Keep local database backups out of Git.
- Never reset a database, change previously applied migrations, or apply a migration with data loss.
- Do not commit, push, merge or change branches unless explicitly requested.
- Update `docs/sprint-02-progress.md` after each phase; report only verification actually performed.
