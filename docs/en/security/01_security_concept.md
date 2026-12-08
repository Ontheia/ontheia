# 🛡️ Security Concept Ontheia (MCP Host/Agent)

## 1. Introduction & Objectives
This document describes the security concept for the "Ontheia" system, consisting of WebUI, host (backend) and database (Postgres). It serves as a reference for implementation and as a template for security audits.

### Protection goals:
- **Confidentiality:** Protection of user data, AI prompts and API keys.
- **Integrity:** Protection against unauthorized manipulation of agent configurations and memory contents.
- **Availability:** Protection against denial of service through resource limits (MCP servers, LLM quotas).
- **Isolation:** Strict separation between different users (multi-tenancy) and between the host system and the MCP servers (sandboxing).

---

## 2. Authentication (AuthN) & Session Management
- **Password storage:** bcrypt (`bcryptjs`) with a cost factor of 12; the salt is part of the hash.
- **Sessions:**
    - Opaque session tokens (256 random bits) — no JWT, no cookies. `app.sessions` holds only the SHA-256 hash of a token, never the token itself (since 0.12.5); reading the table does not let anyone take over a session.
    - The token is sent by the WebUI as `Authorization: Bearer <token>` and held in `localStorage`.
    - Session lifetime: 7 days, sliding renewal on use (a session only ends after 7 days of inactivity); sessions can be revoked server-side (`revoked` flag).
- **CSRF:** Structurally not applicable — no credential is sent automatically by the browser, so a foreign origin cannot ride along on an existing session.
- **Trade-off:** A token in `localStorage` is readable by JavaScript, so it is exposed by a successful XSS. This is why the strict CSP in section 6 is a load-bearing control, not a nicety.
- **Multi-factor authentication (MFA):** (planned for phase 2).

---

## 3. Authorization (AuthZ) & Tenant Separation
- **Role-based access model (RBAC):**
    - `admin`: Full access to system configuration, MCP server management and all user resources.
    - `user`: Access to own chats, agents and assigned tools.
- **Database level (RLS):** PostgreSQL Row Level Security ensures that users can only access their own records in the `app` and `vector` schemas.
- **Tenant separation:** Isolation at namespace level in the memory adapter (`vector.user.<user_id>.*`).

---

## 4. MCP Server Sandboxing & Runtime Security
How an MCP server runs depends on its start command:

- **Docker servers (`command: docker`, `docker run`):** Each server runs in a container of its own under rootless Docker. Rootless Docker is required (`requireRootlessDocker`). The orchestrator adds the flags and limits below at start unless the server's configuration already sets them. They are built-in defaults; an admin overrides them in `config/orchestrator.hardening.json` (template: `config/orchestrator.hardening.example.json`).
- **Package servers (`npx`, `uvx`, `bun`, `python`):** They run as a process inside the host container, without isolation of their own. They share the host's file system, environment variables and network, and with them its database access and the Docker socket. The only check is whether the package is on the allowlist. For a server from an untrusted source, the Docker variant is therefore the right choice.

- **Hardening flags (for Docker servers, enforced at start):**
    - `--read-only`: The container file system is read-only.
    - `--tmpfs /tmp:rw,nosuid,nodev,size=64m`: Limited writable storage for temporary data.
    - `--cap-drop=ALL`: Drops all Linux capabilities.
    - `--security-opt no-new-privileges`: Prevents privilege escalation.
- **Resource limits:**
    - CPU: max. 1 core (configurable).
    - Memory: max. 512 MB (configurable).
    - PIDs: max. 256 processes.
- **Allowlists:**
    - **Docker images:** Only explicitly approved images (`config/allowlist.images`).
    - **Packages:** Validation of npm/PyPI packages when using `uvx` or `npx`.

---

## 5. Agent Skills — Security Model

| Protection | Description |
| :--- | :--- |
| **Path boundary (skill_dir)** | Every skill file access checks `resolved.startsWith(skill_dir)`. Path traversal attacks (`../../etc/passwd`) are blocked. |
| **Scope permissions** | User-scope skills: only owner can write. Global-scope skills: admin only. All authenticated users can read. |
| **Script execution (cli-tools)** | Scripts run exclusively via the `cli-tools` MCP server. It runs as a package server inside the host container, not in Docker (see section 11). The ALLOWED_COMMANDS allowlist limits the commands; since it includes `node`, `python3` and `uv`, any code can run. |
| **Code adaptation by LLM** | The LLM adapts code templates from SKILL.md and passes them as arguments to `uv run` or `python3 -c`. No persistent script files are written by the LLM outside of explicit `write_skill_resource` calls. |
| **No self-installation** | The cli-server cannot install packages permanently. `uv run --with <package>` creates isolated environments that are discarded after the process ends. |
| **RLS on app.skills** | The `app.skills` table is subject to Row Level Security. Users see only global and their own skills. |
| **Content security** | Skills must not contain malware, exploit code, or misleading content (Principle of Lack of Surprise, agentskills.io standard). |

---

## 6. Network Security
- **Network:** Docker servers run in the stack's network (`ontheia-net`), the same network as the host and the database. It is not an `internal` network: containers can reach the host and the database over the network (the database requires a password) and can reach the internet. `--network=host` is forbidden, and the orchestrator rejects any network other than the configured one.
- **URL allowlist (`config/allowlist.urls`):** Checks, when a remote MCP server (HTTP/SSE) is registered, whether its address is allowed. It does not filter outbound traffic from containers. There is currently no egress control.
- **WebUI protection:**
    - Strict **Content Security Policy (CSP)** to prevent XSS — see [CSP template](/en/security/04_csp-template/).
    - `frame-ancestors 'none'` and `X-Content-Type-Options` against clickjacking and MIME sniffing.

---

## 7. Data Security & Encryption
- **In transit:** All connections (WebUI → host, host → LLM provider) must be encrypted via TLS (HTTPS/WSS).
- **At rest:** Encryption of database volumes and file systems (infrastructure level).
- **Secret management:**
    - API keys do not belong in configuration files inside the repository.
    - Secret references (`secret:NAME`) resolved from environment variables at runtime are the recommended form; only then does the value never leave the process ENV.
    - A provider key typed directly into the Admin UI is stored in the database in plain text. It is masked in logs and previews and is not returned over the API — but it is not encrypted. Its protection therefore rests on the encryption of the database volume (see "At rest").
    - Masking of secrets in logs and UI previews.

---

## 8. Input Validation & API Security
- **Input validation:** MCP server configurations and chain specs are checked against JSON schemas (`contracts/schemas/`, Ajv), and the arguments of a tool call against the tool's input schema. The other endpoints check their input in the handler.
- **Sanitizing:** Cleaning of AI-generated content (Markdown, HTML) before display in the WebUI.
- **Rate limiting:** Protection of API endpoints against brute force and DoS attacks.

---

## 9. Observability & Auditing
- **Audit logs:** Logging of all security-relevant actions (logins, MCP server starts, access to memory namespaces).
- **Metrics:** Monitoring of error rates and resource consumption via Prometheus.
- **Alerting (planned):** Notification on suspicious activity, e.g. repeated failed logins. Not implemented yet.

---

## 10. Audit Checklist (review template)

| Area | Check | Status | Note |
| :--- | :--- | :--- | :--- |
| **AuthN** | Are passwords securely hashed? | [x] | bcrypt (cost 12) |
| **AuthN** | Are session tokens opaque, server-side revocable and expiring? | [x] | `app.sessions`, 7 days, `revoked` flag; logout deletes the session server-side |
| **AuthN** | Are session tokens stored only as hashes? | [x] | SHA-256 in `token_hash` (V96) |
| **AuthZ** | Does RLS take effect correctly in the database? | [x] | Verified via rls_audit.sql |
| **Sandbox** | Do Docker MCP servers run under rootless Docker with hardening flags? | [x] | The orchestrator sets the flags at start |
| **Sandbox** | Are package MCP servers (`npx`, `uvx`) isolated? | [ ] | No — they run in the host container; package allowlist only |
| **Sandbox** | Are resource limits (`cpu`, `mem`) enforced? | [x] | Configurable via config |
| **Network** | Is the CSP in the WebUI active and strict? | [x] | Via Fastify Helmet |
| **Network** | Is the URL of remote MCP servers checked against the allowlist? | [x] | At registration (`allowlist.urls`) |
| **Network** | Is outbound traffic from MCP containers restricted? | [ ] | No — no egress control |
| **Network** | Are MCP containers separated from the database? | [ ] | No — same Docker network; protected only by the DB password |
| **Secrets** | Are API keys never handed out to clients? | [x] | Redacted at the API boundary (since 0.5.0) |
| **Secrets** | Are provider keys encrypted at rest in the DB? | [ ] | No — only `secret:` references keep the value out of the database |
| **Input** | Are all API inputs validated against schemas? | [ ] | No — only MCP configurations, chain specs and tool arguments; otherwise checked in the handler |
| **Audit** | Are MCP server starts recorded in the audit log? | [x] | Logging active in the host |
| **Skills** | Is path traversal blocked for skill file access? | [x] | `safeSkillPath()` in SkillService |
| **Skills** | Are skill scope permissions enforced server-side? | [x] | Via RLS + handler check |
| **Skills** | Does skill script execution run isolated from the host? | [ ] | No — cli-tools runs inside the host container |


---

## 11. Known limitations

These limitations are properties of the current design, not vulnerabilities. Anyone who runs Ontheia should know them.

- **An admin account means control over the host.** An admin registers MCP servers, and an MCP server is code that runs. Give admin rights only to people you would trust with the server itself.
- **Package MCP servers and skill scripts run inside the host container.** Servers started with `npx`, `uvx`, `bun` or `python` have no isolation of their own. The same applies to `cli-tools`, which runs skill scripts; its command allowlist includes `node`, `python3` and `uv`. Code in these processes sees the host's environment variables, including provider keys from `secret:` references, and its database access.
- **Row Level Security does not protect against code in the host container.** The host tells the database for each request which user it acts for. Code with the host's database access can act as any user. RLS catches mistakes in queries, not a compromised host.
- **The host controls the Docker daemon.** The host container has the socket of the rootless Docker daemon mounted to start MCP containers. Whoever takes over the host can start containers, with the rights of the unprivileged user that runs Docker.
- **No network separation for MCP containers.** Docker MCP servers run in the same network as the host and the database and may reach the internet. There is no egress control (see section 6).
- **Credentials are stored unencrypted in the database** when entered directly: provider keys from the admin UI and environment values in MCP configurations. Only `secret:NAME` references keep the value out of the database.
- **The session token is kept in `localStorage`.** A successful XSS exposes it; the strict CSP is the safeguard here (see section 2). There is no multi-factor sign-in yet.
- **Prompt injection is not prevented.** A model can follow instructions hidden in a web page, a document or webhook data. Tool approvals are the safeguard: tools that change or send data should require an approval. A manipulated model can call tools that do not.
- **No TLS in the stack.** Host and web UI speak HTTP. For access over an untrusted network, put a reverse proxy with TLS in front, see [Reverse proxy](/en/configuration/04_reverse_proxy/).
- **No alerting.** Suspicious activity such as repeated failed sign-ins is logged, but not reported (see section 9).

---

## 12. Implementation Roadmap (critical weaknesses)

### 1. API hardening (`/runs` & authorization)
- [x] **Strict authentication for `/runs`:** Enforce `requireSession` in the `POST /runs` handler.
- [x] **Agent permission check:** Validate access protection for agents before the run starts.
- [x] **Rate limiting fix:** Ensure consistent rate limiting for all users.
- [x] **Authorized policy lookup:** Secure database lookups for memory policies.

### 2. WebUI & browser security
- [x] **Fastify Helmet integration:** Enable security headers (CSP, HSTS, etc.) via `@fastify/helmet`.
- [x] **Strict CSP:** Restrict `connect-src` to the necessary provider endpoints.
- [x] **Frame & clickjacking protection:** Set `X-Frame-Options` and `X-Content-Type-Options`.

### 3. Session & connection hardening
- [x] **Bearer tokens instead of cookies:** Authentication uses opaque session tokens sent via the `Authorization` header — no cookie flags to tune.
- [x] **CORS restriction:** Switched from `origin: true` to an explicit allowlist.
- [x] **CSRF protection:** Addressed structurally by the move to bearer tokens.

### 4. Database & multi-tenancy (Row Level Security)
- [x] **RLS framework:** Migration `V36` created and `withRls` helper implemented in the backend.
- [x] **Core entities (read/write):**
    - [x] **Chat system:** `GET /chats`, `GET /chats/:id`, `PATCH /chats/:chatId`, `DELETE /chats/:chatId` and automatic isolation of chat messages implemented via RLS.
    - [x] **Project management:** Full RLS protection for projects (`GET`, `POST`, `PATCH`, `DELETE`).
    - [x] **Agent management:** `GET /agents`, `POST /agents`, `PATCH /agents/:id`, `DELETE /agents/:id` use `withRls`. Visibilities (public/private) are enforced at DB level through policies.
- [x] **History & settings:**
    - [x] **Run logs:** Access to `/runs/:id` and `/runs/recent` secured via RLS. `requireSession` added for all run endpoints.
    - [x] **User settings:** Personal settings and profile data (`/auth/me`) protected via RLS.
- [x] **Extended resources:**
    - [x] **Chain protection:** RLS policies for `app.chains` and `app.chain_versions` implemented (`V37`) and all routes switched to `withRls`.
    - [x] **Task isolation:** `app.tasks` extended with `owner_id` and secured via RLS.
- [x] **Vector data & memory:**
    - [x] **RLS for the `vector` schema:** Namespace isolation at DB level implemented via `owner_id` and RLS policies. `MemoryAdapter` and API routes were switched to `withRls`.
- [x] **Completion & validation:**
    - [x] **Security audit:** Systematic test runs to verify tenant separation completed successfully (`scripts/rls_audit.sql`). Recursion errors in policies fixed.
    - [x] **RLS cleanup:** Redundant filters reviewed; RLS enforcement enabled via `FORCE ROW LEVEL SECURITY`.


### 5. Observability & auditing
- [x] **Security auditing:** Logging of unauthorized access attempts.
- [x] **Security monitoring & dashboard (minimal solution):**
    *   **Backend integration:** Done. `GET /memory/stats` returns aggregated security warnings.
    *   **Admin console:** Done. Monitoring widgets integrated into "Memory & Audit".
    *   **User info:** Done. Separation between admin status and user status preserved.
