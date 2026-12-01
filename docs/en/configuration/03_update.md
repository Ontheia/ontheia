# Applying Updates

Ontheia is managed via Git. Updates can be applied at any time — the `update.sh` script handles all steps automatically.

## Prerequisites

- Ontheia was installed via `git clone`
- `git`, `docker`, `docker compose` are available
- Sufficient free disk space for a DB backup (recommended: min. 2 GB)

---

## Automatic Update (recommended)

```bash
bash scripts/update.sh
```

Updates follow the published releases. The script switches the checkout to the tag of the latest release and pulls the matching prebuilt images from the GitHub Container Registry. It performs the following steps:

| Step | Description |
|---|---|
| 1. Version check | Read the current version from the `VERSION` file, look up the latest release on GitHub |
| 2. Confirmation | Shows the new version and asks for confirmation |
| 3. Pre-check | Stops if files in the checkout were changed locally and lists them (see below) |
| 4. Backup | Automatic DB backup + backup of `sources/` in `./backups/` |
| 5. Release switch | `git checkout vX.Y.Z`; the rest runs with the new version's script |
| 6. Env migration | Adds new environment variables to `.env` and sets `ONTHEIA_VERSION` |
| 7. Images | `docker compose pull`, or `docker compose build` for local builds (`COMPOSE_FILE` with `docker-compose.build.yml`); before the stop, so the services keep running meanwhile |
| 8. `docker compose down` | Stop all services |
| 9. Migrations | `docker compose up -d db migrator` + `docker compose wait migrator` |
| 10. Start | `docker compose up -d` |
| 11. Bundled skills | Registers newly bundled skills and assigns them to their default agent (idempotent; if the default agent was removed, the skill is registered without an assignment) |
| 12. Health check | Waits for API `/health` + WebUI availability |
| 13. Result | Shows old and new version and URLs |

**Language support:** The script asks for the preferred language (EN/DE) at the start.

**Specific version:** `ONTHEIA_RELEASE_TAG=v0.11.0 bash scripts/update.sh` switches to that release instead of the latest.

### State of the Checkout

After an update, the checkout stands directly on the release tag. `git status` then shows `HEAD detached at vX.Y.Z`. This is the normal state and names the installed version.

- **No manual `git pull`.** On a tag it fails on purpose: code, migrations and images must belong to the same version.
- **Local changes:** The update stops before changing anything if files from the repository were modified. Save (`git stash`) or discard (`git checkout -- <file>`) the changes, then start it again. Own settings belong in `.env` (values such as ports) or in `docker-compose.override.yml` (extra mounts, networks, services); neither file is part of the repository.
- **Ports:** Installations before 0.11 wrote custom ports directly into `docker-compose.yml`. The update moves the ports of the running containers into `.env` (`ONTHEIA_API_PORT`, `ONTHEIA_WEB_PORT`) and restores `docker-compose.yml` if the ports were its only change.
- **Own commits** in the checkout no longer belong to a branch after the switch and can only be found via `git reflog`. To customize Ontheia, work in a fork.

---

## Manual Update

If you prefer not to use the script (example for version `0.11.0`):

```bash
# 1. Create a backup
docker exec ontheia-db pg_dump -U postgres ontheia > backup-$(date +%Y%m%d).sql

# 2. Switch to the release
git fetch --tags
git checkout v0.11.0

# 3. Set the version in .env (ONTHEIA_VERSION=0.11.0) and pull the images
docker compose pull host webui     # local build: docker compose build host webui

# 4. Stop services
docker compose down

# 5. Run database migrations
docker compose up -d db migrator
docker compose wait migrator

# 6. Start all services
docker compose up -d
```

---

## Downgrade / Rollback

If an update causes problems:

```bash
# Switch to the previous release
git checkout v0.10.2

# Set ONTHEIA_VERSION in .env to the old version, then:
docker compose pull host webui
docker compose up -d

# Note: Database migrations cannot be rolled back automatically.
# For database issues: restore a backup from ./backups/
# (see /en/configuration/02_backup_and_restore/)
```

---

## Version Information

The current version is stored in the `VERSION` file in the project directory:

```bash
cat VERSION
```

The version is also available programmatically via the Admin API:

```bash
curl -s -H "Cookie: session=<TOKEN>" http://localhost:8080/api/admin/system/status | jq .version
```

---

## Notes

- **Downtime:** All services are briefly unavailable during the update (typically 30–120 seconds).
- **Data migration:** Flyway migrations run automatically and are forward-compatible. Existing data is preserved.
- **Configuration:** New environment variables are documented in `.env.example`. After an update, compare `.env` with `.env.example` and add any new variables:
  ```bash
  diff .env.example .env
  ```
- **Production:** Always update outside of peak usage times and manually create a backup beforehand.
