# Ontheia Roadmap

This roadmap reflects our current thinking and priorities. Items are **planned, not promised** — scope and timing may shift based on community feedback and real-world usage.

Have an idea or want to discuss a feature? Open an [issue](https://github.com/Ontheia/ontheia/issues) or start a [discussion](https://github.com/Ontheia/ontheia/discussions).

---

## Current: v0.12.x — Push Notifications & Reliable MCP Startup

Unattended runs reach your phone, and MCP servers no longer time out while their packages download. Shipped with 0.12.5:

- **Session tokens stored as hashes** — the database keeps only the SHA-256 hash of a session token; reading `app.sessions` no longer lets anyone take over a session. Existing logins stay valid.
- **Logout ends the session on the server** — a logged-out token is rejected right away instead of staying valid for up to seven days.

Shipped with 0.12.4:

- **Self-registration off by default** — new and existing installations start with sign-up turned off; admins who want it turn it on under Administration → Users → System Access.

Shipped with 0.12.3:

- **Security fix: session check on four admin routes** — reading the MCP server configurations, the system settings and the provider list, and changing the system settings, now require a session as intended (an admin session except for the provider list).

Shipped with 0.12.2:

- **Hardening for Docker MCP servers on every installation** — read-only root file system, `/tmp` tmpfs, `cap-drop ALL`, `no-new-privileges` and resource limits are now built-in defaults; `config/orchestrator.hardening.json` only overrides them. A server's own options add to the hardening instead of replacing it.
- **Runs wait for the MCP auto-start** — after a restart, trigger calls are queued and due cron jobs wait until the auto-start servers are up. A run that still lacks one of its servers shows `mcp_server_unavailable` in its trace.

Shipped with 0.12.1:

- **Readable approvals** — tool arguments in the inbox, the composer and the sidebar are listed one by one, with the real line breaks of an email body instead of escaped JSON.
- **Tasks inherit the agent memory policy** — a new task no longer gets a policy of its own that silently replaced the agent's read namespaces. Migration V94 resets tasks that still carry that preset.

Shipped with 0.12.0:

- **Push notifications via ntfy** — when a schedule or a trigger writes to your inbox, Ontheia sends a short message through [ntfy](https://ntfy.sh); tapping it opens the inbox. The admin sets the ntfy server and the web UI address, each user subscribes to an own topic. Each schedule and trigger chooses which entries notify: approvals and errors by default, results on request. Messages carry the entry title and the tool name, never arguments or results.
- **MCP servers install before they start** — the host fetches the package (`npx`, `uvx`) or pulls a missing image (`docker run`) before connecting, with its own 15-minute limit and an "Installing" status in the admin list. It runs only for new or changed configurations and after a failed start, so a normal restart stays fast. `scripts/warmup-mcp.sh` is gone.
- **The connect timeout applies** — `MCP_CLIENT_CONNECT_TIMEOUT_MS` was cut to 60 seconds by the MCP SDK; it now holds, with a default of 5 minutes. Servers start four at a time instead of one after another.
- **"Restart needed"** — a running server whose saved configuration changed is marked in the admin list until it is restarted.

Shipped with 0.11.0:

- **Images on GHCR** — `ghcr.io/ontheia/ontheia-host` and `ontheia-webui`, built in CI for every release, for `linux/amd64` and `linux/arm64`, with a provenance attestation. A fresh install no longer depends on apt and npm mirrors during its build.
- **Updates follow releases** — the installer and `scripts/update.sh` switch the checkout to the latest published release and pull its images, instead of following `main` and building. Building locally stays one line in `.env` away (`docker-compose.build.yml`), or `--build` at install.
- **One web UI image for every installation** — the host address is read when the container starts, not baked in at build time; changing it needs a restart, not a rebuild. The optimizer chain comes from the host.
- **Ports in `.env`** — custom ports live in `ONTHEIA_API_PORT` and `ONTHEIA_WEB_PORT` instead of an edited `docker-compose.yml`, so updates apply cleanly. The update moves existing custom ports over by itself.

Shipped with 0.10.0:

- **Search the content of your chats** — Enter in the sidebar's search field searches every message of your chats, not only titles. Hits are grouped by chat with highlighted snippets; a click jumps to the message. Words match by their beginning, so "invoice" also finds "invoices".
- **Chats name themselves** — after the first answer of a new chat, the summarizer model gives it a short title in the chat's language, in the background. A title you set yourself is never overwritten; without a summarizer model the first message stays the title.
- **Commands with "/"** — a "/" in the composer opens a menu: insert a prompt template, improve the prompt, search within the chat, copy the last answer, rename the chat, start a new chat, show the trace. It works at the start of the input or after a space, and only the "/word" is consumed; a path like `/home/user` is still sent as typed.
- **Tidier chat view** — the search and trace icons above the chat and the optimizer icon in the composer are gone, their functions moved to the menu. Prompt templates are inserted at the cursor, and the command menu and the template popover share the look of the other menus.

Shipped with 0.9.0:

- **Trigger queue** — a webhook call that arrives while its trigger is running waits instead of being skipped or refused. Each trigger picks what happens: every call waits and runs in order (mail, orders), only the latest call waits (a wake-up for an agent that looks for its own work), or the call is skipped as before. Waiting calls survive a host restart, expire after 24 hours, and can be discarded from the event log.
- **Idempotency-Key** — a sender can mark a call with a key; a repeated call with the same key is not run twice, while a skipped or refused call can be retried
- **Chains keep their system prompt** — an llm step's system prompt reached the model only on the chat completions path; with the Responses and Anthropic runners it was lost
- **null reaches MCP tools that allow it** — a tool argument set to null is kept when the tool's schema allows null, so "remove the owner" works; other nulls are still dropped

Breaking changes in 0.9.0:

- **`prevent_overlap` is replaced by `overlap_mode`** — triggers return `overlap_mode` (`queue`, `coalesce`, `skip`). `prevent_overlap` is still accepted on input and mapped to `skip` or `queue`. Existing triggers keep skipping if they skipped; triggers that ran in parallel now queue.
- **The rate limit counts started runs** — calls that wait do not use it up; a call over the limit waits in queue mode instead of getting `429`.

Shipped with 0.8.0:

- **Webhook triggers** — any system that can send an HTTP request starts an agent or a chain: a mail watcher, a document system, a sensor. Each trigger has its own address and token, a rate limit and its own approval setting; the received JSON reaches the prompt through placeholders and is marked as data, not instructions. Admins can set up triggers for other users.
- **Inbox for unattended work** — runs from triggers and schedules report results and errors here, and a tool call can wait for approval: once, for the whole run, or denied. An unanswered approval counts as denied after a configurable time.
- **Runs end with an answer at their limits** — a run that reaches its tool-call cap or time limit gets one last request without tools and reports what is done and what is open, instead of stopping with nothing. Agents can carry their own tool-call cap, a single tool result is cut to a configurable length before it reaches the model, and the tool loop timeout set in the admin console now actually applies.
- **Tool errors recognised** — a tool result flagged as an error counts as a failed call in the trace and reaches the model as an error
- **Automation chats in projects** — the chats a trigger or job creates can be filed under a project; a job or trigger that continues a fixed chat now loads its history correctly
- **MCP servers show their current state** — a status line for a failed start or a server without tools, the recent starts, stops and failures, and an API that reports the same. The package check for `uvx` reads every option correctly and covers `--with` packages, and auto-start skips a rejected server instead of starting none.
- **cli-server 2.3.0** — the allowed commands are part of the tool definition, a command given with a path is refused, and errors name the allowed commands
- **Smaller things** — memory tools carry their upkeep rules in their descriptions, the sidebar chat limit applies per project and to the history separately, and the MCP server list shows which agents use a server

Breaking changes in 0.8.0:

- **`uvx` configurations are checked more strictly** — the main package is no longer confused with an option's value, and every `--with` package must be allowlisted too. A configuration that passed before only because the wrong argument was checked is now refused; on auto-start that server stays down and shows "Start failed" with the reason, the others start.
- **Run limits no longer end in an error** — a run at its tool-call cap or time limit completes with a closing answer and a `run_limit_reached` warning. Only when that answer fails does the run end with an error, now always `tool_call_limit_exceeded` or `tool_loop_timeout`; the codes `limit` and `timeout` are gone.
- **The tool loop timeout setting applies** — it was ignored and every run used 600 seconds. An installation that set another value gets that value now.
- **Tool errors are errors** — a tool result with `isError: true` is recorded with `status: error` instead of `success`.
- **cli-server refuses paths** — `execute` takes a command name only; `/bin/ls` is rejected.

Shipped with 0.7.0:

- **Server control behind sign-in** — starting, stopping and validating MCP servers is admin-only, the process list and tool approvals need a session, and an approval can only be answered by the owner of the run. The unused memory bridge routes, which accepted any caller, are gone.
- **Replace a model in one step** — when a successor model arrives, the admin console moves every agent, active chain and system setting from the old model to the new one, across providers if needed, with a preview to deselect individual places. Chains get a new version, so the previous one stays restorable.
- **Memory search pages** — the admin search is no longer capped at 50 hits; browsing pages by recency with an exact count, a text search ranks one fixed pool so pages never shift.
- **Platform refresh** — Node 26, MCP TypeScript SDK v2, Flyway 13 and ESLint 10, plus updated dependencies with no known vulnerabilities in production
- **Diagrams laid out with ELK** — Mermaid 12 with the ELK layout and the neo look; dense diagrams read with far fewer crossings
- **Current models on fresh installs** — the installer seeds GPT-6, Claude 5.5 and Grok 4.7
- **Updates no longer break open tabs** — a tab still holding the previous build reloads once instead of failing silently on PDF previews and diagrams

Breaking changes in 0.7.0:

- **Sign-in required for server and approval routes** — `POST /servers/start`, `/servers/stop/:name`, `/servers/stop-all` and `/servers/validate` are admin-only; `GET /servers/processes` and `POST /runs/:id/tool-approval` require a session. Scripts that called them without a token now get `401`.
- **Memory bridge routes removed** — `POST /mcp/tools/memory-search`, `-write`, `-delete` and `-update` answer `404`. Agents are unaffected: their memory tools run inside the host.
- **Diagrams look different** — Mermaid 12 lays out with ELK and draws in the neo look. A diagram can still request `layout: dagre` or `look: classic` in its frontmatter.

Shipped with 0.6.0:

- **Artifacts** — a file an agent reads or writes arrives as a card, not a wall of text; one click opens it in a side panel with edit/preview, conflict-safe saving and a built-in PDF viewer. Every code block in an answer carries a pencil, so a draft in chat becomes a file without leaving the conversation.
- **Memory with a lifecycle** — an entry stays unconfirmed until it holds up, a correction supersedes the earlier wording instead of erasing it, and a deletion follows through to whatever was derived from it. Entries also carry a class — episodic, semantic, procedural, working, document — and the date the fact applied, kept apart from the date it was stored.
- **Memory admin surface** — the console shows what an agent cannot see: deleted, expired and superseded entries, each with a way back. Confirming an entry is a click rather than a tool call, and minimum relevance and relative cutoff are editable per agent and task policy.
- **Namespace tree** — the namespace view is a hierarchy with per-level totals, a filter, and plain-text names for user and agent UUIDs, replacing the paged top-50 table
- **Undo for task prompts** — every save keeps the wording it replaced; the history under the context field shows, loads or restores an earlier version
- **Namespace patterns validated, not repaired** — a structurally broken pattern is refused on save and named, instead of being silently rewritten into something that matches nothing
- **Longer chats hold together** — the rolling summary follows a compaction contract: decisions, open commitments and uncertainties carry over unchanged instead of fading a little with every round

Breaking changes in 0.6.0:

- **Tool search reads `tool_read_namespaces` only** — the memory-search tool no longer falls back on `read_namespaces`, which now feeds automatic injection and nothing else. An agent whose namespaces are listed only under "Read" finds nothing by tool until they are added under "Tool-only read" — and nothing anywhere reports an error, so this is the one to check after updating.
- **`hit.score` is gone** — search results, run events and the memory-search tool result carry `similarity` (what the vector search measured) and `relevance` (what it became after weighting) instead. The single field destroyed the raw similarity and could exceed 1 while still being called a score.
- **`ranking.priorities` removed from the embedding config** — namespace weighting comes from the namespace rules alone. Both sources used to add into the same multiplier, with nothing anywhere indicating that two had contributed.
- **Namespace segments are no longer rewritten** — a character that would merge two distinct ids, or add a namespace level, is refused rather than replaced. Trimming and lower-casing remain, since neither can merge anything that was distinct.

Shipped with 0.5.0:

- **Reasoning across providers** — OpenAI's Responses API path (`/v1/responses`), so reasoning and function tools work together where chat completions no longer allows it, plus Anthropic extended thinking. Effort is configurable per model, and reasoning is preserved across tool iterations.
- **Reasoning in the open** — a Reasoning tab in the trace panel shows what the model actually thought, and the full run trace exports as JSON with or without it
- **Resilient provider calls** — transient provider failures are retried automatically, and the underlying cause is surfaced instead of a bare "fetch failed"
- **Live run activity** — the composer shows colour-coded status while a run is working
- **Hardened per-user file isolation** — the email local part that maps to a user's file root is now unique instance-wide, so two accounts can never share a directory

Shipped with 0.4.0:

- **Diagrams in chat** — the agent writes Mermaid, the chat renders it live, with a fullscreen view for wide diagrams
- **Response streaming** — answers appear token by token across all API providers, with a global admin toggle for providers that struggle with SSE
- **Bundled skills** — the `files` and `mermaid` skills ship with every install; per-user file roots and user identity are wired through to skill scripts
- **In-place updates** — `update.sh` carries new environment variables and bundled skills into existing installations
- **Tool permissions via API** — `default_tool_permissions` exposed on the agents API
- **Delegation hardening** — sub-agent errors surface to the parent agent; user identity and date/time propagate into delegated runs

Shipped with 0.3.0:

- **Agent Skills system** — skill catalog, admin UI, and a built-in skill-creator that builds and tests new skills directly in chat
- **Guided onboarding** — the Ontheia Guide walks new users through setup, memory, skills, and automation; example agents work out of the box
- **Scheduling for agents** — reminders and recurring prompts via agent tools
- **Per-run token usage** — input/output tokens per run (incl. sub-agents), live context-size display, and cache read/write breakdown per request
- **One-line installer** — `curl | bash` setup with preconfigured AI tools (prompt optimizer, summarizer)
- **Prompt cache control** — global admin toggle to disable Anthropic-specific prompt caching (write premium can cost more than it saves for sporadic single-user setups)

Focus now: stability, packaging, and community foundation.

---

## Near-term (v0.12.x)

| Feature | Description |
|---|---|
| **Embedding Fallback** | Documents are embedded with a primary and a backup provider simultaneously (e.g. OpenAI + Ollama). If the primary provider is unavailable, the backup takes over automatically. |

---

## Mid-term (v0.13+)

| Feature | Description |
|---|---|
| **Bulk Ingest: More Formats** | Extend document ingestion beyond MD and PDF: HTML, DOCX, PPTX, CSV, XLSX |
| **More Notification Channels** | Mail and messenger next to the shipped ntfy push notifications |
| **Cost Tracking** | Cost calculation per provider/model on top of the shipped per-run token usage, with usage dashboard |
| **Voice (TTS / STT)** | Speech input and output in chat — provider infrastructure already prepared |
| **Rate Limits per User** | Admins can set token and request limits per user |
| **Agent Export / Import** | Export and import agent configurations as JSON between instances |
| **MCP Server Registry** | Curated list of tested MCP servers with one-click activation in the admin panel |

---

## Long-term (v1.0+)

| Feature | Description |
|---|---|
| **Marketplace** | Community-shared agents, chains, and MCP servers — installable with one click |
| **External AI Interoperability** | Ontheia agents communicate directly with AI agents from other systems and vendors via open standards |
| **Audit Log UI** | Tamper-proof activity log view in the admin interface |
| **API Key Management** | Managed API keys for programmatic access to the Ontheia API |
| **Chain Versioning** | Maintain multiple versions of a chain in parallel — A/B testing, rollback |
| **OIDC Integration** | Connect to self-hosted identity providers (Keycloak, Authentik, etc.) — on request |

---

## Out of Scope

| Feature | Reason |
|---|---|
| **LLM Training** | Ontheia orchestrates models — it does not train them |
| **Proprietary Tool Integrations** | Ontheia builds on open MCP standards, not vendor-specific plugins |
| **Managed Cloud / SaaS** | Ontheia is self-hosted by design — no hosted cloud variant is planned |

---

*For running multiple organizations on shared infrastructure, we recommend [separate instances](./docs/en/configuration/06_multi_instance.md) — full isolation without added complexity.*
