---
title: Compatible MCP Servers
---

The following MCP servers have been tested with Ontheia and work out of the box.

> **Note:** Using an MCP server that isn't listed here and it works? Let us know via [GitHub Discussions](https://github.com/Ontheia/ontheia/discussions).

> **Versions:** Some examples use `@latest` for brevity. In production, pin a version (`package@1.2.3`): `@latest` makes every start ask the registry and can bring in an untested release. See [MCP Basics › Package Caches](/en/admin/mcp-server/01_basics/).

---

## Documents & Files

| Server | Description | Repository |
|---|---|---|
| **excel-mcp-server** | Read and edit Excel files | [github.com/haris-musa/excel-mcp-server](https://github.com/haris-musa/excel-mcp-server) |
| **office-word-mcp-server** | Read and edit Word documents | [github.com/GongRzhe/Office-Word-MCP-Server](https://github.com/GongRzhe/Office-Word-MCP-Server) |
| **markdown2pdf-mcp** | Convert Markdown to PDF | [github.com/2b3pro/markdown2pdf-mcp](https://github.com/2b3pro/markdown2pdf-mcp) |
| **mcp_pdf_reader** | Read and analyze PDF files | [github.com/karateboss/mcp_pdf_reader](https://github.com/karateboss/mcp_pdf_reader) |
| **pdf-reader-mcp** | Read and analyze PDF files | [github.com/SylphxAI/pdf-reader-mcp](https://github.com/SylphxAI/pdf-reader-mcp) |
| **pdfnative-mcp** | Create, sign (PAdES), verify and transform PDFs — PDF/A, forms, barcodes | [github.com/Nizoka/pdfnative-mcp](https://github.com/Nizoka/pdfnative-mcp) |
| **filesystem** | Read and write the local file system | [github.com/modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem) |
| **mcp-server-whisper** | Audio transcription via OpenAI Whisper | [github.com/arcaputo3/mcp-server-whisper](https://github.com/arcaputo3/mcp-server-whisper) |
| **Markdownify MCP Server** | Convert web pages, PDFs and documents to Markdown | [github.com/zcaceres/markdownify-mcp](https://github.com/zcaceres/markdownify-mcp) |
| **mcpvault** | Read and search an Obsidian vault (Markdown notes) | [github.com/bitbonsai/mcpvault](https://github.com/bitbonsai/mcpvault) |

<details>
<summary>⚙ excel-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "excel": {
      "command": "uvx",
      "args": [
        "excel-mcp-server",
        "stdio"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `excel-mcp-server`

</details>

<details>
<summary>⚙ office-word-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "office-word": {
      "command": "uvx",
      "args": [
        "--from",
        "office-word-mcp-server",
        "word_mcp_server"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `office-word-mcp-server`

</details>

<details>
<summary>⚙ markdown2pdf-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "markdown2pdf": {
      "command": "npx",
      "args": [
        "--no-install",
        "markdown2pdf-mcp"
      ],
      "env": {
        "M2P_OUTPUT_DIR": "/path/to/output/directory"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `markdown2pdf-mcp`

**`.env`:**
```
M2P_OUTPUT_DIR=/path/to/output/directory
```

</details>

<details>
<summary>⚙ mcp_pdf_reader — Configuration</summary>

```json
{
  "mcpServers": {
    "mcp-pdf-reader": {
      "command": "uvx",
      "args": [
        "--from",
        "git+https://github.com/karateboss/mcp_pdf_reader@main",
        "mcp_pdf_reader"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `git+https://github.com/karateboss/mcp_pdf_reader@main`

</details>

<details>
<summary>⚙ pdf-reader-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "pdf-reader-mcp": {
      "command": "npx",
      "args": ["-y", "@sylphx/pdf-reader-mcp"]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@sylphx/pdf-reader-mcp`

</details>

<details>
<summary>⚙ pdfnative-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "pdfnative": {
      "command": "npx",
      "args": ["-y", "pdfnative-mcp"],
      "env": {
        "PDFNATIVE_MCP_OUTPUT_DIR": "/path/to/output"
      }
    }
  }
}
```

Requires Node.js ≥ 22. `PDFNATIVE_MCP_OUTPUT_DIR` sets where generated PDFs are written. No API keys required — runs fully local.

**Allowlist** (`config/allowlist.packages.npm`): `pdfnative-mcp`

</details>

<details>
<summary>⚙ filesystem — Configuration</summary>

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/path/to/directory"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@modelcontextprotocol/server-filesystem`

> The path in `args` defines the allowed root directory. Multiple paths can be added as additional arguments.

</details>

<details>
<summary>⚙ mcp-server-whisper — Configuration</summary>

```json
{
  "mcpServers": {
    "whisper": {
      "command": "uvx",
      "args": ["mcp-server-whisper"],
      "env": {
        "OPENAI_API_KEY": "secret:OPENAI_API_KEY",
        "AUDIO_FILES_PATH": "/path/to/audio/files"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp-server-whisper`

**`.env`:**
```
OPENAI_API_KEY=sk-...
AUDIO_FILES_PATH=/path/to/audio/files
```

> The server uses the OpenAI Whisper API to transcribe audio files. An OpenAI API key is required.

</details>

<details>
<summary>⚙ mcpvault — Configuration</summary>

```json
{
  "mcpServers": {
    "mcpvault": {
      "command": "npx",
      "args": ["@bitbonsai/mcpvault@latest", "/path/to/vault"]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@bitbonsai/mcpvault`

> No API key required. The path points to the vault directory (folder with Markdown files). Works without the Obsidian app running.

</details>

<details>
<summary>⚙ Markdownify MCP Server — Configuration</summary>

Clone and build the package locally:

```bash
git clone https://github.com/zcaceres/markdownify-mcp
cd markdownify-mcp
bun install && bun run build
```

```json
{
  "mcpServers": {
    "markdownify": {
      "command": "bun",
      "args": ["/path/to/markdownify-mcp/dist/index.js"],
      "env": {
        "MARKITDOWN_PATH": "/path/to/markdownify-mcp/markitdown-uvx.sh"
      }
    }
  }
}
```

> Adjust the paths to the directory where you cloned the repository. Prerequisite: [Bun](https://bun.sh) is installed.

</details>

---

## Productivity & Tasks

| Server | Description | Repository |
|---|---|---|
| **mcp-tasks** | Task management | [github.com/flesler/mcp-tasks](https://github.com/flesler/mcp-tasks) |
| **mcp-taskmanager** | Advanced task management | [github.com/kazuph/mcp-taskmanager](https://github.com/kazuph/mcp-taskmanager) |
| **notion-mcp-server** | Read and edit Notion pages and databases | [github.com/makenotion/notion-mcp-server](https://github.com/makenotion/notion-mcp-server) |
| **caldav-mcp** | Calendar via CalDAV (e.g. Nextcloud Calendar) | [github.com/dominik1001/caldav-mcp](https://github.com/dominik1001/caldav-mcp) |
| **time** | Current time and timezone conversion | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/time) |

<details>
<summary>⚙ mcp-tasks — Configuration</summary>

```json
{
  "mcpServers": {
    "mcp-tasks": {
      "command": "npx",
      "args": ["-y", "mcp-tasks"],
      "env": {
        "TRANSPORT": "stdio",
        "STATUSES": "In Progress,Open,Done,Deferred",
        "STATUS_WIP": "In Progress",
        "STATUS_DONE": "Done",
        "STATUS_TODO": "Open",
        "AUTO_WIP": "true",
        "KEEP_DELETED": "false",
        "PREFIX_TOOLS": "true",
        "INSTRUCTIONS": "Use mcp-tasks tools when you want to organize your tasks"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `mcp-tasks`

</details>

<details>
<summary>⚙ mcp-taskmanager — Configuration</summary>

```json
{
  "mcpServers": {
    "taskmanager": {
      "command": "npx",
      "args": ["-y", "@kazuph/mcp-taskmanager"],
      "env": {
        "TASK_MANAGER_FILE_PATH": "/app/logs/tasks.json"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@kazuph/mcp-taskmanager`

> `TASK_MANAGER_FILE_PATH` defines where the task file is stored. `/app/logs/` is a persistent directory inside the Ontheia container.

</details>

<details>
<summary>⚙ notion-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "notion": {
      "command": "npx",
      "args": ["-y", "@notionhq/notion-mcp-server"],
      "env": {
        "NOTION_API_KEY": "secret:NOTION_API_KEY"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@notionhq/notion-mcp-server`

**`.env`:**
```
NOTION_API_KEY=ntn_...
```

> Create the integration token at [notion.so/my-integrations](https://www.notion.so/my-integrations). Each Notion page the agent should access must be explicitly shared with the integration: open the page → "..." → "Connections" → select integration.

</details>

<details>
<summary>⚙ caldav-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "calendar": {
      "command": "npx",
      "args": ["caldav-mcp"],
      "env": {
        "CALDAV_BASE_URL": "secret:CALDAV_BASE_URL",
        "CALDAV_USERNAME": "secret:CALDAV_USERNAME",
        "CALDAV_PASSWORD": "secret:CALDAV_PASSWORD"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `caldav-mcp`

**`.env`:**
```
CALDAV_BASE_URL=https://nextcloud.example.com/remote.php/dav/calendars/username/calendar-id/
CALDAV_USERNAME=username
CALDAV_PASSWORD=password
```

> The full calendar URL (including calendar ID) can be found in Nextcloud calendar settings under "Internal address".

</details>

<details>
<summary>⚙ time — Configuration</summary>

```json
{
  "mcpServers": {
    "time": {
      "command": "uvx",
      "args": [
        "mcp-server-time"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp-server-time`

</details>

---

## Communication

| Server | Description | Repository |
|---|---|---|
| **email-mcp** | Send and receive emails (IMAP + SMTP) | [github.com/codefuturist/email-mcp](https://github.com/codefuturist/email-mcp) |
| **mcp-email-server** | Send and receive emails | [github.com/Wh1isper/mcp-email-server](https://github.com/Wh1isper/mcp-email-server) |
| **ntfy-me-mcp** | Send push notifications via ntfy | [github.com/gitmotion/ntfy-me-mcp](https://github.com/gitmotion/ntfy-me-mcp) |
| **Bluesky Context Server** | Read and create Bluesky posts | [github.com/brianellin/bsky-mcp-server](https://github.com/brianellin/bsky-mcp-server) |
| **slack-mcp-server** (korotovsky) | Read and write Slack messages and channels | [github.com/korotovsky/slack-mcp-server](https://github.com/korotovsky/slack-mcp-server) |
| **slack-mcp-server** (zencoderai) | Read and write Slack messages and channels | [github.com/zencoderai/slack-mcp-server](https://github.com/zencoderai/slack-mcp-server) |

<details>
<summary>⚙ email-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "email-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "@codefuturist/email-mcp",
        "stdio"
      ],
      "env": {
        "MCP_EMAIL_ADDRESS": "secret:MCP_EMAIL_ADDRESS",
        "MCP_EMAIL_PASSWORD": "secret:MCP_EMAIL_PASSWORD",
        "MCP_EMAIL_IMAP_HOST": "secret:MCP_EMAIL_IMAP_HOST",
        "MCP_EMAIL_SMTP_HOST": "secret:MCP_EMAIL_SMTP_HOST"
      }
    }
  }
}
```

The IMAP and SMTP hosts belong to your own email provider; password and address are kept as secrets.

**Allowlist** (`config/allowlist.packages.npm`): `@codefuturist/email-mcp`

**`.env`:**
```
MCP_EMAIL_ADDRESS=user@example.com
MCP_EMAIL_PASSWORD=password
MCP_EMAIL_IMAP_HOST=imap.example.com
MCP_EMAIL_SMTP_HOST=smtp.example.com
```

</details>

<details>
<summary>⚙ mcp-email-server — Configuration</summary>

```json
{
  "mcpServers": {
    "zerolib-email": {
      "command": "uvx",
      "args": [
        "mcp-email-server@latest",
        "stdio"
      ],
      "env": {
        "MCP_EMAIL_SERVER_EMAIL_ADDRESS": "secret:MCP_EMAIL_SERVER_EMAIL_ADDRESS",
        "MCP_EMAIL_SERVER_FULL_NAME": "secret:MCP_EMAIL_SERVER_FULL_NAME",
        "MCP_EMAIL_SERVER_ACCOUNT_NAME": "secret:MCP_EMAIL_SERVER_ACCOUNT_NAME",
        "MCP_EMAIL_SERVER_USER_NAME": "secret:MCP_EMAIL_SERVER_USER_NAME",
        "MCP_EMAIL_SERVER_PASSWORD": "secret:MCP_EMAIL_SERVER_PASSWORD",
        "MCP_EMAIL_SERVER_IMAP_HOST": "secret:MCP_EMAIL_SERVER_IMAP_HOST",
        "MCP_EMAIL_SERVER_IMAP_PORT": "993",
        "MCP_EMAIL_SERVER_SMTP_HOST": "secret:MCP_EMAIL_SERVER_SMTP_HOST",
        "MCP_EMAIL_SERVER_SMTP_PORT": "465"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp-email-server@latest`

**`.env`:**
```
MCP_EMAIL_SERVER_EMAIL_ADDRESS=user@example.com
MCP_EMAIL_SERVER_FULL_NAME=First Last
MCP_EMAIL_SERVER_ACCOUNT_NAME=My Email Account
MCP_EMAIL_SERVER_USER_NAME=user@example.com
MCP_EMAIL_SERVER_PASSWORD=password
MCP_EMAIL_SERVER_IMAP_HOST=imap.example.com
MCP_EMAIL_SERVER_IMAP_PORT=993
MCP_EMAIL_SERVER_SMTP_HOST=smtp.example.com
MCP_EMAIL_SERVER_SMTP_PORT=465
```

</details>

<details>
<summary>⚙ ntfy-me-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "ntfy-me-mcp": {
      "command": "npx",
      "args": ["-y", "ntfy-me-mcp"],
      "env": {
        "NTFY_URL": "secret:NTFY_URL",
        "NTFY_TOPIC": "secret:NTFY_TOPIC"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `ntfy-me-mcp`

**`.env`:**
```
NTFY_URL=https://ntfy.sh
NTFY_TOPIC=my-topic
```

> For self-hosted ntfy, set `NTFY_URL` to your own instance.

</details>

<details>
<summary>⚙ Bluesky Context Server — Configuration</summary>

```json
{
  "mcpServers": {
    "bluesky": {
      "command": "docker",
      "args": [
        "run", "--rm", "-i", "--read-only",
        "-e", "BLUESKY_IDENTIFIER",
        "-e", "BLUESKY_APP_PASSWORD",
        "-e", "BLUESKY_SERVICE_URL",
        "bsky-mcp-server:latest"
      ],
      "env": {
        "BLUESKY_IDENTIFIER": "secret:BLUESKY_IDENTIFIER",
        "BLUESKY_APP_PASSWORD": "secret:BLUESKY_APP_PASSWORD",
        "BLUESKY_SERVICE_URL": "https://bsky.social"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.images`): `bsky-mcp-server:latest`

**`.env`:**
```
BLUESKY_IDENTIFIER=user.bsky.social
BLUESKY_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
BLUESKY_SERVICE_URL=https://bsky.social
```

> The image `bsky-mcp-server:latest` must be built locally against the rootless Docker daemon. Create the app password under Bluesky → Settings → App Passwords.

</details>

<details>
<summary>⚙ slack-mcp-server (korotovsky) — Configuration</summary>

```json
{
  "mcpServers": {
    "slack": {
      "command": "npx",
      "args": ["-y", "slack-mcp-server", "--transport", "stdio"],
      "env": {
        "SLACK_MCP_XOXB_TOKEN": "secret:SLACK_MCP_XOXB_TOKEN"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `slack-mcp-server`

**`.env`:**
```
SLACK_MCP_XOXB_TOKEN=xoxb-...
```

> Required bot token scopes: `channels:read`, `groups:read`, `im:read`, `mpim:read`, `channels:history`, `users:read`. `SLACK_MCP_XOXP_TOKEN` must not be set — otherwise the server prefers the user token and ignores the bot token.

</details>

<details>
<summary>⚙ slack-mcp-server (zencoderai) — Configuration</summary>

```json
{
  "mcpServers": {
    "slack": {
      "command": "npx",
      "args": ["-y", "@zencoderai/slack-mcp-server"],
      "env": {
        "SLACK_BOT_TOKEN": "secret:SLACK_BOT_TOKEN"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@zencoderai/slack-mcp-server`

**`.env`:**
```
SLACK_BOT_TOKEN=xoxb-...
```

</details>

---

## Search & Web

| Server | Description | Repository |
|---|---|---|
| **fetch** | Fetch and process web content | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/fetch) |
| **brave-search-mcp-server** | Web search via Brave Search API | [github.com/brave/brave-search-mcp-server](https://github.com/brave/brave-search-mcp-server) |
| **exa-mcp-server** | AI-powered web search via Exa | [github.com/exa-labs/exa-mcp-server](https://github.com/exa-labs/exa-mcp-server) |
| **duckduckgo-mcp-server** | Web search via DuckDuckGo (no API key) | [github.com/nickclyde/duckduckgo-mcp-server](https://github.com/nickclyde/duckduckgo-mcp-server) |
| **mcp_weather_server** | Retrieve weather data | [github.com/isdaniel/mcp_weather_server](https://github.com/isdaniel/mcp_weather_server) |
| **Playwright MCP** | Browser automation and web scraping | [github.com/microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) |
| **Context7** | Up-to-date library documentation for coding agents | [github.com/upstash/context7](https://github.com/upstash/context7) |

<details>
<summary>⚙ fetch — Configuration</summary>

```json
{
  "mcpServers": {
    "fetch": {
      "command": "uvx",
      "args": [
        "mcp-server-fetch"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp-server-fetch`

</details>

<details>
<summary>⚙ brave-search-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@brave/brave-search-mcp-server"],
      "env": {
        "BRAVE_API_KEY": "secret:BRAVE_API_KEY"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@brave/brave-search-mcp-server`

**`.env`:**
```
BRAVE_API_KEY=your-key
```

> Free API key available at [brave.com/search/api](https://brave.com/search/api/) (2,000 requests/month).

</details>

<details>
<summary>⚙ exa-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "exa": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://mcp.exa.ai/mcp?exaApiKey=YOUR_EXA_API_KEY"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `mcp-remote`

> Create your API key at [dashboard.exa.ai](https://dashboard.exa.ai) and insert it directly into the URL.

</details>

<details>
<summary>⚙ duckduckgo-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "ddg-search": {
      "command": "uvx",
      "args": [
        "--with", "duckduckgo-mcp-server[browser]",
        "duckduckgo-mcp-server"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `duckduckgo-mcp-server`, `duckduckgo-mcp-server[browser]`

> DuckDuckGo requires no API key — runs without further configuration.
>
> The `[browser]` extra is needed: DuckDuckGo blocks the default HTTP client by its TLS fingerprint and then returns no results. With the extra, the server falls back to a client that imitates Chrome's TLS handshake (`curl_cffi`). Without it, searches often end with "No results … bot detection".

</details>

<details>
<summary>⚙ mcp_weather_server — Configuration</summary>

```json
{
  "mcpServers": {
    "weather": {
      "command": "uvx",
      "args": [
        "mcp_weather_server"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp_weather_server`

</details>

<details>
<summary>⚙ Playwright MCP — Configuration</summary>

**Recommended: as a Docker server.** The official image brings headless Chromium along, so nothing is downloaded when the server starts:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "--tmpfs", "/tmp:rw,nosuid,nodev,size=64m",
        "--tmpfs", "/home/node:rw,nosuid,nodev,size=256m,mode=1777",
        "mcr.microsoft.com/playwright/mcp"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.images`): `mcr.microsoft.com/playwright/mcp`

The container's file system is read-only, but Chromium needs a writable home directory, so `/home/node` gets a `tmpfs` of its own. Since the configuration then contains `--tmpfs`, the orchestrator no longer adds `/tmp` itself, which is why the `/tmp` line is included. With the default limits (512 MB, 1 CPU) the server loads simple pages; for heavy pages, raise the limits in `config/orchestrator.hardening.json`.

Pull the image once beforehand (`docker pull mcr.microsoft.com/playwright/mcp`) so the first start does not wait for the download. The image supports headless Chromium only.

**Alternative: via npx** with the npm package `@playwright/mcp`. Playwright then downloads its browser (about 700 MB) into `~/.cache/ms-playwright` on first use; without a volume for that directory the download repeats after every container update:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@<version>", "--headless", "--browser", "chromium", "--no-sandbox"]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@playwright/mcp`

</details>

<details>
<summary>⚙ Context7 — Configuration</summary>

```json
{
  "mcpServers": {
    "context7": {
      "command": "npx",
      "args": ["-y", "@upstash/context7-mcp@latest"],
      "env": {
        "CONTEXT7_API_KEY": "secret:CONTEXT7_API_KEY"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@upstash/context7-mcp@latest`

**`.env`:**
```
CONTEXT7_API_KEY=your-key
```

</details>

---

## Development & Code

| Server | Description | Repository |
|---|---|---|
| **github-mcp-server** | Manage GitHub issues, PRs, and repositories | [github.com/github/github-mcp-server](https://github.com/github/github-mcp-server) |
| **sequential-thinking** | Step-by-step reasoning for complex tasks | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/sequentialthinking) |

<details>
<summary>⚙ github-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "github": {
      "command": "docker",
      "args": [
        "run", "--rm", "-i", "--read-only",
        "-e", "GITHUB_PERSONAL_ACCESS_TOKEN",
        "ghcr.io/github/github-mcp-server"
      ],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "secret:GITHUB_TOKEN"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.images`): `ghcr.io/github/github-mcp-server`

**`.env`:**
```
GITHUB_TOKEN=ghp_...
```

> Create the token at GitHub → Settings → Developer settings → Personal access tokens. Required scopes depend on usage: `repo`, `issues`, `pull_requests`.

</details>

<details>
<summary>⚙ sequential-thinking — Configuration</summary>

```json
{
  "mcpServers": {
    "sequential-thinking": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@modelcontextprotocol/server-sequential-thinking`

</details>

---

## Databases

| Server | Description | Repository |
|---|---|---|
| **postgres-mcp** | Query and manage PostgreSQL databases | [github.com/crystaldba/postgres-mcp](https://github.com/crystaldba/postgres-mcp) |
| **mcp-server-sqlite** | Query and manage SQLite databases | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/sqlite) |
| **mcp-server-mysql** | Query and manage MySQL databases | [github.com/benborla/mcp-server-mysql](https://github.com/benborla/mcp-server-mysql) |
| **mcp-sqlite** | Query and manage SQLite databases | [github.com/panasenco/mcp-sqlite](https://github.com/panasenco/mcp-sqlite) |

<details>
<summary>⚙ mcp-server-sqlite — Configuration</summary>

```json
{
  "mcpServers": {
    "sqlite": {
      "command": "uvx",
      "args": [
        "mcp-server-sqlite",
        "--db-path",
        "/path/to/database.db"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp-server-sqlite`

> Adjust the path to your SQLite database file in `--db-path`. The file will be created if it does not exist yet.

</details>

<details>
<summary>⚙ mcp-sqlite — Configuration</summary>

```json
{
  "mcpServers": {
    "sqlite": {
      "command": "uvx",
      "args": [
        "mcp-sqlite",
        "/path/to/database.db"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `mcp-sqlite`

</details>

<details>
<summary>⚙ mcp-server-mysql — Configuration</summary>

```json
{
  "mcpServers": {
    "mysql": {
      "command": "npx",
      "args": ["-y", "@benborla29/mcp-server-mysql@latest"],
      "env": {
        "MYSQL_HOST": "secret:MYSQL_HOST",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "secret:MYSQL_USER",
        "MYSQL_PASS": "secret:MYSQL_PASS",
        "MYSQL_DB": "secret:MYSQL_DB"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@benborla29/mcp-server-mysql`

**`.env`:**
```
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=username
MYSQL_PASS=password
MYSQL_DB=database_name
```

</details>

<details>
<summary>⚙ postgres-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "postgres-full": {
      "command": "uvx",
      "args": [
        "postgres-mcp",
        "--access-mode=restricted"
      ],
      "env": {
        "DATABASE_URI": "secret:DATABASE_URL"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `postgres-mcp`

**`.env`:**
```
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
```

> `--access-mode=restricted` limits write operations and is recommended for production databases. Use `--access-mode=unrestricted` for full access.

</details>

---

## Self-Hosting & Infrastructure

| Server | Description | Repository |
|---|---|---|
| **nextcloud-mcp-server** | Manage Nextcloud files and folders | [github.com/cbcoutinho/nextcloud-mcp-server](https://github.com/cbcoutinho/nextcloud-mcp-server) |
| **paperless-mcp** (baruchiro) | Paperless-ngx document management | [github.com/baruchiro/paperless-mcp](https://github.com/baruchiro/paperless-mcp) |
| **paperless-mcp** (OrellBuehler) | Paperless-ngx 2.x/3.x — search, documents, metadata, read-only mode, tool filtering, 3.x features (versions, merge, PDF edit) | [github.com/OrellBuehler/paperless-mcp](https://github.com/OrellBuehler/paperless-mcp) |
| **jellyfin-mcp** | Control a Jellyfin media server — library, playback, playlists | [github.com/jaredtrent/jellyfin-mcp](https://github.com/jaredtrent/jellyfin-mcp) |

<details>
<summary>⚙ nextcloud-mcp-server — Configuration</summary>

```json
{
  "mcpServers": {
    "nextcloud": {
      "command": "uvx",
      "args": ["nextcloud-mcp-server", "run", "--transport", "stdio"],
      "env": {
        "NEXTCLOUD_HOST": "secret:NEXTCLOUD_HOST",
        "NEXTCLOUD_USERNAME": "secret:NEXTCLOUD_USERNAME",
        "NEXTCLOUD_PASSWORD": "secret:NEXTCLOUD_PASSWORD"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.pypi`): `nextcloud-mcp-server`

**`.env`:**
```
NEXTCLOUD_HOST=https://nextcloud.example.com
NEXTCLOUD_USERNAME=username
NEXTCLOUD_PASSWORD=app-password
```

> **First launch:** `uvx` downloads all dependencies on first start (~150 MB). The launch timeout will be exceeded — but the download continues running in the background. After 2–5 minutes the cache is ready and the server starts immediately on the next attempt.

</details>

<details>
<summary>⚙ paperless-mcp (baruchiro) — Configuration</summary>

```json
{
  "mcpServers": {
    "paperless": {
      "command": "npx",
      "args": ["-y", "@baruchiro/paperless-mcp@latest"],
      "env": {
        "PAPERLESS_URL": "secret:PAPERLESS_URL",
        "PAPERLESS_API_KEY": "secret:PAPERLESS_API_KEY"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@baruchiro/paperless-mcp`

**`.env`:**
```
PAPERLESS_URL=https://paperless.example.com
PAPERLESS_API_KEY=your-api-token
```

> Generate the token at Paperless-NGX → Profile → API Token.
>
> Tested with Paperless-ngx 2.x and 3.4 (server version 2.2.1).

</details>

<details>
<summary>⚙ paperless-mcp (OrellBuehler) — Configuration</summary>

```json
{
  "mcpServers": {
    "paperless3": {
      "command": "npx",
      "args": ["-y", "@orellbuehler/paperless-mcp@1.6.1"],
      "env": {
        "PAPERLESS_URL": "secret:PAPERLESS_URL",
        "PAPERLESS_TOKEN": "secret:PAPERLESS_API_KEY",
        "PAPERLESS_READ_ONLY": "true",
        "PAPERLESS_API_VERSION": "10"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@orellbuehler/paperless-mcp@1.6.1`

**`.env`:**
```
PAPERLESS_URL=https://paperless.example.com
PAPERLESS_API_KEY=your-api-token
```

> Tested with Paperless-ngx 3.4 (API version 10) and server version 1.6.1.
>
> - **Token name:** this server expects `PAPERLESS_TOKEN`, not `PAPERLESS_API_KEY`. Both servers can use the same secret.
> - **Read-only:** `PAPERLESS_READ_ONLY=true` hides every writing tool (64 tools remain). Without it the server offers more than 115 tools, among them `empty_trash`, `update_config`, `delete_document` and `email_document`. For write access, narrow the set with `PAPERLESS_DISABLED_TOOLS` or `PAPERLESS_TOOLSETS`.
> - **API version:** the default is 9 and works with 2.x and 3.x. On 3.x, `10` enables the 3.x tools.
> - **Semantic search and AI workflows** (`EMBEDDINGS_ENABLED`, `run_task`) are off by default; switched on, they send document content to OpenAI or Ollama.
> - **Known limit (1.6.1):** `download_document` returns only the size of a PDF, not the file.

**Variant: read and maintain metadata.** Instead of `PAPERLESS_READ_ONLY`, `PAPERLESS_DISABLED_TOOLS` blocks tools selectively. With the list below, all reading tools remain plus exactly two writing ones: `update_document` (change a document's title, tags, correspondent, document type, storage path) and `add_document_note` (add a note). Deleting, uploading, sending, PDF editing, sharing, users, mail accounts and system settings are blocked. Suited to an agent that reviews and tags incoming documents, for instance through a [trigger](/en/automation/02_triggers/).

```json
{
  "mcpServers": {
    "paperless3": {
      "command": "npx",
      "args": ["-y", "@orellbuehler/paperless-mcp@1.6.1"],
      "env": {
        "PAPERLESS_URL": "secret:PAPERLESS_URL",
        "PAPERLESS_TOKEN": "secret:PAPERLESS_API_KEY",
        "PAPERLESS_API_VERSION": "10",
        "PAPERLESS_DISABLED_TOOLS": "delete_document,upload_document,delete_document_note,bulk_edit_documents,bulk_set_object_permissions,create_correspondent,update_correspondent,delete_correspondent,create_document_type,update_document_type,delete_document_type,create_tag,update_tag,delete_tag,create_saved_view,update_saved_view,create_storage_path,update_storage_path,delete_storage_path,create_custom_field,update_custom_field,auto_classify_document,bulk_tag_by_content,upload_from_url,create_user,update_user,create_group,update_group,create_workflow,update_workflow,upload_document_version,set_document_version_label,delete_document_version,bulk_download_documents,extract_document_pages,rotate_documents,merge_documents,edit_pdf_document,remove_document_password,reprocess_documents,create_mail_account,update_mail_account,process_mail_account,create_mail_rule,update_mail_rule,create_share_link,create_share_link_bundle,rebuild_share_link_bundle,email_document,email_documents,update_config,restore_from_trash,empty_trash,acknowledge_tasks,run_task,sync_embeddings"
      }
    }
  }
}
```

> - **Block list, not allow list:** anything not on the list is allowed. If a new server version brings another writing tool, it is available at once. Pin the version (`@1.6.1`) and check the list against the new tools before every update.
> - **Extra safeguard:** do not permanently allow the two writing tools for the agent while its results are still being checked; every call then waits for your approval, in the inbox for unattended runs.

</details>

<details>
<summary>⚙ jellyfin-mcp — Configuration</summary>

```json
{
  "mcpServers": {
    "jellyfin": {
      "command": "npx",
      "args": ["-y", "@jaredtrent/jellyfin-mcp"],
      "env": {
        "JELLYFIN_URL": "secret:JELLYFIN_URL",
        "JELLYFIN_API_KEY": "secret:JELLYFIN_API_KEY"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@jaredtrent/jellyfin-mcp`

**`.env`:**
```
JELLYFIN_URL=http://jellyfin.example.com:8096
JELLYFIN_API_KEY=your-api-key
```

> Create the API key in the Jellyfin dashboard under *Administration → API Keys*. Use `--read-only` to restrict to read access, `--disable-destructive` to block delete/restart/shutdown.

</details>

