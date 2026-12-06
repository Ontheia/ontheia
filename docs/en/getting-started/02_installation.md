---
title: Installation
description: Install Ontheia with Docker on your server.
---

Ontheia runs as a Docker stack.

## Requirements

| Requirement | Minimum | Notes |
|---|---|---|
| **OS** | Linux / macOS | Windows via WSL2 |
| **Docker** | 24+ | Rootless mode recommended |
| **Docker Compose** | v2 (plugin) | `docker compose` (not `docker-compose`) |
| **RAM** | 2 GB | 4 GB recommended |
| **Disk** | 5 GB free | 10 GB recommended |
| **Ports** | 8080, 5173 | Configurable |
| **openssl** | any | For secret generation (`apt install openssl`) |
| **curl** | any | For health checks |
| **jq** | any | For JSON parsing (`apt install jq`) |
| **Terminal** | interactive | The installer asks for language, license and admin account |

To chat you need at least one model: an API key for a cloud provider, or a local Ollama instance.

> **An interactive terminal is required.** The installer reads its input from `/dev/tty`, which is why it also works behind `curl … | bash`, where standard input is already taken. Without a real terminal — in a CI pipeline, or over `ssh` without `-t` — it stops immediately with a notice instead of leaving a half-configured installation behind. Over SSH, use `ssh -t`.

## Quick Start (recommended)

The install script handles `.env` creation, secret generation, pulling the prebuilt images, database migrations, and bootstraps the first admin account. One command — it downloads Ontheia to `~/ontheia` and starts the interactive installer:

```bash
curl -fsSL https://get.ontheia.ai | bash
```

Prefer to inspect the script first? Clone and run it from the repository:

```bash
git clone https://github.com/Ontheia/ontheia.git
cd ontheia
bash scripts/install.sh
```

The installer switches the checkout to the latest release and pulls its images from the GitHub Container Registry (`ghcr.io/ontheia/…`, for `amd64` and `arm64`).

**Build locally instead of pulling:** with `--build`, e.g. for development, forks or machines without access to `ghcr.io`. The installer then stays on the existing checkout and adds `COMPOSE_FILE` with `docker-compose.build.yml` to `.env`, so later updates build locally too:

```bash
bash scripts/install.sh --build
curl -fsSL https://get.ontheia.ai | bash -s -- --build
```

## Manual Setup

Without the installer you set up `.env` yourself and create the first admin account with a command of its own.

```bash
git clone https://github.com/Ontheia/ontheia.git
cd ontheia
git checkout v0.12.4    # latest release, see https://github.com/Ontheia/ontheia/releases
cp .env.example .env
```

Adjust in `.env`:

| Variable | Value |
|---|---|
| `ONTHEIA_VERSION` | The checked-out version without the `v`, here `0.12.4` |
| `FLYWAY_PASSWORD` | A password of your own, e.g. from `openssl rand -hex 16` |
| `ONTHEIA_APP_PASSWORD` | A password of your own, generated the same way |
| `DATABASE_URL` | The app password again, in place of `CHANGE_ME` |
| `ROOTLESS_DOCKER_HOST`, `DOCKER_SOCKET_PATH` | Replace `1000` with your own UID (`id -u`) |
| `NVM_DIR` | Path of your NVM directory, if you have one |
| `ADMIN_EMAIL` | Email address of the first admin |
| `ADMIN_PASSWORD` | Uncomment the line and set a password, for the next step only |

If you use ports other than 8080 and 5173, also adjust `ONTHEIA_API_PORT`, `ONTHEIA_WEB_PORT`, `VITE_HOST_API_URL` and `ALLOWED_ORIGINS`.

Start the stack and create the admin account with the starter agents:

```bash
docker compose up -d
docker compose run --rm host node dist/scripts/bootstrap.js
```

Then remove the `ADMIN_PASSWORD` line from `.env` again. The password stays valid; it is just no longer needed. API keys for AI providers are entered in the interface after signing in.

## Open Ontheia

Visit [http://localhost:5173](http://localhost:5173) in your browser.

## What Runs on Your Server

After `docker compose up -d`, this is the picture:

```mermaid
flowchart TB
    subgraph server["🔒 Your server"]
        subgraph compose["docker compose"]
            WEB["ontheia-webui<br/>React · :5173"]
            HOST["ontheia-host<br/>Node/Fastify · :8080"]
            DB[("ontheia-db<br/>PostgreSQL + pgvector")]
            MIG["ontheia-migrator<br/>Flyway · runs once"]
        end
        MCP["MCP tool containers<br/>started on demand · image allowlist"]
        OLLAMA["Ollama<br/>local models"]
    end
    WEB --> HOST
    HOST --> DB
    MIG -.->|migrations at startup| DB
    HOST -->|Docker socket| MCP
    HOST --> OLLAMA
    HOST -.->|prompts with context| PROV["Cloud AI providers<br/>Claude · GPT · Gemini · Grok"]
    MCP -.->|depending on the tool| EXT["External services<br/>web search · mail · APIs"]
```

Three things that can look wrong at a first `docker compose ps`:

- **The migrator exits.** It brings the database schema up to date at startup and is then finished — four services in the compose file, three running containers. That is the normal state, not a failure.
- **MCP tools run in containers of their own**, started by the host when needed. For this the Docker socket is mounted into the host. The `:ro` flag in the compose file only protects the socket file, not the Docker API: the host can start and stop containers, and so can anyone who takes over the host. Every image is checked against `config/allowlist.images`. Tools that run as a package (`uvx`, `npx`) start inside the host container instead and have no isolation of their own.
- **What leaves the box depends on your setup.** Chats, memory, skills and schedules are stored on your server. Prompts with their context (chat history, memory hits, file excerpts) go to the provider you entered yourself; with Ollama, that disappears. On top of that comes whatever the configured tools reach themselves, such as a web search, and push notifications via ntfy if you set them up. The only calls coming in are those to webhook triggers you create.

## Uninstall

`scripts/uninstall.sh` is the counterpart to the installer — it removes the entire stack: containers, volumes (including the database), images, the install directory, and the `/tmp` placeholder mounts the installer created. It only touches project-scoped Docker objects — no global `docker system prune`. Directories the stack merely mounts are never touched: `~/.claude`, `~/.gemini`, and the NVM directory.

```bash
cd ~/ontheia
bash scripts/uninstall.sh              # interactive — asks for confirmation
```

The confirmation lists exactly what is deleted — the database with all users, chats and memory vectors, all data under `sources/` (recipes, documents, your own skills), and `.env` including your API keys. For a backup first:

```bash
tar czf ~/ontheia-backup.tgz -C ~ ontheia
```

Two modes for special cases:

| Flag | Effect |
|---|---|
| `--keep-data` | Stop the stack, keep everything: volumes (database), `.env`, `sources/`. A later run of `install.sh` picks up where it left off — or restart directly with `docker compose up -d`. |
| `--yes` | No confirmation prompt — for scripted runs. The language is then taken from `$LANG`. |
