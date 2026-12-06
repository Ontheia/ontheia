---
title: Kompatible MCP-Server
---

Die folgenden MCP-Server wurden mit Ontheia getestet und funktionieren out-of-the-box.

> **Hinweis:** Du verwendest einen MCP-Server der hier nicht aufgeführt ist und er funktioniert? Wir freuen uns über einen [Hinweis via GitHub](https://github.com/Ontheia/ontheia/discussions).

> **Versionen:** Einige Beispiele nutzen der Kürze halber `@latest`. Im Betrieb besser eine Version festlegen (`paket@1.2.3`): Mit `@latest` fragt jeder Start die Registry, und es kann eine ungeprüfte Version kommen. Siehe [MCP-Grundlagen › Paket-Caches](/de/admin/mcp-server/01_basics/).

---

## Dokumente & Dateien

| Server | Beschreibung | Repository |
|---|---|---|
| **excel-mcp-server** | Excel-Dateien lesen und bearbeiten | [github.com/haris-musa/excel-mcp-server](https://github.com/haris-musa/excel-mcp-server) |
| **office-word-mcp-server** | Word-Dokumente lesen und bearbeiten | [github.com/GongRzhe/Office-Word-MCP-Server](https://github.com/GongRzhe/Office-Word-MCP-Server) |
| **markdown2pdf-mcp** | Markdown zu PDF konvertieren | [github.com/2b3pro/markdown2pdf-mcp](https://github.com/2b3pro/markdown2pdf-mcp) |
| **mcp_pdf_reader** | PDF-Dateien lesen und analysieren | [github.com/karateboss/mcp_pdf_reader](https://github.com/karateboss/mcp_pdf_reader) |
| **pdf-reader-mcp** | PDF-Dateien lesen und analysieren (Node ≥ 20) | [github.com/SylphxAI/pdf-reader-mcp](https://github.com/SylphxAI/pdf-reader-mcp) |
| **pdfnative-mcp** | PDFs erstellen, signieren (PAdES), prüfen und umwandeln — PDF/A, Formulare, Barcodes | [github.com/Nizoka/pdfnative-mcp](https://github.com/Nizoka/pdfnative-mcp) |
| **filesystem** | Lokales Dateisystem lesen und schreiben | [github.com/modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem) |
| **mcp-server-whisper** | Audio-Transkription via OpenAI Whisper | [github.com/arcaputo3/mcp-server-whisper](https://github.com/arcaputo3/mcp-server-whisper) |
| **Markdownify MCP Server** | Webseiten, PDFs und Dokumente zu Markdown konvertieren | [github.com/zcaceres/markdownify-mcp](https://github.com/zcaceres/markdownify-mcp) |
| **mcpvault** | Obsidian-Vault (Markdown-Notizen) lesen und durchsuchen | [github.com/bitbonsai/mcpvault](https://github.com/bitbonsai/mcpvault) |

<details>
<summary>⚙ excel-mcp-server — Konfiguration</summary>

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
<summary>⚙ office-word-mcp-server — Konfiguration</summary>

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
<summary>⚙ markdown2pdf-mcp — Konfiguration</summary>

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
        "M2P_OUTPUT_DIR": "/pfad/zum/ausgabeverzeichnis"
      }
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `markdown2pdf-mcp`

**`.env`:**
```
M2P_OUTPUT_DIR=/pfad/zum/ausgabeverzeichnis
```

</details>

<details>
<summary>⚙ mcp_pdf_reader — Konfiguration</summary>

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
<summary>⚙ pdf-reader-mcp — Konfiguration</summary>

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
<summary>⚙ pdfnative-mcp — Konfiguration</summary>

```json
{
  "mcpServers": {
    "pdfnative": {
      "command": "npx",
      "args": ["-y", "pdfnative-mcp"],
      "env": {
        "PDFNATIVE_MCP_OUTPUT_DIR": "/pfad/zur/ausgabe"
      }
    }
  }
}
```

Benötigt Node.js ≥ 22. `PDFNATIVE_MCP_OUTPUT_DIR` legt fest, wohin erzeugte PDFs geschrieben werden. Keine API-Keys nötig — läuft vollständig lokal.

**Allowlist** (`config/allowlist.packages.npm`): `pdfnative-mcp`

</details>

<details>
<summary>⚙ filesystem — Konfiguration</summary>

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/pfad/zum/verzeichnis"
      ]
    }
  }
}
```

**Allowlist** (`config/allowlist.packages.npm`): `@modelcontextprotocol/server-filesystem`

> Der Pfad in `args` legt das erlaubte Wurzelverzeichnis fest. Mehrere Pfade können als weitere Argumente angegeben werden.

</details>

<details>
<summary>⚙ mcp-server-whisper — Konfiguration</summary>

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

> Der Server nutzt die OpenAI Whisper API zur Transkription von Audiodateien. Ein OpenAI-API-Key ist erforderlich.

</details>

<details>
<summary>⚙ mcpvault — Konfiguration</summary>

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

> Kein API-Key erforderlich. Der Pfad zeigt auf das Vault-Verzeichnis (Ordner mit Markdown-Dateien). Funktioniert auch ohne laufende Obsidian-App.

</details>

<details>
<summary>⚙ Markdownify MCP Server — Konfiguration</summary>

Das Paket wird lokal geklont und gebaut:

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

> Pfade anpassen auf das Verzeichnis, in das du das Repository geklont hast. Voraussetzung: [Bun](https://bun.sh) ist installiert.

</details>

---

## Produktivität & Aufgaben

| Server | Beschreibung | Repository |
|---|---|---|
| **mcp-tasks** | Aufgabenverwaltung | [github.com/flesler/mcp-tasks](https://github.com/flesler/mcp-tasks) |
| **mcp-taskmanager** | Erweitertes Aufgabenmanagement | [github.com/kazuph/mcp-taskmanager](https://github.com/kazuph/mcp-taskmanager) |
| **notion-mcp-server** | Notion-Seiten und -Datenbanken lesen und bearbeiten | [github.com/makenotion/notion-mcp-server](https://github.com/makenotion/notion-mcp-server) |
| **caldav-mcp** | Kalender via CalDAV (z.B. Nextcloud Kalender) | [github.com/dominik1001/caldav-mcp](https://github.com/dominik1001/caldav-mcp) |
| **time** | Aktuelle Uhrzeit und Zeitzonenumrechnung | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/time) |

<details>
<summary>⚙ mcp-tasks — Konfiguration</summary>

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
<summary>⚙ mcp-taskmanager — Konfiguration</summary>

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

> `TASK_MANAGER_FILE_PATH` legt fest, wo die Aufgabendatei gespeichert wird. `/app/logs/` ist ein persistentes Verzeichnis innerhalb des Ontheia-Containers.

</details>

<details>
<summary>⚙ notion-mcp-server — Konfiguration</summary>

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

> Den Integration-Token unter [notion.so/my-integrations](https://www.notion.so/my-integrations) erstellen. Jede Notion-Seite, auf die der Agent zugreifen soll, muss der Integration explizit freigegeben werden: Seite öffnen → „..." → „Verbindungen" → Integration auswählen.

</details>

<details>
<summary>⚙ caldav-mcp — Konfiguration</summary>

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
CALDAV_USERNAME=benutzer
CALDAV_PASSWORD=passwort
```

> Die vollständige Kalender-URL (inkl. Kalender-ID) findet sich in den Nextcloud-Kalendereinstellungen unter „Interne Adresse".

</details>

<details>
<summary>⚙ time — Konfiguration</summary>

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

## Kommunikation

| Server | Beschreibung | Repository |
|---|---|---|
| **email-mcp** | E-Mails senden und empfangen (IMAP + SMTP) | [github.com/codefuturist/email-mcp](https://github.com/codefuturist/email-mcp) |
| **mcp-email-server** | E-Mails senden und empfangen | [github.com/Wh1isper/mcp-email-server](https://github.com/Wh1isper/mcp-email-server) |
| **ntfy-me-mcp** | Push-Benachrichtigungen via ntfy senden | [github.com/gitmotion/ntfy-me-mcp](https://github.com/gitmotion/ntfy-me-mcp) |
| **Bluesky Context Server** | Bluesky-Posts lesen und erstellen | [github.com/brianellin/bsky-mcp-server](https://github.com/brianellin/bsky-mcp-server) |
| **slack-mcp-server** (korotovsky) | Slack-Nachrichten und -Kanäle lesen und schreiben | [github.com/korotovsky/slack-mcp-server](https://github.com/korotovsky/slack-mcp-server) |
| **slack-mcp-server** (zencoderai) | Slack-Nachrichten und -Kanäle lesen und schreiben | [github.com/zencoderai/slack-mcp-server](https://github.com/zencoderai/slack-mcp-server) |

<details>
<summary>⚙ email-mcp — Konfiguration</summary>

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

IMAP- und SMTP-Host gehören zum eigenen E-Mail-Provider; Passwort und Adresse werden als Secrets geführt.

**Allowlist** (`config/allowlist.packages.npm`): `@codefuturist/email-mcp`

**`.env`:**
```
MCP_EMAIL_ADDRESS=user@example.com
MCP_EMAIL_PASSWORD=passwort
MCP_EMAIL_IMAP_HOST=imap.example.com
MCP_EMAIL_SMTP_HOST=smtp.example.com
```

</details>

<details>
<summary>⚙ mcp-email-server — Konfiguration</summary>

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
MCP_EMAIL_SERVER_FULL_NAME=Vorname Nachname
MCP_EMAIL_SERVER_ACCOUNT_NAME=Mein E-Mail-Konto
MCP_EMAIL_SERVER_USER_NAME=user@example.com
MCP_EMAIL_SERVER_PASSWORD=passwort
MCP_EMAIL_SERVER_IMAP_HOST=imap.example.com
MCP_EMAIL_SERVER_IMAP_PORT=993
MCP_EMAIL_SERVER_SMTP_HOST=smtp.example.com
MCP_EMAIL_SERVER_SMTP_PORT=465
```

</details>

<details>
<summary>⚙ ntfy-me-mcp — Konfiguration</summary>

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
NTFY_TOPIC=mein-topic
```

> Für selbst gehostetes ntfy einfach `NTFY_URL` auf die eigene Instanz setzen.

</details>

<details>
<summary>⚙ Bluesky Context Server — Konfiguration</summary>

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

> Das Image `bsky-mcp-server:latest` muss lokal gegen den rootless Docker-Daemon gebaut sein. Das App-Passwort unter Bluesky → Einstellungen → App-Passwörter erstellen.

</details>

<details>
<summary>⚙ slack-mcp-server (korotovsky) — Konfiguration</summary>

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

> Benötigte Bot-Token-Scopes: `channels:read`, `groups:read`, `im:read`, `mpim:read`, `channels:history`, `users:read`. `SLACK_MCP_XOXP_TOKEN` darf nicht gesetzt sein — sonst bevorzugt der Server den User-Token und ignoriert den Bot-Token.

</details>

<details>
<summary>⚙ slack-mcp-server (zencoderai) — Konfiguration</summary>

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

## Suche & Web

| Server | Beschreibung | Repository |
|---|---|---|
| **fetch** | Web-Inhalte abrufen und verarbeiten | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/fetch) |
| **brave-search-mcp-server** | Websuche via Brave Search API | [github.com/brave/brave-search-mcp-server](https://github.com/brave/brave-search-mcp-server) |
| **exa-mcp-server** | KI-gestützte Websuche via Exa | [github.com/exa-labs/exa-mcp-server](https://github.com/exa-labs/exa-mcp-server) |
| **duckduckgo-mcp-server** | Websuche via DuckDuckGo (ohne API-Key) | [github.com/nickclyde/duckduckgo-mcp-server](https://github.com/nickclyde/duckduckgo-mcp-server) |
| **mcp_weather_server** | Wetterdaten abrufen | [github.com/isdaniel/mcp_weather_server](https://github.com/isdaniel/mcp_weather_server) |
| **Playwright MCP** | Browser-Automatisierung und Web-Scraping | [github.com/microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) |
| **Context7** | Aktuelle Bibliotheks-Dokumentation für Code-Agenten | [github.com/upstash/context7](https://github.com/upstash/context7) |

<details>
<summary>⚙ fetch — Konfiguration</summary>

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
<summary>⚙ brave-search-mcp-server — Konfiguration</summary>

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
BRAVE_API_KEY=dein-key
```

> API-Key unter [brave.com/search/api](https://brave.com/search/api/) kostenlos erhältlich (2.000 Anfragen/Monat).

</details>

<details>
<summary>⚙ exa-mcp-server — Konfiguration</summary>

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

> Den API-Key unter [dashboard.exa.ai](https://dashboard.exa.ai) erstellen und direkt in die URL einsetzen.

</details>

<details>
<summary>⚙ duckduckgo-mcp-server — Konfiguration</summary>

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

> DuckDuckGo benötigt keinen API-Key — läuft ohne weitere Konfiguration.
>
> Das Extra `[browser]` ist nötig: DuckDuckGo sperrt den Standard-HTTP-Client anhand seines TLS-Fingerabdrucks und liefert dann keine Treffer. Mit dem Extra weicht der Server auf einen Client aus, der den TLS-Handshake von Chrome nachahmt (`curl_cffi`). Ohne das Extra enden Suchen oft mit „No results … bot detection“.

</details>

<details>
<summary>⚙ mcp_weather_server — Konfiguration</summary>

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
<summary>⚙ Playwright MCP — Konfiguration</summary>

**Empfohlen: als Docker-Server.** Das offizielle Image bringt Chromium (headless) mit, beim Start des Servers wird nichts heruntergeladen:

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

Das Dateisystem des Containers ist schreibgeschützt. Chromium braucht aber ein beschreibbares Home-Verzeichnis, deshalb bekommt `/home/node` ein eigenes `tmpfs`. Weil die Konfiguration damit `--tmpfs` enthält, setzt der Orchestrator `/tmp` nicht mehr selbst, die Zeile für `/tmp` steht deshalb mit drin. Mit den Standardgrenzen (512 MB, 1 CPU) lädt der Server einfache Seiten. Für schwere Seiten die Grenzen in `config/orchestrator.hardening.json` anheben.

Das Image vorher einmal holen (`docker pull mcr.microsoft.com/playwright/mcp`), damit der erste Start nicht auf den Download wartet. Das Image unterstützt nur Chromium im Headless-Modus.

**Alternative: per npx** mit dem npm-Paket `@playwright/mcp`. Playwright lädt dann beim ersten Einsatz seinen Browser (rund 700 MB) nach `~/.cache/ms-playwright`. Ohne Volume für dieses Verzeichnis wiederholt sich der Download nach jedem Container-Update:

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
<summary>⚙ Context7 — Konfiguration</summary>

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
CONTEXT7_API_KEY=dein-key
```

</details>

---

## Entwicklung & Code

| Server | Beschreibung | Repository |
|---|---|---|
| **github-mcp-server** | GitHub Issues, PRs und Repositories verwalten | [github.com/github/github-mcp-server](https://github.com/github/github-mcp-server) |
| **sequential-thinking** | Schrittweises Denken für komplexe Aufgaben | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/sequentialthinking) |

<details>
<summary>⚙ github-mcp-server — Konfiguration</summary>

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

> Token unter GitHub → Settings → Developer settings → Personal access tokens erstellen. Benötigte Scopes je nach Verwendung: `repo`, `issues`, `pull_requests`.

</details>

<details>
<summary>⚙ sequential-thinking — Konfiguration</summary>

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

## Datenbanken

| Server | Beschreibung | Repository |
|---|---|---|
| **postgres-mcp** | PostgreSQL-Datenbanken abfragen und verwalten | [github.com/crystaldba/postgres-mcp](https://github.com/crystaldba/postgres-mcp) |
| **mcp-server-sqlite** | SQLite-Datenbanken abfragen und verwalten | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers/tree/main/src/sqlite) |
| **mcp-server-mysql** | MySQL-Datenbanken abfragen und verwalten | [github.com/benborla/mcp-server-mysql](https://github.com/benborla/mcp-server-mysql) |
| **mcp-sqlite** | SQLite-Datenbanken abfragen und verwalten | [github.com/panasenco/mcp-sqlite](https://github.com/panasenco/mcp-sqlite) |

<details>
<summary>⚙ mcp-server-sqlite — Konfiguration</summary>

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

> Pfad zur SQLite-Datenbankdatei in `--db-path` anpassen. Die Datei wird angelegt, falls sie noch nicht existiert.

</details>

<details>
<summary>⚙ mcp-sqlite — Konfiguration</summary>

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
<summary>⚙ mcp-server-mysql — Konfiguration</summary>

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
<summary>⚙ postgres-mcp — Konfiguration</summary>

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
DATABASE_URL=postgresql://user:passwort@localhost:5432/datenbankname
```

> `--access-mode=restricted` schränkt Schreibzugriffe ein und ist für produktive Datenbanken empfohlen. Für vollen Zugriff `--access-mode=unrestricted` verwenden.

</details>

---

## Self-Hosting & Infrastruktur

| Server | Beschreibung | Repository |
|---|---|---|
| **nextcloud-mcp-server** | Nextcloud-Dateien und -Ordner verwalten | [github.com/cbcoutinho/nextcloud-mcp-server](https://github.com/cbcoutinho/nextcloud-mcp-server) |
| **paperless-mcp** (baruchiro) | Paperless-ngx Dokumentenmanagement | [github.com/baruchiro/paperless-mcp](https://github.com/baruchiro/paperless-mcp) |
| **paperless-mcp** (OrellBuehler) | Paperless-ngx 2.x/3.x — Suche, Dokumente, Metadaten, Nur-Lese-Modus, Tool-Filter, 3.x-Funktionen (Versionen, Zusammenführen, PDF-Bearbeitung) | [github.com/OrellBuehler/paperless-mcp](https://github.com/OrellBuehler/paperless-mcp) |
| **jellyfin-mcp** | Jellyfin-Mediaserver steuern — Bibliothek, Wiedergabe, Playlisten | [github.com/jaredtrent/jellyfin-mcp](https://github.com/jaredtrent/jellyfin-mcp) |

<details>
<summary>⚙ nextcloud-mcp-server — Konfiguration</summary>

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
NEXTCLOUD_USERNAME=benutzer
NEXTCLOUD_PASSWORD=app-passwort
```

> **Erster Start:** `uvx` lädt beim ersten Start alle Dependencies herunter (~150 MB). Der Launch-Timeout wird dabei überschritten — der Download läuft jedoch im Hintergrund weiter. Nach 2–5 Minuten ist der Cache aufgebaut und der Server startet beim nächsten Versuch sofort.

</details>

<details>
<summary>⚙ paperless-mcp (baruchiro) — Konfiguration</summary>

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
PAPERLESS_API_KEY=dein-api-token
```

> Token unter Paperless-NGX → Profil → API-Token generieren.
>
> Getestet mit Paperless-ngx 2.x und 3.4 (Server-Version 2.2.1).

</details>

<details>
<summary>⚙ paperless-mcp (OrellBuehler) — Konfiguration</summary>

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
PAPERLESS_API_KEY=dein-api-token
```

> Getestet mit Paperless-ngx 3.4 (API-Version 10) und Server-Version 1.6.1.
>
> - **Name des Tokens:** Dieser Server erwartet `PAPERLESS_TOKEN`, nicht `PAPERLESS_API_KEY`. Beide Server können dasselbe Secret nutzen.
> - **Nur lesen:** `PAPERLESS_READ_ONLY=true` blendet alle schreibenden Tools aus (es bleiben 64). Ohne den Schalter bietet der Server über 115 Tools an, darunter `empty_trash`, `update_config`, `delete_document` und `email_document`. Für Schreibzugriff die Auswahl mit `PAPERLESS_DISABLED_TOOLS` oder `PAPERLESS_TOOLSETS` eingrenzen.
> - **API-Version:** Standard ist 9 und funktioniert mit 2.x und 3.x. Auf 3.x schaltet `10` die 3.x-Tools frei.
> - **Semantische Suche und KI-Workflows** (`EMBEDDINGS_ENABLED`, `run_task`) sind standardmäßig aus; eingeschaltet senden sie Dokumentinhalte an OpenAI oder Ollama.
> - **Bekannte Grenze (1.6.1):** `download_document` liefert bei einem PDF nur die Größe, nicht die Datei.

**Variante: Lesen und Metadaten pflegen.** Statt `PAPERLESS_READ_ONLY` sperrt `PAPERLESS_DISABLED_TOOLS` gezielt. Mit der folgenden Liste bleiben alle lesenden Tools und genau zwei schreibende: `update_document` (Titel, Tags, Korrespondent, Dokumenttyp, Speicherpfad eines Dokuments ändern) und `add_document_note` (Notiz anlegen). Löschen, Hochladen, Versenden, PDF-Bearbeitung, Freigaben, Benutzer, Mail-Konten und Systemeinstellungen sind gesperrt. Geeignet für einen Agenten, der eingehende Dokumente prüft und verschlagwortet, etwa über einen [Trigger](/de/automation/02_triggers/).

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

> - **Sperrliste statt Freigabeliste:** Was nicht auf der Liste steht, ist erlaubt. Bringt eine neue Version des Servers ein weiteres schreibendes Tool mit, ist es sofort verfügbar. Deshalb die Version pinnen (`@1.6.1`) und die Liste vor jedem Update gegen die neuen Tools prüfen.
> - **Zusätzlich absichern:** Die beiden schreibenden Tools beim Agenten nicht dauerhaft erlauben, solange die Ergebnisse noch geprüft werden; dann wartet jeder Aufruf auf deine Freigabe, bei unbeaufsichtigten Läufen im Posteingang.

</details>

<details>
<summary>⚙ jellyfin-mcp — Konfiguration</summary>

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
JELLYFIN_API_KEY=dein-api-key
```

> API-Key im Jellyfin-Dashboard unter *Verwaltung → API-Keys* anlegen. `--read-only` beschränkt auf Lesezugriff, `--disable-destructive` blockiert Löschen/Neustart/Herunterfahren.

</details>

