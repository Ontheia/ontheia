# Ontheia — the self-hosted AI agent platform

**Your Data. Your AI. Your Rules.**

Every time AI work runs on someone else's infrastructure, you give up more than privacy. You give up control over data, tools, workflows, and the rules that govern how work gets done.

**Ontheia** gives them back. It is open source, and it keeps AI capable and connected — within boundaries you set.

Most AI setups stay fragmented: separate chats, tools, scripts, and automations with no shared memory, no continuity, and no operational boundaries. Ontheia brings specialized agents, tools, memory, scheduling, and delegation into one governed work context — on your own infrastructure.

→ **[ontheia.ai](https://ontheia.ai)** · [Documentation](https://docs.ontheia.ai) · [Blog](https://ontheia.ai/blog)

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](./LICENSE)
[![License: Commercial](https://img.shields.io/badge/License-Commercial-green.svg)](./LICENSE-COMMERCIAL.md)
![Release](https://img.shields.io/github/v/release/Ontheia/ontheia)
![Self-hosted](https://img.shields.io/badge/self--hosted-yes-brightgreen)
![Docker](https://img.shields.io/badge/docker-ready-blue?logo=docker)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-336791?logo=postgresql)

---

## At a glance

- 🖥️ **Self-hosted** — Runs on your own infrastructure. Installs in ~5 minutes from prebuilt images.
- 🔌 **Multi-provider** — No lock-in. Claude, GPT, Grok, Gemini, Ollama — you choose the model.
- 👥 **Multi-user** — Roles, teams and projects; PostgreSQL Row Level Security keeps users apart.
- 🔗 **MCP-native** — Built on the open Model Context Protocol — connect agents to any external tool.
- 🧩 **Skills** — Knowledge and workflows as reusable modules — define once, use from any agent.
- ⏰ **Cron automation** — One-time or recurring jobs — set up via form or directly in chat.
- 🪝 **Webhook triggers** — Mail, documents, sensors: any system can start an agent via webhook.
- 📥 **Inbox** — Results, errors and pending approvals of unattended runs — decide from anywhere.
- ⚙️ **Workflow engine** — Multi-step agent pipelines with branches, loops, parallel steps and retries.
- 🧠 **Long-term memory** — Built-in RAG with pgvector. Agents remember and access your knowledge base.
- 🤝 **Agent-to-agent** — Agents delegate subtasks to specialized agents and collect the results.
- 🛡️ **GDPR by design** — With a local model via Ollama, no data ever leaves your server.

---

## See it in action

https://github.com/user-attachments/assets/a146a210-07b1-4d11-af2c-e158d0d6a6b0

*A support request arrives by webhook. The agent checks the order and the return policy, drafts a reply, and waits for approval on the phone before the email goes out. Acme Bikes is fictional; 1:33, no sound.*

---

## More than the sum of its parts

No single feature is the point. The shift comes from combining them.

An agent in Ontheia can break a request into subtasks and hand them to other specialized agents — each with its own tools, memory, and skills. They coordinate, remember across sessions, and act on their own schedule. A fresh install ships with two agents to start from: the **Ontheia Guide** walks you through setup, and a **Personal Assistant** is ready to work.

This isn't a chat UI with plugins, prompt-based automation, or a bare agent runtime — it's an operational layer for sovereign AI work: agents that use your tools, retain context, coordinate capabilities, and operate over time, all inside one system you control.

---

## What's inside

- **Specialized capabilities** — use agents and Agent Skills instead of one generic assistant. Skills are reusable modules based on the open Agent Skills standard, and the built-in **skill-creator** can build and test new ones directly in chat.
- **Delegation & coordination** — hand work off across specialists with the `delegate-to-agent` tool, either autonomously or as declarative Chain steps.
- **Tools & external systems** — Ontheia is **MCP-native**, so agents can connect to tools and services over an open standard instead of proprietary integrations. New MCP servers are checked against allowlists: Docker images, and npm or PyPI packages.
- **Persistent memory you can govern** — built-in RAG with **pgvector**, isolated by user and namespace. Entries are filed by the kind of memory they are: **episodic**, **semantic**, **procedural**, **working**, **document**. That is what makes memory governable rather than merely searchable.
- **Workflows** — build multi-step pipelines in the **Chain Designer**: LLM and tool steps, branches, loops, parallel runs and retries.
- **Diagrams in chat** — the agent writes Mermaid, the chat renders it live: flowcharts, sequence, class, ER, Gantt, state, mind maps, and more (12+ types). No render server, no export detour — a built-in skill keeps the syntax and layout clean.
- **Files as artifacts, not walls of text** — when an agent reads or writes a file, a card appears; one click opens it in a side panel with edit/preview, conflict-safe saving, and a built-in PDF and image viewer. Every code block in an answer carries a pencil: revise it in the panel and save it as a file. The agent stops repeating file contents in its answers and quotes only what it discusses — which also saves a substantial number of tokens.
- **Chats you find again** — a full-text search across all your chats jumps straight to the message; new chats get a short title from the first answer. A "/" menu in the composer puts prompt templates, prompt improvement and chat actions one keystroke away.
- **Scheduling** — run recurring or one-time jobs automatically, including jobs that resume an existing chat where it left off.
- **Webhook triggers** — any system that can send an HTTP request can start an agent or a chain: a mail watcher, a document system, a sensor, a monitoring tool. Each trigger has its own address and token, a rate limit and its own approval setting, and calls that arrive during a run wait in a queue. The received JSON reaches the agent through placeholders and is marked as data, not as instructions. Chats created by a trigger can be filed under a project, so a busy trigger does not flood the chat list.
- **Inbox for unattended work** — runs nobody is watching, from triggers and schedules, report here: results, errors, and tool calls waiting for approval. Approve once, for the whole run, or deny — at the desk, or on the phone with a push notification via ntfy. Nothing that needs a decision happens without you, which is what makes it safe to let outside events drive agents. A run that reaches its tool-call or time limit still delivers what it has done and what is left open, instead of failing silently.
- **Vendor-agnostic** — Claude, GPT, Gemini, Grok, Ollama, or any OpenAI-compatible model. Switch providers without rewriting agents.
- **Reasoning models, made visible** — Ontheia speaks both reasoning paths: OpenAI's Responses API, so reasoning and function tools work together where chat completions no longer allows it, and Anthropic's extended thinking. Effort is configurable per model, thinking survives across tool iterations, and a dedicated **Reasoning tab** in the trace panel shows what the model actually thought — not just what it answered.
- **Safe file handling** — a built-in `files` skill lets agents search, read, write, edit and move files safely: writes never clobber (recoverable trash), edits need an exact match, and concurrent changes are caught by content hash. No config needed.
- **Governance & control** — self-hosted, and with a local model via Ollama no data ever leaves your server. Role-based access enforced with PostgreSQL Row Level Security; you decide *per agent* which model can access which data. In multi-user setups, per-user file access is enforced server-side — one user's agents can't reach another's files.

---

## How it works

```mermaid
flowchart TB
    subgraph infra["🔒 Your Infrastructure"]
        UI[WebUI / Chat] --> A1[Agent]
        TRG[Triggers] --> A1
        SCH[Scheduler] --> A1
        TRG --> CE[Chain Engine]
        SCH --> CE
        CE --> A1
        A1 -->|results · approvals| INBOX[Inbox]
        INBOX --- UI
        A1 --- SK[Skills]
        A1 --- MEM[Memory / RAG]
        MEM --- DB[(PostgreSQL + pgvector)]
        A1 -->|delegate-to-agent| A2[Sub-Agent]
        A1 --> TOOLS[MCP servers]
        A1 --> OLLAMA[Ollama<br/>local models]
    end
    A1 -.-> PROV[Cloud AI Providers<br/>Claude · GPT · Gemini · Grok]
    TOOLS -.-> SVC[External services<br/>web · mail · APIs]
    INBOX -.->|push via ntfy| PHONE[Your phone]
    EXT[Event Sources<br/>mail · documents · sensors] -->|webhook| TRG

    classDef external fill:#fff3cd,stroke:#d4a017,stroke-width:1px,color:#5c4400,font-weight:bold;
    class PROV,EXT,SVC,PHONE external;
```

Chat history, memory, skills, workflows, schedules, triggers and the inbox are stored inside your infrastructure. What crosses the boundary depends on what you set up: prompts with their context go to the model provider you choose (nothing, if you run a local model), MCP servers talk to external services such as web search or mail, webhooks come in to the triggers you create, and approval requests go out as push notifications.

---

## Screenshots

|  |  |
|---|---|
| ![Chat & agents](https://ontheia.ai/screenshots/ontheia_chat_en.png) | ![MCP tools](https://ontheia.ai/screenshots/ontheia_exa_en.png) |
| *What can I use Ontheia for?* | *Exa search → PDF summary → email — in one step.* |
| ![Flowchart from a prompt](https://ontheia.ai/screenshots/ontheia_flowchart_en.png) | ![Mind map from a prompt](https://ontheia.ai/screenshots/ontheia_mindmap_en.png) |
| *Describe a process — Ontheia renders it as a flowchart.* | *Turn a project brief into a structured mind map.* |

---

## Requirements

| Requirement | Minimum | Notes |
|---|---|---|
| **OS** | Linux / macOS | Windows via WSL2 |
| **Docker** | 24+ | Rootless mode recommended |
| **Docker Compose** | v2 (plugin) | `docker compose` (not `docker-compose`) |
| **RAM** | 2 GB | 4 GB recommended |
| **Disk** | 5 GB free | 10 GB recommended |
| **Ports** | 8080, 5173 | Configurable during setup |
| **openssl** | any | For secret generation (`apt install openssl`) |
| **curl** | any | For health checks |
| **jq** | any | For JSON parsing (`apt install jq`) |

The guided install takes about five minutes plus your answers, most of it pulling the images (about 4 GB on disk, including the PostgreSQL and Flyway images).

To chat you need at least one model: an API key for a cloud provider, or a local Ollama instance. Memory/RAG features additionally require an embedding model.

---

## Quick Start

**Guided setup** (recommended) — one command, configures everything interactively:

```bash
curl -fsSL https://get.ontheia.ai | bash
```

This downloads Ontheia to `~/ontheia` and runs the installer, which handles `.env` creation, secret generation, pulling the prebuilt images of the latest release, database migrations, and bootstraps the first admin account. Add `--build` to build the images locally instead.

Prefer to inspect the script first? Clone and run it from the repository:

```bash
git clone https://github.com/Ontheia/ontheia.git
cd ontheia
bash scripts/install.sh
```

**Manual setup:** without the installer you edit `.env` yourself (passwords, Docker socket, admin account). The [installation guide](https://docs.ontheia.ai/en/getting-started/02_installation) has the details.

**Open Ontheia:**

Visit [http://localhost:5173](http://localhost:5173) in your browser.

Full installation guide: [docs.ontheia.ai/en/getting-started/02_installation](https://docs.ontheia.ai/en/getting-started/02_installation)

**Update:**

`scripts/update.sh` switches to the latest release, pulls its images, applies database migrations, and brings the stack back up — in one step. Your data, configuration, and `.env` stay untouched:

```bash
bash scripts/update.sh
```

**Uninstall:**

Remove the entire stack — containers, volumes (including the database), images, and the install directory. `--keep-data` stops the stack but keeps volumes and configuration:

```bash
bash scripts/uninstall.sh               # interactive, asks for confirmation
bash scripts/uninstall.sh --keep-data   # stop everything, keep the data
```

---

## Documentation

Full documentation at **[docs.ontheia.ai](https://docs.ontheia.ai)**

| Topic | EN | DE |
|---|---|---|
| Introduction | [EN](https://docs.ontheia.ai/en/getting-started/01_introduction) | [DE](https://docs.ontheia.ai/de/getting-started/01_introduction) |
| Installation | [EN](https://docs.ontheia.ai/en/getting-started/02_installation) | [DE](https://docs.ontheia.ai/de/getting-started/02_installation) |
| Comparison with other tools | [EN](https://docs.ontheia.ai/en/getting-started/05_comparison) | [DE](https://docs.ontheia.ai/de/getting-started/05_comparison) |
| Environment variables | [EN](https://docs.ontheia.ai/en/configuration/01_environment_variables) | [DE](https://docs.ontheia.ai/de/configuration/01_environment_variables) |
| Agents | [EN](https://docs.ontheia.ai/en/admin/agents/01_concept) | [DE](https://docs.ontheia.ai/de/admin/agents/01_concept) |
| Agent Skills | [EN](https://docs.ontheia.ai/en/admin/skills/01_concept) | [DE](https://docs.ontheia.ai/de/admin/skills/01_concept) |
| Chain Engine | [EN](https://docs.ontheia.ai/en/admin/chains/01_concept) | [DE](https://docs.ontheia.ai/de/admin/chains/01_concept) |
| Memory / RAG | [EN](https://docs.ontheia.ai/en/admin/memory_audit/01_architecture) | [DE](https://docs.ontheia.ai/de/admin/memory_audit/01_architecture) |
| Security | [EN](https://docs.ontheia.ai/en/security/01_security_concept) | [DE](https://docs.ontheia.ai/de/security/01_security_concept) |
| Automation | [EN](https://docs.ontheia.ai/en/automation/01_overview) | [DE](https://docs.ontheia.ai/de/automation/01_overview) |
| API Reference | [EN](https://docs.ontheia.ai/en/api/01_api-ref) | [DE](https://docs.ontheia.ai/de/api/01_api-ref) |

---

## Stack

- **Backend:** Node.js / TypeScript (Fastify)
- **Frontend:** React, shadcn/ui, Tailwind CSS
- **Database:** PostgreSQL with pgvector extension
- **Containerization:** Docker, Docker Compose (rootless)
- **AI Protocols:** Anthropic Messages API, OpenAI-compatible API, MCP (Model Context Protocol)
- **REST API:** the entire feature set — chats, runs, agents, skills, memory, chains, automation, artifacts, admin — is exposed as a documented REST API with Bearer-token auth, so scripts and custom clients get everything the WebUI gets

---

## Roadmap

See [ROADMAP.md](./ROADMAP.md) for planned features across all horizons.

Community input is welcome — open an [issue](https://github.com/Ontheia/ontheia/issues) or start a [discussion](https://github.com/Ontheia/ontheia/discussions).

---

## Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch
3. Submit a pull request

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

Because Ontheia is dual-licensed, contributors sign a [Contributor License Agreement](./CLA.md); the CLA bot asks for it on your first pull request.

If Ontheia is useful to you, a ⭐ helps others find it.

---

## License

Ontheia is dual-licensed:

1. **Open Source:** [GNU Affero General Public License v3.0](./LICENSE) — free for any use, including commercial. If you modify Ontheia and make it available over a network, you must publish your changes under the same license.
2. **Commercial:** [Commercial License](./LICENSE-COMMERCIAL.md) — for organizations that need to use Ontheia without AGPL obligations (e.g. as part of a proprietary product or managed service). Contact us via [ontheia.ai](https://ontheia.ai) for inquiries.

---

## Contact

- Website: [ontheia.ai](https://ontheia.ai)
- GitHub Discussions: [github.com/Ontheia/ontheia/discussions](https://github.com/Ontheia/ontheia/discussions)
- Report a vulnerability: [SECURITY.md](./SECURITY.md)

---

© 2026 Ontheia · Open source under AGPL-3.0.
