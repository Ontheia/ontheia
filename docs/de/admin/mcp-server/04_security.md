# Sicherheit & Sandboxing

Ontheia legt höchsten Wert auf die sichere Ausführung von Drittanbieter-Code.

## 1. Allowlists (Sicherheitslisten)
Bevor ein Prozess gestartet wird, prüft der Orchestrator die Einhaltung globaler Sicherheitslisten. Diese befinden sich im Verzeichnis `config/` im Projekt-Root.

### Verfügbare Listen:
- **Docker-Bilder (`config/allowlist.images`):** Enthält Namen oder Patterns von erlaubten Docker-Images (z. B. `node:20-alpine`, `python:3.11-slim`). Jedes Image, das in einer MCP-Konfiguration verwendet wird, muss hier eingetragen sein.
- **npm-Pakete (`config/allowlist.packages.npm`):** Namen von Paketen, die via `npx` ausgeführt werden dürfen (z. B. `@modelcontextprotocol/server-filesystem`).
- **Python-Pakete (`config/allowlist.packages.pypi`):** Namen von Paketen für `uvx` (z. B. `mcp-server-git`). Geprüft werden alle Pakete, die `uvx` installiert:
  - das Hauptpaket, also der Wert von `--from` oder sonst das erste Argument, das weder Option noch Wert einer Option ist (`--overrides datei.txt` und `--overrides=datei.txt` gelten gleich);
  - jedes Paket aus `--with` bzw. `-w`, genau so geschrieben wie in der Konfiguration (`mcp<2` braucht den Eintrag `mcp<2`).
  Einträge vergleichen exakt, Versionsangaben eingeschlossen: `postgres-mcp` erlaubt nicht `postgres-mcp==0.3.0`. Für beliebige Versionen eignet sich ein Muster wie `postgres-mcp==*`. Den Inhalt einer Datei aus `--with-requirements` prüft Ontheia nicht.
- **Beim Autostart** wird jede Konfiguration einzeln geprüft. Eine abgelehnte Konfiguration startet nicht und zeigt in der Admin-Konsole „Start fehlgeschlagen"; die übrigen Server starten trotzdem.
- **Entfernte MCP-Server (`config/allowlist.urls`):** Legt fest, unter welchen Adressen (Host und Port) ein MCP-Server per HTTP/SSE angebunden werden darf. Geprüft wird beim Anlegen. Was ein laufender Server selbst ins Netz schickt, filtert diese Liste nicht.

### Wann und wie eintragen?
- **Wann:** Sobald ein neuer MCP-Server hinzugefügt wird, der ein bisher unbekanntes Image oder Paket nutzt oder unter einer neuen Adresse per HTTP/SSE angebunden wird.
- **Wie:** Tragen Sie den exakten Namen (oder ein unterstütztes Pattern) in die jeweilige Datei ein. Pro Zeile ist ein Eintrag erlaubt. Kommentare können mit `#` eingeleitet werden.
- **Wirksamkeit:** Änderungen an den Allowlists erfordern in der Regel einen Neustart des Host-Services oder des betroffenen MCP-Servers, um wirksam zu werden.

## 2. Docker oder Paket: wo ein MCP-Server läuft
- **Docker-Server** (`"command": "docker"` mit `docker run`) laufen in einem eigenen Container. Da Ontheia **Docker Rootless** verwendet, hat ein Prozess selbst bei einem Ausbruch aus dem Container keine Root-Rechte auf dem Host-System.
- **Paket-Server** (`npx`, `uvx`, `bun`, `python`) laufen als Prozess im Host-Container. Sie haben keine eigene Isolation und sehen Dateisystem, Umgebung und Netz des Hosts. Für sie gilt nur die Paket-Allowlist. Server aus nicht vertrauenswürdiger Quelle gehören deshalb in einen Docker-Container.

## 3. Hardening-Profile
Für Docker-Server setzt der Orchestrator beim Start diese Flags. Eigene Angaben in den Args ergänzen sie: Ein eigenes `--tmpfs` für ein anderes Verzeichnis lässt `/tmp` unberührt, ein eigenes `--cap-drop` kommt zu `ALL` hinzu. Nur Werte für denselben Zweck ersetzen die Vorgabe, etwa ein eigenes `--memory` oder ein eigenes `--tmpfs /tmp`.
- **Read-Only FS:** Das Dateisystem des Containers ist schreibgeschützt (außer `/tmp`, 64 MB).
- **Drop Capabilities:** Entzug aller Linux-Capabilities.
- **No New Privileges:** Verhindert das Erlangen höherer Rechte.
- **Ressourcen-Limits:** 1 CPU, 512 MB RAM, 256 Prozesse (PIDs).

Das sind die eingebauten Standardwerte. Abweichende Werte trägt der Admin in `config/orchestrator.hardening.json` ein. Jeder Schlüssel unter `defaults` ersetzt den Standardwert als Ganzes, fehlende Schlüssel behalten ihn. Eine Vorlage mit allen Schlüsseln liegt in `config/orchestrator.hardening.example.json`. Mit `"readOnlyRootFilesystem": false` lässt sich das schreibgeschützte Dateisystem abschalten, etwa für einen Server, der in sein eigenes Dateisystem schreiben muss.

Optional kann `network.name` ein Docker-Netz festlegen. Der Orchestrator hängt Container dann in dieses Netz und lehnt Konfigurationen mit einem anderen Netz ab. Ohne Eintrag landen Container im Docker-Standardnetz. Der Name des Compose-Netzes hängt vom Projektverzeichnis ab, bei `~/ontheia` lautet er `ontheia_ontheia-net`.

## 4. Schreibbare Volume-Mounts (allowedWritableVolumes)

Standardmäßig verweigert der Validator jeden Docker-Volume-Mount ohne das `ro`-Flag (read-only). Für MCP-Server, die persistente Schreibrechte auf ein bestimmtes Host-Verzeichnis benötigen (z. B. zum Speichern von E-Mail-Anhängen), kann der Admin eine Whitelist erlaubter Host-Pfade konfigurieren.

### Konfiguration in `config/orchestrator.hardening.json`

```json
{
  "defaults": {
    "allowedWritableVolumes": [
      "/home/user/.local/share/mcp-mail/attachments"
    ]
  }
}
```

Nur Pfade, die exakt in dieser Liste eingetragen sind, dürfen in einer MCP-Konfiguration als schreibbares Volume (`-v /host/pfad:/container/pfad:rw`) verwendet werden. Alle anderen Volume-Mounts ohne `ro` werden weiterhin als Fehler gewertet und verhindern den Start des Servers.

### Wichtige Hinweise
- Die Whitelist liegt ausschließlich im Admin-kontrollierten Hardening-File — Benutzer können sie nicht überschreiben.
- Der Host-Pfad muss auf dem Docker-Host existieren und dem Docker-Daemon zugänglich sein. Bei Rootless Docker ist das das Home-Verzeichnis des jeweiligen Benutzers.
- Ein Neustart des Ontheia-Host-Containers ist nach jeder Änderung an `orchestrator.hardening.json` erforderlich.
- Nach Änderungen an der MCP-Server-Konfiguration (z. B. Ergänzen des Volume-Mounts in den Args) muss der Server im Admin-UI neu registriert und neugestartet werden.
