# Dry-Run Mode for MCP Servers

## Request
```
POST /servers/start
Authorization: Bearer <admin token>

{
  "dryRun": true,
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "mcp-server-filesystem", "/mnt/docs"],
      "env": {
        "API_KEY": "secret:FILESYSTEM_API_KEY"
      }
    }
  }
}
```

## Response
- HTTP 200 for a successful dry run
- Example:
```json
{
  "status": "dry_run",
  "preview": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "mcp-server-filesystem", "/mnt/docs"],
      "env": {
        "API_KEY": "***"
      },
      "missingSecrets": ["API_KEY"]
    }
  },
  "launch": {
    "filesystem": "missing_secrets"
  },
  "warnings": [
    "Server filesystem: Secrets API_KEY could not be resolved."
  ]
}
```

## Notes
- A dry run starts no processes; all validations (allowlist, hardening, rootless checks) still run.
- Missing secrets are returned in `missingSecrets` and as warnings.
- After a dry run, clients can add the missing secrets and start again without `dryRun`.
