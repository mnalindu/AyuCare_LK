# Staging deployment preparation (not deployed)

This directory is a **template** for an approved staging host; no staging infrastructure or remote credentials are configured in this repository. It uses a dedicated `ayucare_staging` PostgreSQL database and named volume, with no host database port. The backend binds to loopback port 3003 and the frontend to loopback port 3004 by default; expose them only through an approved HTTPS reverse proxy. The browser uses frontend same-origin `/api/*` routes; the frontend container reaches the backend at `http://backend:3001/api/v1`. Never connect it to a laptop database or publish its PostgreSQL port.

Before any deployment, approve the staging host, GHCR package access and network/TLS configuration. Create a GitHub `staging` Environment with required reviewers if future automation is added. Store any host/registry credentials there as environment secrets (for example `STAGING_HOST`, `STAGING_SSH_USER`, `STAGING_SSH_KEY`, and a read-only `GHCR_READ_TOKEN`); none are used by the current publish-only workflow. Store DB password and JWT secret in the host's secret manager or a restricted, untracked `.env`. **Do not commit or paste them into workflow files.** Use URL-safe random DB passwords because the Compose connection URL interpolates them.

Copy `.env.example` to ignored `.env` on the staging host and replace every placeholder. Set `BACKEND_IMAGE`, `MIGRATION_IMAGE`, and `FRONTEND_IMAGE` to the **same reviewed immutable `sha-<full commit>` GHCR tag** for a new release. Confirm both images came from a successful trusted `Full-stack CI` run; a `vX.Y.Z` tag may be used only after verifying it resolves to the intended SHA. Set `STAGING_FRONTEND_ORIGINS` to the exact public HTTPS frontend origin and serve the frontend through HTTPS so its Secure session cookie works. The reverse proxy must preserve the public `Host` header for the BFF origin check. Do not expose the internal `backend:3001` address to browsers.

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
curl --fail http://127.0.0.1:3004/login
```

Then verify authenticated synthetic Appointment, Queue and Clinical flows through the approved HTTPS frontend URL and confirm a synthetic record survives an ordinary container restart. Check that the database, backend, and frontend report healthy in `docker compose ps`; `/health` and `/login` are process checks, so also verify a database-backed authenticated API query. If any check fails, stop the rollout and follow the rollback plan. Do not seed real patient data. Never use `docker compose down -v` or Prisma reset.

## Rollback

Keep the previous known-good backend **and frontend** `sha-<full commit>` images and the pre-migration DB backup. **Migrations are forward-only:** do not reverse, edit or reset a previously applied migration. Before binary rollback, verify the previous backend version is compatible with the current staging schema and its matching frontend version. If compatible, keep `MIGRATION_IMAGE` at the latest reviewed version, change `BACKEND_IMAGE` and `FRONTEND_IMAGE` together to the previous SHA, run `docker compose --env-file .env -f compose.yml up -d --no-build`, then verify DB/backend/frontend health and synthetic BFF/API flows. If schema compatibility is uncertain, stop and prepare a forward fix; restore a backup only into a separately approved recovery database as part of a reviewed recovery procedure. No rollback has been performed by this task.
