# Security & Sandboxing

Ontheia places the highest priority on the secure execution of third-party code.

## 1. Allowlists (Security Lists)
Before a process is started, the orchestrator verifies compliance with global security lists. These are located in the `config/` directory in the project root.

### Available Lists:
- **Docker Images (`config/allowlist.images`):** Names or patterns of permitted Docker images (e.g., `node:20-alpine`, `python:3.11-slim`). Every image used in an MCP configuration must be listed here.
- **npm Packages (`config/allowlist.packages.npm`):** Names of packages that may be executed via `npx` (e.g., `@modelcontextprotocol/server-filesystem`).
- **Python Packages (`config/allowlist.packages.pypi`):** Names of packages for `uvx` (e.g., `mcp-server-git`). Every package `uvx` installs is checked:
  - the main package, that is the value of `--from` or else the first argument that is neither an option nor an option's value (`--overrides file.txt` and `--overrides=file.txt` are treated alike);
  - every package from `--with` or `-w`, exactly as written in the configuration (`mcp<2` needs the entry `mcp<2`).
  Entries match exactly, version specifiers included: `postgres-mcp` does not allow `postgres-mcp==0.3.0`. For any version a pattern such as `postgres-mcp==*` works. Ontheia does not check the contents of a `--with-requirements` file.
- **On auto-start** each configuration is checked on its own. A rejected configuration does not start and shows "Start failed" in the admin console; the other servers start regardless.
- **Bun Packages (`config/allowlist.packages.bun`):** Names of packages that may be executed via `bunx`.
- **Remote MCP servers (`config/allowlist.urls`):** Defines at which addresses (host and port) an MCP server may be connected over HTTP/SSE. The check happens at registration. What a running server sends to the network itself is not filtered by this list.

### When and How to Add Entries?
- **When:** Whenever a new MCP server is added that uses a previously unknown image or package, or is connected over HTTP/SSE at a new address.
- **How:** Enter the exact name (or a supported pattern) in the respective file. One entry per line is allowed. Comments can be prefixed with `#`.
- **Activation:** Changes to allowlists generally require a restart of the host service or the affected MCP server to take effect.

## 2. Docker or package: where an MCP server runs
- **Docker servers** (`"command": "docker"` with `docker run`) run in a container of their own. Since Ontheia uses **Docker Rootless**, even a process that escapes the container has no root privileges on the host system.
- **Package servers** (`npx`, `uvx`, `bun`, `python`) run as a process inside the host container. They have no isolation of their own and see the host's file system, environment and network. Only the package allowlist applies to them. Servers from an untrusted source therefore belong in a Docker container.

## 3. Hardening Profiles
For Docker servers, the orchestrator sets these flags at start. A server's own args add to them: its own `--tmpfs` for another directory leaves `/tmp` alone, its own `--cap-drop` comes on top of `ALL`. Only a value for the same purpose replaces the default, such as its own `--memory` or its own `--tmpfs /tmp`.
- **Read-Only FS:** The container's file system is write-protected (except `/tmp`, 64 MB).
- **Drop Capabilities:** All Linux capabilities are revoked.
- **No New Privileges:** Prevents processes from gaining elevated privileges.
- **Resource Limits:** 1 CPU, 512 MB RAM, 256 processes (PIDs).

These are the built-in defaults. An admin enters different values in `config/orchestrator.hardening.json`. Each key under `defaults` replaces its default as a whole; keys that are missing keep it. A template with all keys is in `config/orchestrator.hardening.example.json`. `"readOnlyRootFilesystem": false` turns the read-only file system off, for example for a server that has to write to its own file system.

Optionally, `network.name` sets a Docker network. The orchestrator then attaches containers to it and rejects configurations with a different network. Without an entry, containers land in Docker's default network. The name of the compose network depends on the project directory; for `~/ontheia` it is `ontheia_ontheia-net`.

## 4. Writable Volume Mounts (allowedWritableVolumes)

By default, the validator rejects any Docker volume mount that does not include the `ro` (read-only) flag. For MCP servers that require persistent write access to a specific host directory (e.g., for storing email attachments), the admin can configure a whitelist of permitted host paths.

### Configuration in `config/orchestrator.hardening.json`

```json
{
  "defaults": {
    "allowedWritableVolumes": [
      "/home/user/.local/share/mcp-mail/attachments"
    ]
  }
}
```

Only paths listed exactly here may be used as writable volumes (`-v /host/path:/container/path:rw`) in an MCP configuration. All other volume mounts without `ro` are still treated as errors and prevent the server from starting.

### Important Notes
- The whitelist resides exclusively in the admin-controlled hardening file — users cannot override it.
- The host path must exist on the Docker host and be accessible to the Docker daemon. With rootless Docker, this is the home directory of the respective user.
- A restart of the Ontheia host container is required after any change to `orchestrator.hardening.json`.
- After changes to the MCP server configuration (e.g., adding the volume mount to the args), the server must be re-registered and restarted in the admin UI.
