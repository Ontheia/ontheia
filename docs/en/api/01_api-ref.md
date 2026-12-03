# Ontheia API Reference

This documentation describes the available API endpoints of the Ontheia host.

## Authentication & Users

All endpoints (except `/auth/login`, `/auth/signup`, `/auth/logout` and `/health`) require a valid Bearer token in the `Authorization` header.

| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/auth/signup` | Registers a new user. Respects global settings (`allow_self_signup`, `require_admin_approval`). |
| `POST` | `/auth/login` | Logs in a user. Blocks accounts with status `suspended` or `pending`. |
| `POST` | `/auth/logout` | Logs out the current user (invalidates session). |
| `GET` | `/auth/me` | Returns user profile information including `role` and `status`. |
| `DELETE` | `/auth/me` | **Art. 17 GDPR** – Permanently deletes the user's own account and all personal data. Agents, tasks, chains, and providers are retained (system resources). |
| `GET` | `/auth/me/export` | **Art. 20 GDPR** – Exports all personal data as `ontheia-export.json` (profile, chats, run logs, memory entries). |
| `PUT` | `/auth/profile` | Updates the user profile. Allows controlling admin memory access via `allow_admin_memory`. |
| `POST` | `/auth/change-password` | Changes the user's password. |
| `GET` | `/user/settings` | Retrieves user settings, including `runtime`, `uiFlags`, `promptOptimizer`, `rollingSummary`. |
| `PUT` | `/user/settings` | Saves user settings. Admins can persist global fields (e.g. `rollingSummary`) system-wide. Example payload: `{ "rollingSummary": { "providerId": "openai", "modelId": "gpt-6-luna", "thresholdTokens": 32000, "minRecent": 20 } }`. |
| `GET` | `/user/audit` | Returns audit logs for the user (sessions, runs). |

### User Status
- `active`: Full access to the system.
- `pending`: Account created, waiting for admin approval. Login blocked (`account_pending`).
- `suspended`: Account blocked by admin. Login blocked (`account_suspended`).

---

## Agents & Tasks

Agents are configurations for LLMs; tasks are specific task profiles within an agent.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/agents` | Lists all available agents. |
| `POST` | `/agents` | Creates a new agent. |
| `GET` | `/agents/:id` | Returns details for a specific agent. |
| `PATCH` | `/agents/:id` | Updates an agent. If a changed `default_mcp_servers` or `default_tools` leaves an assigned MCP server without any bound tool (while other tools are bound), the response carries `warnings: [{ "code": "mcp_server_without_tools", "server": "<name>" }]` — the agent cannot see that server's tools. |
| `DELETE` | `/agents/:id` | Deletes an agent. |
| `POST` | `/tasks` | Creates a new task. |
| `PATCH` | `/tasks/:id` | Updates a task. |
| `DELETE` | `/tasks/:id` | Deletes a task. |
| `GET` | `/tasks/:id/versions` | Lists the superseded versions of the task context, newest first. Admin only. |
| `POST` | `/tasks/:id/versions/:version/restore` | Writes an earlier version back into the task and returns the updated task. Admin only. |
| `GET` | `/agents/:agentId/memory` | Returns memory settings for an agent. |
| `PUT` | `/agents/:agentId/memory` | Updates memory settings for an agent. |
| `GET` | `/tasks/:taskId/memory` | Returns memory settings for a task. |
| `PUT` | `/tasks/:taskId/memory` | Updates memory settings for a task. |

---

## Prompt Templates

System and user prompts for context expansion.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/prompt-templates` | Lists templates (filtered by scope/target). |
| `POST` | `/prompt-templates` | Creates a new template. |
| `PUT` | `/prompt-templates/:id` | Updates an existing template. |
| `DELETE` | `/prompt-templates/:id` | Deletes a template. |

---

## Chains

Chains are complex workflows that can consist of multiple steps.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/chains` | Lists all available chains. |
| `POST` | `/chains` | Creates a new chain (initial version). Admin only. |
| `GET` | `/chains/:id` | Returns details for a chain. |
| `PATCH` | `/chains/:id` | Updates metadata of a chain. Admin only. |
| `DELETE` | `/chains/:id` | Deletes an entire chain. Admin only. |
| `GET` | `/chains/:id/versions` | Lists all versions of a chain. Admin only. |
| `POST` | `/chains/:id/versions` | Creates a new version for a chain. Admin only. |
| `POST` | `/chains/:id/versions/activate` | Sets a specific version as active. Admin only. |
| `POST` | `/chains/:id/run` | Starts the execution of a chain. |

---

## Automation (Cron Jobs)

Scheduled agent interactions based on time intervals or one-time timestamps.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/cron` | Lists all configured cron jobs for the user. |
| `POST` | `/api/cron` | Creates a new cron job. |
| `PATCH` | `/api/cron/:id` | Updates the configuration of a cron job (e.g., schedule, status). |
| `DELETE` | `/api/cron/:id` | Permanently deletes a cron job. |
| `POST` | `/api/cron/:id/run` | Triggers a cron job manually immediately. |
| `GET` | `/api/cron/:id/runs` | Returns the execution history (last 20 runs) for this specific job. |

**Fields POST/PATCH `/api/cron`:**

| Field | Type | Description |
| --- | --- | --- |
| `name` | string | Display name of the job. |
| `schedule` | string \| null | Cron expression for recurring jobs. Mutually exclusive with `run_at`. |
| `run_at` | ISO 8601 \| null | One-time execution timestamp. Mutually exclusive with `schedule`. |
| `agent_id` | uuid | Assigned agent. |
| `task_id` | uuid \| null | Optional task. |
| `chain_id` | uuid \| null | Optional chain. |
| `prompt_template_id` | uuid \| null | Optional prompt template sent as a user message. |
| `prompt_text` | string \| null | Direct text input as user message (alternative to `prompt_template_id`). |
| `chat_id` | string \| null | Existing chat to continue the job in. |
| `chat_title_template` | string \| null | Title template with `{{name}}` and `{{timestamp}}`. |
| `notify` | boolean | Put the result of every run into the inbox and, if enabled, send a desktop notification. Errors reach the inbox regardless. |
| `approval_mode` | `"granted"` \| `"inbox"` | Tool approval. `granted` (default): the job approves every tool call itself. `inbox`: tool calls wait in the inbox, except for tools the agent is always allowed to use. |
| `prevent_overlap` | boolean | Prevent overlapping executions. |
| `active` | boolean | Enable/disable the job. |

**Real-time Notifications (SSE):**

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/events` | SSE stream for real-time push events. Authentication via Bearer token. Event type: `notification`. `type: "cron_complete"` carries `job_id`, `job_name`, `chat_id`, `success`; `type: "inbox_item"` carries `item_id`, `kind`, for new entries `title` and `chat_id`, for closed approvals `closed: true`. |

---

## Triggers (Webhook)

Runs set off by another system. Concept: [Triggers (Webhook)](/en/automation/02_triggers/).

### Incoming

| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/hooks/:id` | Starts the trigger's run or queues the call. No session; token in the header `Authorization: Bearer <token>` or `X-Ontheia-Token`. Optional header `Idempotency-Key` (at most 200 characters): a second call with the same key is not run again. Body: JSON up to 256 KB. Response `202` with `{ status: "accepted", event_id, run_id }`, `{ status: "queued", event_id }`, `{ status: "duplicate", event_id }` or `{ status: "skipped", reason: "overlap" \| "busy" }`. Errors: `400 invalid_idempotency_key`, `401` (token wrong/missing, trigger unknown or inactive), `404` (triggers switched off globally), `413`, `415`, `429` (`queue_full`, `rate_limited`, `too_many_failed_attempts`), `503 queue_unavailable`. |

### Management

All routes require a session and act on your own triggers only.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/triggers` | Lists your triggers. Response: `{ triggers, enabled }`; `enabled` is the global switch. Each trigger carries `queued_count`, the number of waiting calls. The token hash is never returned. |
| `POST` | `/api/triggers` | Creates a trigger. Response `201` with `{ trigger, token }` — the only response that carries the token. |
| `PATCH` | `/api/triggers/:id` | Changes fields of a trigger. Setting `active` to `false` expires the waiting calls. |
| `DELETE` | `/api/triggers/:id` | Deletes trigger and log. |
| `POST` | `/api/triggers/:id/rotate-token` | Creates a new token (`{ token }`); the previous one stops working at once. |
| `POST` | `/api/triggers/:id/test` | Starts a run with `{ payload }` through the session instead of the token. Counts against the same limits; also works for an inactive trigger. |
| `GET` | `/api/triggers/:id/events` | The latest 50 log entries: `id`, `received_at`, `started_at`, `status`, `source` (`webhook`/`test`), `run_id`, `chat_id`, `payload`, `error`. `status`: `queued`, `started`, `success`, `error`, `superseded`, `expired`, `cancelled`, `queue_full`, `rate_limited`, `overlap_skipped`, `busy`. |
| `DELETE` | `/api/triggers/:id/events/:eventId` | Discards a waiting call (`status` becomes `cancelled`). `204`; `409 not_queued` when it is no longer waiting. |

**Triggers of other users (admin only):** An admin creates a trigger for another user by passing `user_id` in the body of `POST /api/triggers`. The trigger then belongs to that user: the run has that user's rights, results and approvals go to that user's inbox, and access to the agent, task and chain is checked for that user. `GET /api/triggers?user_id=<uuid>` lists that user's triggers. Changing, deleting, renewing the token, testing and the log work for an admin on every trigger. Every trigger carries `user_id`. Without the admin role, a foreign `user_id` yields `403` and a foreign trigger `404`.

**Fields POST/PATCH `/api/triggers`:**

| Field | Type | Description |
| --- | --- | --- |
| `name` | string | Display name, at most 120 characters. Required on create. |
| `agent_id` | uuid \| null | Agent. An agent or a chain is required. |
| `task_id` | uuid \| null | Optional task. |
| `chain_id` | uuid \| null | Optional chain. |
| `prompt_template` | string | Instruction with `{{payload}}`, `{{payload.a.b}}`, `{{name}}`, `{{timestamp}}`. Empty = default text with all data. |
| `approval_mode` | `"inbox"` \| `"granted"` \| `"denied"` | Tool approval. Default `inbox`. |
| `inbox_result` | `"always"` \| `"errors"` \| `"never"` | What the run reports to the inbox. Default `always`. |
| `chat_id` | string \| null | Existing chat every run continues in. Empty = new chat per call. |
| `chat_title_template` | string | Title template with `{{name}}`, `{{timestamp}}` and `{{payload.field}}` (one line, at most 80 characters per field). |
| `rate_limit_per_min` | integer | 1 – 600, default 10. |
| `overlap_mode` | `"queue"` \| `"coalesce"` \| `"skip"` | What happens to a call during an active run: wait in turn, at most one waits and a newer one replaces it, or skipped. Default `queue`. The former `prevent_overlap` is still accepted (`true` → `skip`, `false` → `queue`). |
| `active` | boolean | Switch the trigger on or off. |

If a trigger targets an agent, a task or a chain its owner has no access to, the route answers `403 target_not_accessible`.

---

## Inbox

Approvals, results and errors of background runs. Concept: [Inbox](/en/automation/03_inbox/). All routes require a session and act on your own entries only, also for admins.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/inbox` | Lists entries. Query: `status` (`open` default, `all`), `limit` (1 – 100, default 50), `offset`. Response: `{ items, total, open }`. Open approvals come first. |
| `GET` | `/api/inbox/count` | `{ open, approvals }` for the counter. |
| `POST` | `/api/inbox/:id/resolve` | Answers an approval. Body: `{ mode: "once" \| "always" \| "deny" }`. `409 approval_no_longer_pending` when the run is no longer waiting. |
| `POST` | `/api/inbox/:id/done` | Closes a result or an error. `404` for approvals. |
| `POST` | `/api/inbox/done-all` | Closes all open results and errors. Response: `{ ok, done }`. |

**Entry:** `id`, `kind` (`approval`/`result`/`error`), `status` (`open`/`done`/`expired`), `run_id`, `chat_id` (null when the chat no longer exists), `trigger_type` (`cron`/`webhook`), `trigger_id`, `title`, `summary`, `payload`, `resolution`, `created_at`, `resolved_at`. For approvals `payload` holds `call_id`, `server`, `tool`, `arguments` and `expires_at`.

An approval of a background run can still be answered through `POST /runs/:id/tool-approval` as well.

---

## Push Notifications

New inbox entries as ntfy messages. Concept: [Push Notifications](/en/automation/04_push_notifications/). Which kinds send a message is the field `push_kinds` of a cron job (`/api/cron`) or trigger (`/api/triggers`): an array of `approval`, `error`, `result`, default `["approval", "error"]`; anything else gives `400 invalid_push_kinds`.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/notifications` | Admin. `{ enabled, serverUrl, webUrl }`. |
| `PUT` | `/admin/notifications` | Admin. Body: `{ enabled, serverUrl, webUrl }`. Both addresses must be http(s) without credentials, query or fragment (`400 invalid_server_url` / `invalid_web_url`). Empty `webUrl`: no link. |
| `GET` | `/user/notifications` | Own settings: `{ available, serverUrl, webUrlSet, topic, tokenSet }`. The token is never returned. |
| `PUT` | `/user/notifications` | Body: `{ topic?, token? }`. A string sets, `""` clears, a missing field keeps. `400 invalid_topic` / `invalid_token`. |
| `POST` | `/user/notifications/test` | Sends a test message. `{ ok: true }` or `{ ok: false, error, status? }` with `error` = `push_disabled`, `topic_missing`, `rate_limited`, `server_rejected`, `server_unreachable`. |

---

## Skills

Reusable capability modules that extend agents with specialized knowledge and workflows. Skills are stored as `SKILL.md` files in `sources/skills/` and indexed into the database by the ScanService.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/skills` | Lists all skills visible to the current user (global + own user-scope skills). |
| `GET` | `/api/skills/:id` | Returns a single skill including its full body content. |
| `PATCH` | `/api/skills/:id` | Updates skill metadata — `enabled`, `disable_model_invocation`, `user_invocable`, `model_override` (not body — edit the file directly for content changes; `active` is scanner-managed and not patchable). |
| `DELETE` | `/api/skills/:id` | Disables a skill persistently (`enabled = false`) — does not delete the file from disk and is not undone by a rescan. |
| `POST` | `/api/skills/scan` | Triggers a manual rescan of `sources/skills/`. Admin only. |
| `GET` | `/api/agents/:id/skills` | Returns all skills assigned to the specified agent. |
| `PUT` | `/api/agents/:id/skills` | Sets the skill assignments for an agent (replaces existing). Body: `{ "skill_ids": ["uuid", ...] }`. Admin only. |

**Skill object fields:**

| Field | Type | Description |
| --- | --- | --- |
| `id` | uuid | Unique identifier. Stable across rescans (UNIQUE NULLS NOT DISTINCT on name + scope + owner). |
| `name` | string | Kebab-case skill name (from `SKILL.md` frontmatter). |
| `description` | string | What the skill does and when to use it (max 1024 chars). |
| `when_to_use` | string \| null | Additional trigger context (optional frontmatter field). |
| `content` | string | Full `SKILL.md` body (returned by `GET /api/skills/:id` only). |
| `skill_dir` | string | Absolute path to the skill directory inside the container. Used by the MCP server as path boundary. |
| `scope` | `global` \| `user` | `global` = visible to all; `user` = owner only. |
| `owner_id` | uuid \| null | User ID for user-scope skills; `null` for global skills. |
| `active` | boolean | Scanner-managed: `false` if the skill directory no longer exists on disk. Reset automatically on every rescan. |
| `enabled` | boolean | Admin-managed: persistent on/off switch, independent of file presence. Survives rescans. A skill is only usable when `active = true AND enabled = true`. |

**Internal MCP tools (available to agents at runtime):**

| Tool | Description |
| --- | --- |
| `activate_skill(name)` | Loads full skill body from DB into context. Returns body + resource file listing. |
| `read_skill_resource(skill_name, path)` | Reads a file from the skill directory (path-bounded). |
| `write_skill_resource(skill_name, path, content)` | Writes a file to the skill directory (scope-permission enforced). |
| `create_skill(name, scope, content)` | Creates a new skill on disk and triggers a rescan. |

---

## Runs (Execution)

Runs represent the actual execution of an agent or a chain.

| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/runs` | Starts a new agent run (chat interaction). |
| `GET` | `/runs/:id` | Returns details and events of a run. |
| `POST` | `/runs/:id/stop` | Cancels a running run. |
| `GET` | `/runs/:id/stream` | SSE endpoint for streaming events of a run. |
| `POST` | `/runs/:id/tool-approval` | Approves or denies a tool approval request (requires `call_id`). Own runs only; someone else's approval is answered like "nothing pending" (`409 no_pending_toolcall`). |
| `GET` | `/runs/recent` | Lists recently executed runs. |

---

## Memory (Vector Database)

Interaction with long-term memory (pgvector).

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/memory/search` | Semantic search. Query parameters: `namespace` (repeatable), `query`, `top_k` (page size, max. 200), `offset`, `min_score` (default `0.3`), `include_hidden`, `project_id`, `lang`, `tags`, `metadata`. Responds with `{ namespaces, hits, offset, total, total_capped, has_more }` — `namespaces` names where it actually looked. `offset + top_k` is capped at 1,000; for a text search `total` counts the hits among the best 1,000 candidates (`total_capped: true` when that pool was full), without a query every matching entry. Every hit carries `similarity` (raw cosine, `0…1`) **and** `relevance` (after namespace bonus and recency, **can exceed 1**); `min_score` checks the `relevance`. |
| `GET` | `/memory/namespaces` | Lists all namespaces accessible to the user. |
| `GET` | `/memory/health` | Status check of the memory system (pgvector connection). |
| `POST` | `/memory/documents` | Creates entries (array or single object). Fields: `namespace`, `content`, `metadata`, `ttl_seconds`, `class`, `observed_at`. |
| `DELETE` | `/memory/documents` | Deletes entries (soft delete) by `namespace` + `content`. |
| `POST` | `/memory/documents/:id/status` | Sets the maturity of an entry: `{ "status": "confirmed" \| "unconfirmed" }`. Responds with `{ ok, id, status, status_changed_at }`. `409` if the entry has since been superseded, `404` if it is deleted. `superseded` **cannot** be set through this route. |
| `POST` | `/memory/documents/statuses` | Current state of several entries: `{ "ids": [...] }` → `{ statuses: { id: { status, statusChangedAt, superseded, deleted } } }`. A read as `POST`, because the id list does not belong in a URL. Deleted and superseded entries are returned **with a flag** rather than omitted — otherwise "deleted" would be indistinguishable from "unknown". |
| `PUT` | `/memory/documents/:id` | Edits an entry. In addition to the fields above: `restore: true` clears deletion and supersession. Reaches entries that have dropped out of search. |
| `DELETE` | `/memory/namespace` | Clears an entire namespace. |
| `POST` | `/memory/reembed` | ⚠️ **Experimental** – Adds entries to the re-embedding queue. The worker is not yet fully implemented. |
| `GET` | `/memory/audit` | Audit logs. Query parameters: `limit`, `namespace` (with `*` as prefix search), `agent_id`, `task_id`. |
| `GET` | `/memory/stats` | Returns statistics on memory usage. |
| `POST` | `/memory/ingest/directory` | Directory import with progress reporting (SSE). |
| `POST` | `/memory/convert/pdf2md` | Converts PDF files in a directory to Markdown. |
| `POST` | `/memory/maintenance/cleanup` | Duplicate cleanup (hard delete, with a backup taken first). |
| `POST` | `/memory/maintenance/cleanup-expired` | Permanently deletes expired entries. |

---

## Projects & Chats

Organization of conversations into projects.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/projects` | Lists all projects of the user. |
| `POST` | `/projects` | Creates a new project. |
| `PATCH` | `/projects/:id` | Renames a project or changes metadata. |
| `DELETE` | `/projects/:id` | Deletes a project including associated chats. |
| `GET` | `/chats` | Lists chats (global or filtered by project). |
| `GET` | `/chats/search` | Full-text search across your own chats (see below). |
| `GET` | `/chats/:chatId` | Returns metadata of a chat. |
| `PATCH` | `/chats/:chatId` | Updates chat settings or project assignment. |
| `DELETE` | `/chats/:chatId` | Deletes a chat history. |
| `GET` | `/chats/:chatId/messages` | Lists all messages of a chat. |
| `PATCH` | `/chats/:chatId/messages/:messageId` | Deletes a message (soft-delete) or edits it. |

### Searching chats

`GET /chats/search?q=<term>&offset=0&limit=20` searches the user and agent messages and the titles of your own chats — for admins too, only their own. Every word in `q` matches as a word beginning; with several words, all must occur in the same message. Punctuation and special characters only separate words. Below 3 characters the route answers `400 query_too_short`, without a single word (only punctuation and special characters) `400 query_no_words`. Single letters only count when no longer word is given. `limit` is at most 50.

```json
{
  "query": "invoice",
  "total_chats": 9,
  "total_hits": 23,
  "offset": 0,
  "chats": [{
    "chat_id": "…", "title": "…", "project_id": null, "project_name": null,
    "last_message_at": "2026-11-21T10:12:00.000Z", "title_match": false, "hit_count": 4,
    "hits": [{ "message_id": "…", "role": "agent", "created_at": "…", "snippet": "…the \uE000invoice\uE001 from…" }]
  }]
}
```

Each chat carries up to three hits. `snippet` is plain text: the matched words sit between `U+E000` and `U+E001`, markdown is removed.

---

## Artifacts

File cards and the panel editor. Every file access goes through the `files` skill scripts so that its root whitelist and `{user}` isolation apply. All routes are restricted to the calling user by RLS.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/artifacts/by-path` | Resolves a file path to its artifact (query `path`). |
| `GET` | `/api/artifacts/:id` | Returns metadata and the stored content of the current version. |
| `GET` | `/api/artifacts/:id/raw` | Streams the bytes of a binary artifact (PDF) for the viewer. |
| `POST` | `/api/artifacts/:id/refresh` | Re-reads the file and stores a new version if it changed. |
| `POST` | `/api/artifacts/:id/save` | Writes edited content back; `409` on a checksum conflict. |
| `POST` | `/api/artifacts/materialize` | Creates a chat draft as a new file; `409` if it already exists. |

---

## MCP & Servers

Management of Model Context Protocol servers and tool configurations.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/servers/configs` | Lists MCP server configurations. Each entry carries `status_summary` (`state`: `running`, `running_no_tools`, `failed`, `stopped`, `starting`, `never_started`; plus `since`, `tool_count`, `error`), `status_message` (the same state as an English sentence) and `recent_events` (up to 20 events, newest first: `at`, `kind` = `start_ok` \| `start_failed` \| `stop` \| `crash`, `message`, `tool_count`). |
| `POST` | `/servers/configs` | Saves/updates an MCP server configuration. |
| `DELETE` | `/servers/configs/:name` | Deletes an MCP server configuration. |
| `POST` | `/servers/validate` | Validates a configuration for correctness. Admin only. |
| `POST` | `/servers/start` | Starts an MCP server manually. Admin only. |
| `POST` | `/servers/stop/:name` | Stops a specific MCP server process. Admin only. |
| `POST` | `/servers/stop-all` | Stops all running MCP servers. Admin only. |
| `GET` | `/servers/processes` | Lists currently running MCP processes. |
| `GET` | `/mcp/tools` | Lists all available tools from all active servers. |
| `GET` | `/providers` | Lists all registered LLM providers. |
| `POST` | `/providers` | Creates or updates an LLM provider. |
| `PUT` | `/providers/:id` | Updates a specific LLM provider. |
| `DELETE` | `/providers/:id` | Deletes a specific LLM provider. |
| `POST` | `/providers/test` | Tests the connection to an LLM provider. |

---

## Admin & Maintenance

Functions exclusive to users with the `admin` role.

### User Management
Administrators can manage user accounts but, for privacy reasons (GDPR), cannot enable memory access for themselves. This must be done by the respective user in their own profile settings.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/users` | Lists all users in the system (alphabetically sorted). |
| `POST` | `/admin/users` | Creates a new user (password, role, status). |
| `PATCH` | `/admin/users/:id` | Updates a user (name, role, status). |
| `DELETE` | `/admin/users/:id` | Permanently deletes a user. |

### System Settings
Global configuration of the Ontheia host.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/settings` | Retrieves all global system settings. |
| `PATCH` | `/admin/settings` | Updates specific system settings (e.g., `allow_self_signup`, `max_tool_calls`, `triggers_enabled`, `inbox_approval_timeout_hours`). |
| `GET` | `/admin/model-usage` | Lists every provider/model pair in use with the agents, active chains and system settings (`promptOptimizer`, `rollingSummary`) that use it; `known` tells whether the pair is registered as a chat model. |
| `POST` | `/admin/model-replace` | Replaces a model in the selected places. Body: `{ from: { provider, model }, to: { provider, model }, agent_ids, chain_ids, settings }`. `to` must be an active chat model. Chains get a new active version. Returns the changed `agents`, `chains` and `settings`. |
| `GET` | `/admin/system/status` | Returns system status: memory mode (`disabled`/`cloud`/`local`) and installed version. Useful for monitoring and scripts. |

### Vector Database & Namespaces
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/namespace-rules` | Lists rules for vector namespaces. |
| `POST` | `/admin/namespace-rules` | Creates a new namespace rule. |
| `PUT` | `/admin/namespace-rules/:id` | Updates a namespace rule. |
| `DELETE` | `/admin/namespace-rules/:id` | Deletes a namespace rule. |
| `GET` | `/vector/health` | Status check of the pgvector connection including index statistics. |
| `POST` | `/vector/maintenance` | Triggers maintenance tasks (`vacuum`, `reindex`). |
| `POST` | `/admin/memory/bulk-ingest` | Bulk import of `.md` files from a container directory into a vector namespace. Body: `{ namespace, path?, recursive? }`. Only `vector.global.*` namespaces allowed. Returns `{ ok, inserted, files, chunks }`. |

---

## Data Privacy (GDPR) & Memory Access

Ontheia follows a strict data privacy approach for long-term memory.

### Self-Management of Personal Data

Every user can manage their own data independently — without administrator involvement.

#### `GET /auth/me/export` — Right to Data Portability (Art. 20 GDPR)

Exports all personal data of the logged-in user as structured JSON.

**Includes:**
- User profile (name, email, role, creation date)
- User settings (theme, language, UI flags)
- Chats and chat messages
- Run logs (execution history)
- Cron jobs (automation schedules)
- Memory entries from both vector tables (`vector.documents`, `vector.documents_768`)

**Not included** (system resources shared across users):
- Agents, tasks, chains, chain versions
- Providers, MCP server configurations

**Response:** `application/json` as file download (`Content-Disposition: attachment; filename="ontheia-export.json"`)

```json
{
  "exportedAt": "iso-timestamp",
  "user": { "id": "uuid", "email": "string", "name": "string", "role": "string", "created_at": "timestamp" },
  "chats": [
    {
      "id": "string", "title": "string", "created_at": "timestamp",
      "messages": [{ "role": "user|agent|system|tool", "content": "string", "createdAt": "timestamp" }]
    }
  ],
  "runs": [{ "id": "uuid", "run_id": "uuid", "agent_id": "string", "chain_id": "uuid|null", "created_at": "timestamp" }],
  "memoryEntries": [{ "namespace": "string", "content": "string", "createdAt": "timestamp" }]
}
```

#### `DELETE /auth/me` — Right to Erasure (Art. 17 GDPR)

Permanently and irreversibly deletes the logged-in user's account and all personal data.

**Deleted:**
- User profile (`app.users`)
- All sessions (`app.sessions`)
- User settings (`app.user_settings`)
- Chats and chat messages (`app.chats`, `app.chat_messages`)
- Run logs (`app.run_logs`) with the user's `user_id`
- Cron jobs (`app.cron_jobs`) belonging to the user
- All vector entries in `vector.documents` and `vector.documents_768` whose namespace contains the user ID as a path segment (e.g., `vector.user.<id>.*`, `vector.agent.<agent-id>.<id>.*`)

**Not deleted** (system resources):
- Agents, tasks, chains, providers, MCP server configurations, embeddings

**Response:** `204 No Content`

> ⚠️ This operation cannot be undone. The current session is also invalidated.

---

### Allowing Admin Access to Memory
To view or manage a user's memory (e.g., for support purposes), an administrator needs the user's explicit permission.

1.  **User Control:** The user activates the `allow_admin_memory` option in their profile (`/auth/profile`).
2.  **Auditing:** Every access by an administrator to a user's memory is logged in the system audit log.
3.  **Technical Blocking:** Without this permission, the database's Row Level Security (RLS) system blocks all access, even if the administrator has administrative rights.
4.  **No Self-Assignment:** Administrators cannot change the `allow_admin_memory` field via the `/admin/users` API.

---

### Memory Namespace Security (Note for Admins)

An agent's memory policy (`allowed_write_namespaces`, `write_namespace`) supports template variables that are populated at runtime with the session user's ID:

| Variable | Meaning |
| :--- | :--- |
| `${user_id}` | UUID of the logged-in user |
| `${agent_id}` | UUID of the executing agent |
| `${chat_id}` | UUID of the active chat |
| `${session_id}` | UUID of the current run |

**Recommendation:** Always configure namespaces for personal data using `${user_id}` — never hardcode a UUID. Otherwise, all users of that agent write to the same namespace.

```
✅ vector.user.${user_id}.memory
✅ vector.agent.${agent_id}.session.${chat_id}
✅ vector.global.knowledge

❌ vector.user.b6a38fa5-ed09-4bde-8634-eb7e80275989.memory  ← hardcoded UUID
❌ vector.user.*.memory  ← wildcard at user_id position
```

The `memory-write` tool shows the LLM the logged-in user's concrete ID in the tool description at runtime — this prevents accidental use of foreign namespaces. Server-side namespace validation (`allowed_write_namespaces`) is the last line of defense.

---

## System & Monitoring

General system information and health checks.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Status check. Returns `{ status: 'ok', rootless: boolean \| null }`. The `rootless` field reports the result of the Docker rootless check at server startup (`true`=rootless, `false`=not rootless, `null`=could not verify). |
| `GET` | `/metrics` | Delivers Prometheus metrics. |

---

## Data Types & Schemas

### AdminUserEntry
```json
{
  "id": "uuid",
  "email": "string",
  "name": "string | null",
  "role": "admin | user",
  "status": "active | pending | suspended",
  "lastLoginAt": "iso-timestamp | null",
  "createdAt": "iso-timestamp",
  "allowAdminMemory": "boolean (read-only for administrators)"
}
```

### ChatMessage
Represents a single message in a chat.

```json
{
  "id": "uuid",
  "role": "user | agent | system | tool",
  "content": "string",
  "createdAt": "iso-timestamp",
  "metadata": {
    "usage": {
      "prompt": "integer",
      "completion": "integer"
    },
    "status": "running | success | error",
    "streaming": "boolean"
  }
}
```

### RunRequest
Used in the `POST /runs` endpoint.

```json
{
  "agent_id": "uuid (optional)",
  "task_id": "uuid (optional)",
  "chain_id": "uuid (optional)",
  "chain_version_id": "uuid (optional)",
  "provider_id": "string (required, pattern: ^[a-z0-9][a-z0-9_-]{0,63}$)",
  "model_id": "string (required, max: 200)",
  "messages": [
    {
      "id": "string (optional)",
      "role": "system | user | assistant | tool",
      "content": "string | [{ type: 'text', text: 'string' }]",
      "name": "string (optional)",
      "tool_call_id": "string (optional)"
    }
  ],
  "tool_approval": "prompt | granted | denied (optional, default: prompt)",
  "tool_permissions": { "<server>::<tool>": "once | always" },
  "options": {
    "temperature": "number (0-2)",
    "max_tokens": "integer (1-32768)",
    "metadata": "object"
  }
}
```

`tool_approval` decides how tool calls are handled: with `prompt` (default) the run waits for approval through `POST /runs/:id/tool-approval`, with `granted` it executes them without asking, with `denied` it refuses them. `tool_permissions` pre-approves individual tools (key `server::tool`). Both fields can also be passed in `options.metadata` (the WebUI does); a top-level field takes precedence. Other values are ignored.

### ToolApprovalPayload
Used in the `POST /runs/:id/tool-approval` endpoint.

```json
{
  "tool_key": "string (required, e.g., 'server::tool')",
  "call_id": "string (required, unique ID of the tool call)",
  "mode": "once | always | deny (required)"
}
```

### AgentCreate
Used in the `POST /agents` and `PATCH /agents/:id` endpoints (both admin-only; all fields optional for PATCH).

```json
{
  "label": "string (required)",
  "description": "string",
  "provider_id": "string",
  "model_id": "string",
  "tool_approval_mode": "prompt | granted | denied",
  "default_mcp_servers": ["string"],
  "default_tools": [ { "server": "string", "tool": "string" } ],
  "default_tool_permissions": { "<server>::<tool>": "once | always" },
  "metadata": {},
  "max_tool_calls": "integer 1–1000 or null (optional — the agent's own tool-call cap per run; null = global setting. Stored in metadata without replacing the other metadata.)",
  "visibility": "private | public",
  "owner_id": "uuid (optional — owner; default: creating admin. On PATCH: ownership transfer.)",
  "allowed_user_ids": ["uuid or email (authorized users)"],
  "active": "boolean",
  "show_in_composer": "boolean",
  "tasks": [ "TaskCreate Object" ]
}
```

### TaskCreate
Used in the `POST /tasks` endpoint or embedded in `AgentCreate`.

```json
{
  "name": "string (required)",
  "description": "string",
  "prompt": "string",
  "tools": [
    {
      "server": "string",
      "tool": "string"
    }
  ],
  "chains": [
    {
      "role": "pre | main | post",
      "chain_version_id": "uuid",
      "overrides": {}
    }
  ]
}
```

### ChainSpec
Defines the workflow of a chain. Used in `POST /chains/:id/versions`.

**Steps** (Array of Step objects):
A step must have `id` and `type`. Available types: `llm`, `tool`, `router`, `branch`, `parallel`, `delay`, `loop`, `rest_call`, `memory_search`, `memory_write`.

Example Step (LLM):
```json
{
  "id": "step1",
  "type": "llm",
  "prompt": "Hello ${input.text}",
  "model": "gpt-6.1-terra",
  "provider": "openai"
}
```

**Edges** (Connections):
```json
[
  {
    "from": "step1",
    "to": "step2",
    "map": {
      "output": "input"
    }
  }
]
```
