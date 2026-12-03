# MCP Server Basics

Ontheia uses the **Model Context Protocol (MCP)** to establish a standardized connection between AI models and external resources (databases, APIs, local files).

## The Role of Ontheia as Host

In the Ontheia architecture, the **Host Service** acts as an MCP client (or host). It is responsible for:
- **Starting and stopping** the server processes.
- **Isolation** (sandboxing) of the servers.
- **Discovery** of the tools offered by the server.
- **Mediation** of tool calls between the LLM and the respective MCP server.

## Types of MCP Servers

Ontheia distinguishes between three types of servers:
1. **Stored Servers:** Permanently configured servers stored in the database.
2. **Temporary Servers:** Short-term started servers (e.g., via dry run) that are not persistently stored.
3. **Internal Servers:** System servers firmly integrated into the host code that do not require manual process configuration. Examples: `memory` (long-term memory), `scheduler` (schedule creation by agents), `delegation` (agent delegation), `skills` (Agent Skills — activation and management of skill modules).

---

## System MCP Server: cli-tools

The `cli-tools` server (`host/mcp-servers/cli-server/cli_server.py`) is a Python-based MCP server that gives agents controlled access to shell commands and skill scripts. The installer registers it automatically as a stored server with auto-start (it is required by the skill-creator skill); it runs as a host-container subprocess and inherits the container environment (including `DATABASE_URL`).

### Tools

| Tool | Description |
| --- | --- |
| `execute` | Runs an allowed shell command. |
| `run_skill_script` | Executes a script bundled in a skill directory (path-bounded). Interpreter auto-detected: `.py` → `uv run`, `.sh` → `bash`, `.js` → `node`. Runs synchronously with a 30 s timeout by default; with `background: true` it runs detached instead (see below). |
| `background_status` | Checks on a background run: running/done, the exit code (once known), and the last lines of the log file. With `wait_seconds` the call blocks until the run finishes or the wait expires. |
| `background_stop` | Stops a running background run with SIGTERM — the whole process tree (verifies the PID against the recorded command line first). |
| `list_commands` | Returns the list of currently allowed commands with descriptions. |
| `list_logs` | Lists available Ontheia log files. |
| `read_log` | Reads a log file with optional text/level filter. |

### Background mode for long-running scripts

Synchronous means: the tool call blocks the agent run until the script finishes (default timeout 30 s via `COMMAND_TIMEOUT`). For batch jobs that run for minutes to hours (e.g. an OCR pipeline over a folder of images), start `run_skill_script` with `background: true` instead:

- The call returns **immediately** — with `log_file`, `pid`, `started_at`, and the `argv` invoked. The run does not block the agent run.
- The script's stdout and stderr go to a log file under `<skill_dir>/logs/`; each run produces a set of log file plus `.pid` and `.exit` markers. The 20 newest sets are kept; older ones are deleted on the next start.
- Progress is polled via `background_status(log_file)`: `status: running` or `done`, plus the exit code and the last log lines. With `wait_seconds` (up to 50) the call blocks server-side until the run finishes or the wait expires — **one waiting call replaces dozens of quick polls**. A run of a few minutes is monitored in one to three calls; without `wait_seconds` the call returns immediately (as before). The 50 s cap is deliberately below the MCP clients' 60 s deadline — the answer has to arrive before the client timeout.
- The reliable status indicator is the **exit code file**, not the PID: after a container restart a PID can be reused. If a run ends while nobody is watching, the exit code is unknown (`exit_code: null` with a note).
- `background_stop(log_file)` sends SIGTERM to the **whole process tree** — not just the group leader, because `uv run` puts its python child in a separate process group (a plain group kill would miss the actual script and its children, leaving orphaned runs with real API cost behind). Before that, `/proc/<pid>/cmdline` is matched against the recorded `argv` — a reused PID belonging to a foreign process is never killed.
- The synchronous default path is unchanged (30 s); background runs are strictly opt-in. When a synchronous call hits the timeout, the whole process tree is taken down as well — nothing keeps running as an orphan.

Which agents may use the new tools is governed like any tool via the agent configuration (Administration → Agents → tool selection).

### Command Allowlist

The allowed commands and their descriptions are defined in `config/allowlist.cli-commands`. Format:

```
# comment
command: Short description shown by list_commands
command  (no description)
```

This file is the single source of truth — no code change is needed to add, remove, or update commands. The path can be overridden via `ALLOWLIST_CLI_COMMANDS_PATH`. The file is read when the cli-server starts; a change takes effect after it restarts.

What the agent sees of it:

- **Command names** are part of the `execute` tool definition as long as the list holds at most 40 commands, so the agent does not have to fetch them first. For a longer list the definition gives only the count and points to `list_commands`.
- **Descriptions** are returned by `list_commands` only. Keep them short, and put rules a command cannot do without at the start.
- **Entries without a program** on the container's search path (not installed, or a pure shell builtin such as `cd`) are not shown. The cli-server reports them in its log at startup.
- `execute` starts the program directly, without a shell. Pipes, redirects and wildcards are not interpreted.

> **Security:** `execute` only accepts commands that appear in the allowlist. The command is given as a name without a path and resolved through the search path; a call with a path is rejected.
>
> **The allowlist is a barrier only without interpreters.** `python3`, `node` and `uv` run arbitrary code and can start any other program from it, so an agent reaches commands that are not on the list. The same holds, to a lesser degree, for `find` (via `-exec`), `awk` and `sed`. With such entries the list is guidance for the agent, and the real boundary is the container: mounted directories, reachable networks, user rights. If you need a hard boundary, for instance for agents that process input from outside, allow none of these commands. `run_skill_script` additionally bounds all paths to the skill directory to prevent traversal attacks.

---

## Package Caches & Installation for uvx/npx Servers

MCP servers started via `uvx` or `npx` (e.g. `nextcloud-mcp-server`, `postgres-mcp`, `markdown2pdf-mcp`) are **not** baked into the Docker image — that would couple every image build to PyPI/npm availability. Instead, the first start downloads into the volume-mounted caches (`/root/.cache/uv`, `/root/.cache/npx`), which survive container recreation.

**Installation before the start.** Before the host starts such a server, it fetches its package without starting the server. For Docker servers it pulls a missing image with `docker pull`. Meanwhile the admin list of MCP servers shows **Installing**.

- **When:** for new servers, after every change of the configuration and after a failed start. Once a server has run with its current configuration, the installation is skipped and the auto-start stays fast.
- **Time limit:** `MCP_INSTALL_TIMEOUT_MS`, default 15 minutes. A failed installation is tried a second time, a timed-out one is not. The server then shows **Error**, and the log excerpt holds the installation output.
- **What is fetched:** the same as the start fetches, with all options (`--with`, `--python`, index …). Only the server itself does not start (`uvx … --from <package> python -c pass`, `npx --package <package> node -e …`).
- **No installation** for servers with other commands (`python`, binaries, remote URL), Docker servers with `--pull=always`, and calls the host cannot take apart safely (e.g. `npx --no-install`). They start as before.

**Starting.** The host then waits up to `MCP_CLIENT_CONNECT_TIMEOUT_MS` (default 5 minutes) for the server to come up. Servers start four at a time, at host start (auto-start) and when started by hand, so one slow download does not hold up the others.

Server configuration recommendations:
- **Pin versions** (e.g. `nextcloud-mcp-server@0.85.1`, `@upstash/context7-mcp@<version>`) so `uvx`/`npx` resolve from the cache instead of checking PyPI/npm on every start. Changing the version changes the configuration and triggers the installation. A running server picks up the change only after a stop and start; until then the admin list shows **Restart needed**. Avoid `@latest`: it makes every start ask the registry and can bring in an untested new version while the system is running.
- **Servers that need a browser** (Playwright) run best as a Docker server: the image brings the browser along, nothing is downloaded at start. See [Compatible MCP Servers](/en/getting-started/03_compatible-mcp-servers/).
- For `markdown2pdf-mcp`: use `npx -y markdown2pdf-mcp` (not `npx --no-install`, which requires a global npm install).
