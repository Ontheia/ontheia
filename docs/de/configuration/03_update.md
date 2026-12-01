# Updates einspielen

Ontheia wird über Git verwaltet. Updates können jederzeit eingespielt werden – das `update.sh`-Script übernimmt alle Schritte automatisch.

## Voraussetzungen

- Ontheia wurde via `git clone` installiert
- `git`, `docker`, `docker compose` sind verfügbar
- Ausreichend freier Speicherplatz für ein DB-Backup (empfohlen: min. 2 GB)

---

## Automatisches Update (empfohlen)

```bash
bash scripts/update.sh
```

Updates folgen den veröffentlichten Releases. Das Script wechselt den Checkout auf den Tag des neuesten Releases und lädt die passenden fertigen Images von der GitHub Container Registry. Es führt folgende Schritte aus:

| Schritt | Beschreibung |
|---|---|
| 1. Versionscheck | Aktuelle Version aus der Datei `VERSION` lesen, neuestes Release über GitHub ermitteln |
| 2. Bestätigung | Zeigt die neue Version an und fragt nach Bestätigung |
| 3. Vorprüfung | Bricht ab, wenn Dateien im Checkout lokal geändert wurden, und nennt sie (siehe unten) |
| 4. Backup | Automatisches DB-Backup + Sicherung von `sources/` in `./backups/` |
| 5. Release-Wechsel | `git checkout vX.Y.Z`; danach läuft der Rest mit dem Script der neuen Version |
| 6. Env-Migration | Ergänzt neue Umgebungsvariablen in der `.env` und setzt `ONTHEIA_VERSION` |
| 7. Images | `docker compose pull`, bei lokalem Build (`COMPOSE_FILE` mit `docker-compose.build.yml`) `docker compose build`; noch vor dem Stopp, die Dienste laufen solange weiter |
| 8. `docker compose down` | Alle Dienste stoppen |
| 9. Migrationen | `docker compose up -d db migrator` + `docker compose wait migrator` |
| 10. Start | `docker compose up -d` |
| 11. Mitgelieferte Skills | Registriert neu mitgelieferte Skills und weist sie ihrem Standard-Agenten zu (idempotent; wurde der Standard-Agent entfernt, wird der Skill ohne Zuweisung registriert) |
| 12. Health-Check | Wartet auf API `/health` + WebUI-Erreichbarkeit |
| 13. Ergebnis | Zeigt alte und neue Version sowie URLs an |

**Sprachunterstützung:** Das Script fragt zu Beginn nach der bevorzugten Sprache (EN/DE).

**Bestimmte Version:** `ONTHEIA_RELEASE_TAG=v0.11.0 bash scripts/update.sh` wechselt auf dieses Release statt auf das neueste.

### Zustand des Checkouts

Nach einem Update steht der Checkout direkt auf dem Release-Tag. `git status` zeigt dann `HEAD detached at vX.Y.Z`. Das ist der normale Zustand und nennt die installierte Version.

- **Kein `git pull` von Hand.** Es scheitert auf einem Tag absichtlich: Code, Migrationen und Images müssen zur selben Version gehören.
- **Lokale Änderungen:** Das Update bricht ab, wenn Dateien aus dem Repository geändert wurden, bevor es etwas verändert. Änderungen sichern (`git stash`) oder zurücksetzen (`git checkout -- <datei>`), dann erneut starten. Eigene Einstellungen gehören in die `.env` (Werte wie Ports) oder in `docker-compose.override.yml` (zusätzliche Mounts, Netzwerke, Dienste); beide Dateien gehören nicht zum Repository.
- **Ports:** Installationen vor 0.11 trugen eigene Ports direkt in `docker-compose.yml` ein. Das Update übernimmt die Ports der laufenden Container in die `.env` (`ONTHEIA_API_PORT`, `ONTHEIA_WEB_PORT`) und setzt `docker-compose.yml` zurück, wenn die Ports die einzige Änderung waren.
- **Eigene Commits** im Checkout hängen nach dem Wechsel an keinem Branch mehr und sind nur noch über `git reflog` zu finden. Wer Ontheia anpasst, arbeitet am besten in einem Fork.

---

## Manuelles Update

Falls das Script nicht verwendet werden soll (Beispiel für Version `0.11.0`):

```bash
# 1. Backup erstellen
docker exec ontheia-db pg_dump -U postgres ontheia > backup-$(date +%Y%m%d).sql

# 2. Auf das Release wechseln
git fetch --tags
git checkout v0.11.0

# 3. Version in .env setzen (ONTHEIA_VERSION=0.11.0) und Images laden
docker compose pull host webui     # bei lokalem Build: docker compose build host webui

# 4. Dienste stoppen
docker compose down

# 5. Datenbank-Migrationen ausführen
docker compose up -d db migrator
docker compose wait migrator

# 6. Alle Dienste starten
docker compose up -d
```

---

## Downgrade / Rollback

Falls ein Update Probleme verursacht:

```bash
# Zum vorherigen Release wechseln
git checkout v0.10.2

# ONTHEIA_VERSION in .env auf die alte Version setzen, dann:
docker compose pull host webui
docker compose up -d

# Hinweis: Datenbank-Migrationen können nicht automatisch zurückgerollt werden.
# Bei Datenbankproblemen: Backup aus ./backups/ wiederherstellen
# (siehe /de/configuration/02_backup_and_restore/)
```

---

## Versionsinformation

Die aktuelle Version steht in der Datei `VERSION` im Projektverzeichnis:

```bash
cat VERSION
```

Über die Admin-API ist die Version auch programmatisch abrufbar:

```bash
curl -s -H "Cookie: session=<TOKEN>" http://localhost:8080/api/admin/system/status | jq .version
```

---

## Hinweise

- **Downtime:** Während des Updates sind alle Dienste kurz nicht erreichbar (typisch: 30–120 Sekunden).
- **Datenmigration:** Flyway-Migrationen laufen automatisch und sind vorwärtskompatibel. Bestehende Daten bleiben erhalten.
- **Konfiguration:** Neue Umgebungsvariablen werden in `.env.example` dokumentiert. Nach einem Update die `.env` mit `.env.example` vergleichen und ggf. neue Variablen ergänzen:
  ```bash
  diff .env.example .env
  ```
- **Produktivbetrieb:** Update immer außerhalb der Hauptnutzungszeiten durchführen und vorher manuell ein Backup erstellen.
