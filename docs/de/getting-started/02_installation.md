---
title: Installation
description: Ontheia mit Docker auf Ihrem Server installieren.
---

Ontheia wird als Docker-Stack betrieben.

## Voraussetzungen

| Anforderung | Minimum | Hinweis |
|---|---|---|
| **Betriebssystem** | Linux / macOS | Windows via WSL2 |
| **Docker** | 24+ | Rootless-Modus empfohlen |
| **Docker Compose** | v2 (Plugin) | `docker compose` (nicht `docker-compose`) |
| **RAM** | 2 GB | 4 GB empfohlen |
| **Speicherplatz** | 5 GB frei | 10 GB empfohlen |
| **Ports** | 8080, 5173 | Konfigurierbar |
| **openssl** | beliebig | Für Secret-Generierung (`apt install openssl`) |
| **curl** | beliebig | Für Health Checks |
| **jq** | beliebig | Für JSON-Verarbeitung (`apt install jq`) |
| **Terminal** | interaktiv | Der Installer fragt Sprache, Lizenz und Admin-Zugang ab |

Mindestens ein API-Key eines KI-Anbieters ist erforderlich (z. B. Anthropic, OpenAI oder eine lokale Ollama-Instanz).

> **Interaktives Terminal nötig.** Der Installer liest seine Eingaben aus `/dev/tty` — deshalb funktioniert er auch hinter `curl … | bash`, wo die Standardeingabe bereits belegt ist. Ohne echtes Terminal (etwa in einer CI-Pipeline oder bei `ssh` ohne `-t`) bricht er sofort mit einem Hinweis ab, statt eine halb eingerichtete Installation zu hinterlassen. Über SSH also `ssh -t` verwenden.

## Schnellstart (empfohlen)

Das Installationsskript übernimmt `.env`-Erstellung, Secret-Generierung, das Laden der fertigen Images, Datenbank-Migrationen und die Einrichtung des ersten Admin-Accounts. Ein Befehl — lädt Ontheia nach `~/ontheia` und startet den interaktiven Installer:

```bash
curl -fsSL https://get.ontheia.ai | bash
```

Wer das Skript vorher prüfen möchte, klont das Repository und führt es von dort aus:

```bash
git clone https://github.com/Ontheia/ontheia.git
cd ontheia
bash scripts/install.sh
```

Der Installer wechselt den Checkout auf das neueste Release und lädt dessen Images von der GitHub Container Registry (`ghcr.io/ontheia/…`, für `amd64` und `arm64`).

**Lokal bauen statt laden:** mit `--build`, etwa für Entwicklung, Forks oder Rechner ohne Zugriff auf `ghcr.io`. Der Installer bleibt dann auf dem vorhandenen Checkout und trägt `COMPOSE_FILE` mit `docker-compose.build.yml` in die `.env` ein, sodass auch spätere Updates lokal bauen:

```bash
bash scripts/install.sh --build
curl -fsSL https://get.ontheia.ai | bash -s -- --build
```

## Manuelle Installation

```bash
git clone https://github.com/Ontheia/ontheia.git
cd ontheia
git checkout v0.12.0    # neuestes Release, siehe https://github.com/Ontheia/ontheia/releases
cp .env.example .env
# .env bearbeiten — FLYWAY_PASSWORD, ONTHEIA_APP_PASSWORD, ADMIN_EMAIL setzen,
# ONTHEIA_VERSION=0.12.0
docker compose up -d
```

## Ontheia aufrufen

Öffnen Sie [http://localhost:5173](http://localhost:5173) in Ihrem Browser.

## Was auf dem Server läuft

Nach `docker compose up -d` steht folgendes Bild:

```mermaid
flowchart TB
    subgraph server["🔒 Eigener Server"]
        subgraph compose["docker compose"]
            WEB["ontheia-webui<br/>React · :5173"]
            HOST["ontheia-host<br/>Node/Fastify · :8080"]
            DB[("ontheia-db<br/>PostgreSQL + pgvector")]
            MIG["ontheia-migrator<br/>Flyway · läuft einmal"]
        end
        MCP["MCP-Werkzeug-Container<br/>bei Bedarf gestartet · Image-Allowlist"]
        OLLAMA["Ollama<br/>lokale Modelle"]
    end
    WEB --> HOST
    HOST --> DB
    MIG -.->|Migrationen beim Start| DB
    HOST -->|Docker-Socket, schreibgeschützt| MCP
    HOST --> OLLAMA
    HOST -.->|nur Inferenz| PROV["KI-Provider in der Cloud<br/>Claude · GPT · Gemini · Grok"]
```

Drei Punkte, die beim ersten Blick auf `docker compose ps` irritieren können:

- **Der Migrator beendet sich.** Er bringt beim Start das Datenbankschema auf den aktuellen Stand und wird dann fertig — vier Dienste in der Compose-Datei, drei laufende Container. Das ist der Normalzustand, kein Fehler.
- **MCP-Werkzeuge laufen in eigenen Containern**, die der Host bei Bedarf startet. Der Docker-Socket ist dafür **schreibgeschützt** eingehängt, und jedes Image wird gegen `config/allowlist.images` geprüft. Werkzeuge, die als `stdio`-Prozess laufen (`uvx`, `npx`), starten stattdessen im Host-Container selbst.
- **Nur ein Pfeil verlässt den Kasten.** Chats, Gedächtnis, Skills, Zeitpläne und Werkzeug-Verbindungen bleiben auf dem eigenen Server; nach außen geht ausschließlich der Aufruf des Sprachmodells — und auch nur zu dem Provider, den man selbst einträgt. Mit Ollama entfällt auch dieser.

## Deinstallation

`scripts/uninstall.sh` ist das Gegenstück zum Installer — es entfernt den gesamten Stack: Container, Volumes (inklusive Datenbank), Images, das Installationsverzeichnis und die `/tmp`-Platzhalter, die der Installer angelegt hat. Es greift ausschließlich auf projektabgesteckte Docker-Objekte zu — kein globaler `docker system prune`. Verzeichnisse, die der Stack nur einhängt, werden nie angefasst: `~/.claude`, `~/.gemini` und das NVM-Verzeichnis.

```bash
cd ~/ontheia
bash scripts/uninstall.sh              # interaktiv — fragt nach Bestätigung
```

Die Bestätigung listet genau auf, was gelöscht wird — die Datenbank mit allen Benutzern, Chats und Memory-Vektoren, alle Daten unter `sources/` (Rezepte, Dokumente, eigene Skills) sowie `.env` inklusive der API-Keys. Für ein Backup vorher:

```bash
tar czf ~/ontheia-backup.tgz -C ~ ontheia
```

Zwei Modi für Sonderfälle:

| Flag | Wirkung |
|---|---|
| `--keep-data` | Stack anhalten, alles behalten: Volumes (Datenbank), `.env`, `sources/`. Eine spätere Ausführung von `install.sh` knüpft am alten Stand an — oder direkt neu starten mit `docker compose up -d`. |
| `--yes` | Keine Bestätigungsabfrage — für skriptgesteuerte Läufe. Die Sprache wird dann aus `$LANG` übernommen. |
