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

At least one AI provider API key is required (e.g. Anthropic, OpenAI, or a local Ollama instance).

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

```bash
git clone https://github.com/Ontheia/ontheia.git
cd ontheia
git checkout v0.11.0    # latest release, see https://github.com/Ontheia/ontheia/releases
cp .env.example .env
# Edit .env — set FLYWAY_PASSWORD, ONTHEIA_APP_PASSWORD, ADMIN_EMAIL,
# ONTHEIA_VERSION=0.11.0
docker compose up -d
```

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
    HOST -->|Docker socket, read-only| MCP
    HOST --> OLLAMA
    HOST -.->|inference only| PROV["Cloud AI providers<br/>Claude · GPT · Gemini · Grok"]
```

Three things that can look wrong at a first `docker compose ps`:

- **The migrator exits.** It brings the database schema up to date at startup and is then finished — four services in the compose file, three running containers. That is the normal state, not a failure.
- **MCP tools run in containers of their own**, started by the host when needed. The Docker socket is mounted **read-only** for this, and every image is checked against `config/allowlist.images`. Tools that run as a `stdio` process (`uvx`, `npx`) start inside the host container instead.
- **Only one arrow leaves the box.** Chats, memory, skills, schedules and tool connections stay on your server; the only outbound call is the one to the language model — and only to the provider you entered yourself. With Ollama, even that one disappears.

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
