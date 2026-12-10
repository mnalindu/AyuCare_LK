# Staging deployment preparation (not deployed)

This directory is a **template** for an approved staging host; no staging infrastructure or remote credentials are configured in this repository. It uses a dedicated `ayucare_staging` PostgreSQL database and named volume, with no host database port. The backend binds to loopback port 3003 by default; expose it only through an approved HTTPS reverse proxy. Never connect it to a laptop database or publish its PostgreSQL port.

Before any deployment, approve the staging host, GHCR package access and network/TLS configuration. Create a GitHub `staging` Environment with required reviewers if future automation is added. Store any host/registry credentials there as environment secrets (for example `STAGING_HOST`, `STAGING_SSH_USER`, `STAGING_SSH_KEY`, and a read-only `GHCR_READ_TOKEN`); none are used by the current publish-only workflow. Store DB password and JWT secret in the host's secret manager or a restricted, untracked `.env`. **Do not commit or paste them into workflow files.** Use URL-safe random DB passwords because the Compose connection URL interpolates them.

Copy `.env.example` to ignored `.env` on the staging host and replace every placeholder. Set both `BACKEND_IMAGE` and `MIGRATION_IMAGE` to the **same reviewed immutable `sha-<full commit>` GHCR tag** for a new release. Confirm the image came from a successful trusted `Backend CI` run; a `vX.Y.Z` tag may be used only after verifying it resolves to the intended SHA.

From this directory on the approved host:

```bash
docker login ghcr.io
docker compose --env-file .env -f compose.yml config --quiet
docker compose --env-file .env -f compose.yml pull
# Take and verify a custom-format pg_dump backup of the dedicated staging DB.
# Review every pending migration SQL before the next command; stop on data loss.
docker compose --env-file .env -f compose.yml up -d
docker compose --env-file .env -f compose.yml ps
docker compose --env-file .env -f compose.yml logs migrate --tail 50
curl --fail http://127.0.0.1:3003/api/v1/health
```

Then verify authenticated synthetic Appointment, Queue and Clinical API flows through the approved HTTPS staging URL and confirm a synthetic record survives an ordinary container restart. `/health` checks the API process; also verify the DB service health and a database-backed API query. Do not seed real patient data. Never use `docker compose down -v` or Prisma reset.

## Rollback

Keep the previous known-good `sha-<full commit>` image and the pre-migration DB backup. **Migrations are forward-only:** do not reverse, edit or reset a previously applied migration. Before binary rollback, verify the previous application version is compatible with the current staging schema. If compatible, keep `MIGRATION_IMAGE` at the latest reviewed version, change only `BACKEND_IMAGE` to the previous SHA, run `docker compose --env-file .env -f compose.yml up -d --no-build`, then verify health and synthetic API flows. If schema compatibility is uncertain, stop and prepare a forward fix; restore a backup only into a separately approved recovery database as part of a reviewed recovery procedure. No rollback has been performed by this task.
