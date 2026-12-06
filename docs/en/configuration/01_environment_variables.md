# Environment Variables (.env)

The entire configuration of the Ontheia platform is done via environment variables. These are loaded when the Docker containers (or the local Node.js process) are started.

## 1. Basic Configuration

| Variable | Description | Default |
| :--- | :--- | :--- |
| `APP_ENV` | Environment type (`development` or `production`). | `development` |
| `PORT` | Port on which the host service listens. | `8080` |
| `LOG_LEVEL` | Logging detail level (`debug`, `info`, `warn`, `error`). | `info` |
| `APP_TIMEZONE` | Global process timezone (e.g., `Europe/Berlin`, `UTC`). Used for cron scheduling and date formatting. | `Europe/Berlin` |
| `PINO_PRETTY` | If `true`: Colorized, readable log output. For development only. | — |
| `LOG_FILE` | Path to the rotating log file. | `<cwd>/host_server.log` |
| `LOG_MAX_BYTES` | Maximum log file size in bytes before rotation. | `10485760` (10 MB) |
| `LOG_MAX_FILES` | Number of rotated log files to keep. | `5` |

## 2. Database (PostgreSQL)

Ontheia uses PostgreSQL with the `pgvector` extension.

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | Full connection string for the host service. **Important:** Must use a restricted user (see Section 9). |
| `FLYWAY_URL` | JDBC URL for database migrations. |
| `FLYWAY_USER` | Username for migrations (must be superuser `postgres`). |
| `FLYWAY_PASSWORD` | Password for the superuser. |

## 3. Security & Network (CORS / CSP)

These variables control API access and browser security.

| Variable | Description |
| :--- | :--- |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed domains/IPs for CORS. Supports wildcards (e.g., `http://192.168.1.*`). |
| `METRICS_TOKEN` | Bearer token required to scrape `/metrics`. Generated on a fresh installation; if empty, the endpoint stays open and the host logs a warning at startup. See [Metrics](/en/observability/02_metrics/). |

## 4. MCP Orchestrator (Docker)

| Variable | Description |
| :--- | :--- |
| `ROOTLESS_DOCKER_HOST` | Path to the Rootless user's Docker socket. |
| `DOCKER_NETWORK` | Name of the Docker network for MCP containers. Default: `ontheia-net`. |
| `DOCKER_BIN` | Path to the Docker binary. Default: `docker`. |
| `ALLOWLIST_IMAGES_PATH` | Overrides the path to the allowed Docker images file. |
| `ALLOWLIST_URLS_PATH` | Overrides the path to the URL allowlist for remote MCP servers. |
| `ALLOWLIST_PACKAGES_NPM_PATH` | Overrides the path to the npm package allowlist. |
| `ALLOWLIST_PACKAGES_PYPI_PATH` | Overrides the path to the PyPI package allowlist. |
| `ALLOWLIST_PACKAGES_BUN_PATH` | Overrides the path to the Bun package allowlist. |
| `ORCHESTRATOR_HARDENING_PATH` | Overrides the path to the hardening configuration (JSON). |
| `MCP_INSTALL_TIMEOUT_MS` | Time limit of the installation before an MCP server starts (package or image download, ms). Default `900000` (15 minutes). |
| `MCP_CLIENT_CONNECT_TIMEOUT_MS` | How long the host waits for an MCP server to come up, including a first `npx`/`uvx` download (ms). Default `300000` (5 minutes). |
| `ALLOWLIST_CLI_COMMANDS_PATH` | Path to the cli-tools command allowlist (`allowlist.cli-commands`). Format per line: `command: description` or just `command`. Default: `config/allowlist.cli-commands` relative to `cli_server.py`. |
| `COMMAND_TIMEOUT` | Timeout in seconds for individual shell commands executed by the cli-tools server. Default: `30`. |

## 5. Skills

| Variable | Description | Default |
| :--- | :--- | :--- |
| `SKILLS_BASE_DIR` | Base directory for skill files inside the container. The ScanService scans `<SKILLS_BASE_DIR>/global/` and `<SKILLS_BASE_DIR>/user/` on startup. | `/app/host/sources/skills` |
| `FILES_SKILL_ROOTS` | Colon-separated directories the bundled files skill may access. Supports a `{user}` placeholder (per-user isolation, resolved from the requesting user's email — see the skill's Admin Guide in its `SKILL.md`). The email local part (before the `@`) is unique instance-wide so two accounts can never share a directory. Paths must be reachable inside the host container. | `/tmp` (skill); `.env.example` presets `/data/files/{user}` |
| `FILES_SKILL_MAX_READ` | Character cap per read operation of the files skill (pagination via `--offset`). | `15000` |
| `FILES_SKILL_MAX_SEARCH_RESULTS` | Result cap for files-skill searches. | `50` |
| `FILES_SKILL_MAX_CONTENT_SCAN_MB` | Per-file size cap (MB) for content search in the files skill. | `2` |

The host directory `sources/skills/` is mounted into the container at `/app/host/sources/skills` via the volume binding `./sources:/app/host/sources` in `docker-compose.yml`. The files skill's default root `/data/files` is mounted from `./data/files`.

## 6. AI Services & Agents

| Variable | Description |
| :--- | :--- |
| `OPENAI_API_KEY` | Global API key (if not configured via UI). |
| `ANTHROPIC_API_KEY` | Global API key for Anthropic. |
| `XAI_API_KEY` | Global API key for xAI (Grok). |
| `PROMPT_OPTIMIZER_CHAIN_ID` | UUID of the chain used for prompt optimization. The WebUI gets it from the host and offers `/optimize` only when it is set. |
| `EMBEDDING_CONFIG_PATH` | Path to the embedding configuration file (`embedding.config.json`). **Optional:** The database configuration (Administration → AI Provider → Embedding tab) takes precedence. This file is only used as a fallback. |
| `MAX_PROMPT_TOKENS` | Maximum allowed prompt tokens per LLM request. If a response reports a larger prompt, the run is aborted immediately with an error to prevent context explosion loops (e.g. caused by large binary files accidentally loaded into the conversation history). Default: `200000`. |

## 7. Initial Setup (Bootstrap)

These variables are used by the `setup.sh` script to create the initial administrator account.

| Variable | Description |
| :--- | :--- |
| `ADMIN_EMAIL` | Email address of the initial administrator. |
| `ADMIN_PASSWORD` | Password for the initial administrator. |
| `ADMIN_FNAME` | First name of the administrator (for personalization). |
| `ADMIN_LOCALE` | Default language (`de-DE` or `en-US`). |

## 8. Frontend (WebUI)

The WebUI reads its settings when its container starts. The container writes them to `/config.js`, which the browser loads before the application. After a change, restarting the WebUI is enough (`docker compose up -d --force-recreate webui`); no rebuild is needed.

| Variable | Description |
| :--- | :--- |
| `VITE_HOST_API_URL` | The URL where the browser reaches the host service (e.g., `http://192.168.1.10:8080`). The `VITE_` name is kept so existing `.env` files keep working. |

`VITE_PROMPT_OPTIMIZER_CHAIN_ID` is no longer needed: the WebUI gets the chain from the host (`PROMPT_OPTIMIZER_CHAIN_ID`). If it is still in `.env`, it is ignored.

## 9. Security & Tenant Separation (RLS)

To guarantee the isolation of user data (Row Level Security), the following rules apply:

### Restricted Database User
The application **must not** be connected to the database as superuser (`postgres`), as PostgreSQL ignores RLS rules for superusers by default.
- Use the user `ontheia_app` in `DATABASE_URL`.
- The password is set via migration `V41`.

### Strict Privacy
Since migration `V45`, a strict privacy policy applies:
- **Chats:** Even administrators **cannot** see the private chats of other users.
- **Memory:** Administrators can only manage memory namespaces if the user has explicitly allowed this in their profile settings ("Admin may manage my memory namespaces").

### Docker Compose Warning
Avoid exporting `DATABASE_URL` as an environment variable in your shell. Docker Compose prefers shell variables over the `.env` file, which can lead to the container accidentally starting with incorrect credentials (e.g., `localhost` instead of `db`).

## 10. Images and Local Builds

By default, host and WebUI run from prebuilt images on the GitHub Container Registry (`ghcr.io/ontheia/ontheia-host`, `ghcr.io/ontheia/ontheia-webui`).

| Variable | Description | Default |
| :--- | :--- | :--- |
| `ONTHEIA_VERSION` | Image version, e.g. `0.11.0`. Must match the checkout, since migrations and the Compose file come from the repository. The installer and `update.sh` set it. | `latest` |
| `ONTHEIA_API_PORT` | Port on which the host API is reachable on the machine. When changing it, update `VITE_HOST_API_URL` and `ALLOWED_ORIGINS` too. | `8080` |
| `ONTHEIA_WEB_PORT` | Port on which the WebUI is reachable on the machine. | `5173` |
| `COMPOSE_FILE` | A Docker Compose variable. With `docker-compose.yml:docker-compose.build.yml`, host and WebUI are built locally instead of pulled, e.g. for development, forks or machines without access to `ghcr.io`. If there is a `docker-compose.override.yml`, append it: with `COMPOSE_FILE` set, Compose no longer loads it on its own. | — |

---

### Example for a Local Network (Production)
```bash
APP_ENV=production
ALLOWED_ORIGINS=http://192.168.1.*,http://localhost:5173
VITE_HOST_API_URL=http://192.168.1.10:8080

# Administrator
ADMIN_EMAIL=admin@ontheia.local
ADMIN_FNAME=Alex
ADMIN_LOCALE=de-DE

# Secure App-User for RLS
DATABASE_URL=postgresql://ontheia_app:ontheia_app_pwd_123@db:5432/ontheia

# Superuser only for Flyway migrations
FLYWAY_URL=jdbc:postgresql://db:5432/ontheia
FLYWAY_USER=postgres
FLYWAY_PASSWORD=postgres
```
