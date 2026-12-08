# 🛡️ Sicherheitskonzept Ontheia (MCP-Host/Agent)

## 1. Einleitung & Zielsetzung
Dieses Dokument beschreibt das Sicherheitskonzept für das System "Ontheia", bestehend aus WebUI, Host (Backend) und Datenbank (Postgres). Es dient als Referenz für die Implementierung und als Vorlage für Sicherheitsaudits.

### Schutzziele:
- **Vertraulichkeit:** Schutz von Nutzerdaten, KI-Prompts und API-Keys.
- **Integrität:** Schutz vor unbefugter Manipulation von Agenten-Konfigurationen und Speicherinhalten.
- **Verfügbarkeit:** Schutz vor Denial-of-Service durch Ressourcen-Limits (MCP-Server, LLM-Quotas).
- **Isolation:** Strenge Trennung zwischen verschiedenen Nutzern (Multi-Tenancy) und zwischen dem Host-System und den MCP-Servern (Sandboxing).

---

## 2. Authentifizierung (AuthN) & Sitzungsmanagement
- **Passwort-Speicherung:** bcrypt (`bcryptjs`) mit Kostenfaktor 12; das Salt ist Teil des Hashes.
- **Sitzungen:**
    - Opake Session-Tokens (256 Bit Zufall) — kein JWT, keine Cookies. In `app.sessions` steht nur der SHA-256-Hash des Tokens, nie der Token selbst (seit 0.12.5); wer die Tabelle liest, kann damit keine Sitzung übernehmen.
    - Die WebUI sendet das Token als `Authorization: Bearer <token>` und hält es im `localStorage`.
    - Session-Lebensdauer: 7 Tage, gleitend verlängert bei Nutzung (endet erst nach 7 Tagen Inaktivität); Sitzungen sind serverseitig widerrufbar (`revoked`-Flag).
- **CSRF:** Strukturell nicht anwendbar — der Browser sendet kein Credential automatisch mit, eine fremde Origin kann also nicht auf einer bestehenden Sitzung mitreiten.
- **Abwägung:** Ein Token im `localStorage` ist für JavaScript lesbar und wird durch ein erfolgreiches XSS mit offengelegt. Deshalb ist die strikte CSP aus Abschnitt 6 eine tragende Schutzmaßnahme, kein Beiwerk.
- **Multi-Faktor-Authentifizierung (MFA):** (Geplant für Phase 2).

---

## 3. Autorisierung (AuthZ) & Mandantentrennung
- **Rollenbasiertes Zugriffsmodell (RBAC):**
    - `admin`: Vollzugriff auf Systemkonfiguration, MCP-Server-Management und alle Nutzer-Ressourcen.
    - `user`: Zugriff auf eigene Chats, Agenten und zugewiesene Tools.
- **Datenbank-Ebene (RLS):** Einsatz von PostgreSQL Row Level Security (RLS) zur Sicherstellung, dass Nutzer nur auf ihre eigenen Datensätze in den Schemata `app` und `vector` zugreifen können.
- **Mandantentrennung:** Isolation auf Namespace-Ebene im Memory-Adapter (`vector.user.<user_id>.*`).

---

## 4. MCP-Server Sandboxing & Laufzeitsicherheit
Wie ein MCP-Server läuft, hängt von seinem Startbefehl ab:

- **Docker-Server (`command: docker`, `docker run`):** Jeder Server läuft in einem eigenen Container unter rootless Docker. Rootless Docker ist Voraussetzung (`requireRootlessDocker`). Die folgenden Flags und Limits fügt der Orchestrator beim Start selbst ein, sofern die Konfiguration des Servers sie nicht schon setzt. Es sind eingebaute Standardwerte. Abweichungen trägt der Admin in `config/orchestrator.hardening.json` ein (Vorlage: `config/orchestrator.hardening.example.json`).
- **Paket-Server (`npx`, `uvx`, `bun`, `python`):** Sie laufen als Prozess im Host-Container, ohne eigene Isolation. Sie teilen Dateisystem, Umgebungsvariablen und Netz des Hosts, damit auch dessen Datenbankzugang und den Docker-Socket. Geprüft wird nur, ob das Paket in der Allowlist steht. Für Server aus nicht vertrauenswürdiger Quelle ist deshalb die Docker-Variante die richtige Wahl.

- **Härtungs-Flags (für Docker-Server, beim Start erzwungen):**
    - `--read-only`: Dateisystem des Containers ist schreibgeschützt.
    - `--tmpfs /tmp:rw,nosuid,nodev,size=64m`: Begrenzter beschreibbarer Speicher für temporäre Daten.
    - `--cap-drop=ALL`: Entzug aller Linux-Capabilities.
    - `--security-opt no-new-privileges`: Verhindert Privilege Escalation.
- **Ressourcen-Limits:**
    - CPU: Max. 1 Core (konfigurierbar).
    - Memory: Max. 512MB (konfigurierbar).
    - PIDs: Max. 256 Prozesse.
- **Allowlists:**
    - **Docker-Images:** Nur explizit freigegebene Images (`config/allowlist.images`).
    - **Pakete:** Validierung von npm/PyPI-Paketen bei Verwendung von `uvx` oder `npx`.

---

## 5. Agent Skills — Sicherheitsmodell

| Schutzmaßnahme | Beschreibung |
| :--- | :--- |
| **Pfad-Begrenzung (skill_dir)** | Jeder Skill-Dateizugriff prüft `resolved.startsWith(skill_dir)`. Pfad-Traversal-Angriffe (`../../etc/passwd`) werden blockiert. |
| **Scope-Berechtigungen** | User-Scope-Skills: nur Owner kann schreiben. Global-Scope-Skills: nur Admin kann schreiben. Lesen ist für alle autorisierten Nutzer erlaubt. |
| **Script-Ausführung (cli-tools)** | Scripts werden ausschließlich über den `cli-tools`-MCP-Server ausgeführt. Er läuft als Paket-Server im Host-Container, nicht in Docker (siehe Abschnitt 11). Die ALLOWED_COMMANDS-Allowlist begrenzt die Befehle; weil sie `node`, `python3` und `uv` enthält, ist damit beliebiger Code möglich. |
| **Code-Adaption durch LLM** | Das LLM adaptiert Code-Vorlagen aus der SKILL.md und übergibt sie als Argumente an `uv run` oder `python3 -c`. Kein Schreiben von dauerhaften Script-Dateien durch das LLM außerhalb expliziter `write_skill_resource`-Aufrufe. |
| **Keine Selbst-Installation** | Der cli-server kann keine Pakete dauerhaft installieren. `uv run --with <paket>` erstellt isolierte Umgebungen; nach dem Prozessende wird nichts behalten. |
| **RLS auf app.skills** | Die Tabelle `app.skills` unterliegt Row Level Security. Nutzer sehen nur globale und eigene Skills. |
| **Content-Sicherheit** | Skills dürfen keine Malware, Exploit-Code oder irreführende Inhalte enthalten (Principle of Lack of Surprise, agentskills.io-Standard). |

---

## 6. Netzwerksicherheit
- **Netzwerk:** Docker-Server laufen im Netz des Stacks (`ontheia-net`), dasselbe Netz, in dem auch Host und Datenbank laufen. Es ist kein `internal`-Netz: Die Container erreichen also Host und Datenbank über das Netz (die Datenbank verlangt ein Passwort) und dürfen ins Internet. `--network=host` ist verboten, ein anderes Netz als das konfigurierte lehnt der Orchestrator ab.
- **URL-Allowlist (`config/allowlist.urls`):** Prüft beim Anlegen eines entfernten MCP-Servers (HTTP/SSE), ob dessen Adresse erlaubt ist. Ausgehenden Verkehr von Containern filtert sie nicht. Eine Egress-Kontrolle gibt es derzeit nicht.
- **WebUI-Schutz:**
    - Strikte **Content Security Policy (CSP)** zur Verhinderung von XSS — siehe [CSP-Template](/de/security/04_csp-template/).
    - `frame-ancestors 'none'` und `X-Content-Type-Options` gegen Clickjacking und MIME-Sniffing.

---

## 7. Datensicherheit & Verschlüsselung
- **In-Transit:** Alle Verbindungen (WebUI -> Host, Host -> LLM-Provider) müssen über TLS (HTTPS/WSS) verschlüsselt sein.
- **At-Rest:** Verschlüsselung der Datenbank-Volumes und Dateisysteme (Infrastruktur-Ebene).
- **Geheimnisverwaltung (Secrets):**
    - API-Keys gehören nicht in Konfigurationsdateien im Repository.
    - Empfohlen sind Secret-Referenzen (`secret:NAME`), die zur Laufzeit aus Umgebungsvariablen aufgelöst werden; nur dann verlässt der Wert nie das Prozess-ENV.
    - Ein direkt in der Admin-UI eingetragener Provider-Key wird im Klartext in der Datenbank abgelegt. Er wird in Logs und Previews maskiert und nicht über die API ausgeliefert — verschlüsselt ist er nicht. Der Schutz ruht damit auf der Verschlüsselung des Datenbank-Volumes (siehe „At-Rest").
    - Maskierung von Secrets in Logs und UI-Previews.

---

## 8. Input-Validierung & API-Sicherheit
- **Eingabeprüfung:** MCP-Server-Konfigurationen und Chain-Specs werden gegen JSON-Schemas geprüft (`contracts/schemas/`, Ajv), die Argumente eines Tool-Aufrufs gegen das Eingabeschema des Werkzeugs. Die übrigen Endpunkte prüfen ihre Eingaben im jeweiligen Handler.
- **Sanitizing:** Bereinigung von KI-generierten Inhalten (Markdown, HTML) vor der Anzeige in der WebUI.
- **Rate Limiting:** Schutz der API-Endpunkte vor Brute-Force und DoS-Angriffen.

---

## 9. Observability & Auditing
- **Audit-Logs:** Protokollierung aller sicherheitsrelevanten Aktionen (Logins, MCP-Server Starts, Zugriff auf Memory-Namespaces).
- **Metriken:** Überwachung von Fehlerraten und Ressourcenverbrauch via Prometheus.
- **Alarmierung (geplant):** Benachrichtigung bei verdächtigen Aktivitäten, z. B. mehrfachen fehlgeschlagenen Logins. Noch nicht umgesetzt.

---

## 10. Audit-Checkliste (Prüfvorlage)

| Bereich | Prüfpunkt | Status | Bemerkung |
| :--- | :--- | :--- | :--- |
| **AuthN** | Sind Passwörter sicher gehasht? | [x] | bcrypt (Cost 12) |
| **AuthN** | Sind Session-Tokens opak, serverseitig widerrufbar und befristet? | [x] | `app.sessions`, 7 Tage, `revoked`-Flag; Abmelden löscht die Sitzung serverseitig |
| **AuthN** | Liegen Session-Tokens nur als Hash in der DB? | [x] | SHA-256 in `token_hash` (V96) |
| **AuthZ** | Greift RLS in der Datenbank korrekt? | [x] | Verifiziert via rls_audit.sql |
| **Sandbox** | Laufen Docker-MCP-Server unter Rootless-Docker mit Härtungs-Flags? | [x] | Flags setzt der Orchestrator beim Start |
| **Sandbox** | Sind Paket-MCP-Server (`npx`, `uvx`) isoliert? | [ ] | Nein — sie laufen im Host-Container; nur Paket-Allowlist |
| **Sandbox** | Werden Ressourcen-Limits (`cpu`, `mem`) erzwungen? | [x] | Konfigurierbar via config |
| **Netzwerk** | Ist die CSP in der WebUI aktiv und strikt? | [x] | Via Fastify Helmet |
| **Netzwerk** | Wird die URL entfernter MCP-Server gegen die Allowlist geprüft? | [x] | Beim Anlegen (`allowlist.urls`) |
| **Netzwerk** | Ist ausgehender Verkehr von MCP-Containern eingeschränkt? | [ ] | Nein — keine Egress-Kontrolle |
| **Netzwerk** | Sind MCP-Container von der Datenbank getrennt? | [ ] | Nein — gleiches Docker-Netz; Schutz nur durch DB-Passwort |
| **Secrets** | Werden API-Keys niemals an Clients ausgeliefert? | [x] | Redaktion an der API-Grenze (seit 0.5.0) |
| **Secrets** | Liegen Provider-Keys verschlüsselt in der DB? | [ ] | Nein — nur `secret:`-Referenzen halten den Wert aus der DB heraus |
| **Input** | Werden alle API-Inputs gegen Schemas validiert? | [ ] | Nein — nur MCP-Konfigurationen, Chain-Specs und Tool-Argumente; sonst Prüfung im Handler |
| **Audit** | Werden MCP-Server-Starts im Audit-Log erfasst? | [x] | Logging im Host aktiv |
| **Skills** | Ist Pfad-Traversal bei Skill-Dateizugriffen geblockt? | [x] | `safeSkillPath()` in SkillService |
| **Skills** | Werden Skill-Scope-Berechtigungen serverseitig geprüft? | [x] | Via RLS + Handler-Check |
| **Skills** | Läuft Skill-Script-Ausführung isoliert vom Host? | [ ] | Nein — cli-tools läuft im Host-Container |


---

## 11. Bekannte Grenzen

Diese Grenzen sind Eigenschaften des heutigen Entwurfs, keine Sicherheitslücken. Wer Ontheia betreibt, sollte sie kennen.

- **Ein Admin-Konto bedeutet Kontrolle über den Host.** Ein Admin legt MCP-Server an, und ein MCP-Server ist ausgeführter Code. Admin-Rechte nur an Personen vergeben, denen man den Server selbst anvertrauen würde.
- **Paket-MCP-Server und Skill-Skripte laufen im Host-Container.** Server mit `npx`, `uvx`, `bun` oder `python` laufen ohne eigene Isolation. Das gilt auch für `cli-tools`, über den Skill-Skripte laufen; seine Befehls-Allowlist enthält `node`, `python3` und `uv`. Code in diesen Prozessen sieht die Umgebungsvariablen des Hosts, also auch Provider-Keys aus `secret:`-Referenzen, und dessen Datenbankzugang.
- **Row Level Security schützt nicht vor Code im Host-Container.** Der Host teilt der Datenbank pro Anfrage mit, für welchen Benutzer er handelt. Code mit dem Datenbankzugang des Hosts kann sich als beliebiger Benutzer ausgeben. RLS fängt Fehler in Abfragen ab, keinen kompromittierten Host.
- **Der Host steuert den Docker-Daemon.** Der Host-Container hat den Socket des rootless Docker-Daemons eingebunden, um MCP-Container zu starten. Wer den Host übernimmt, kann Container starten, mit den Rechten des unprivilegierten Benutzers, unter dem Docker läuft.
- **Keine Netztrennung für MCP-Container.** Docker-MCP-Server laufen im selben Netz wie Host und Datenbank und dürfen ins Internet. Eine Egress-Kontrolle gibt es nicht (siehe Abschnitt 6).
- **Zugangsdaten liegen unverschlüsselt in der Datenbank,** wenn sie direkt eingetragen werden: Provider-Keys aus der Admin-UI und Umgebungswerte in MCP-Konfigurationen. Nur `secret:NAME`-Referenzen halten den Wert aus der Datenbank heraus.
- **Das Sitzungstoken liegt im `localStorage`.** Ein erfolgreiches XSS legt es offen; die strikte CSP ist hier die Schutzmaßnahme (siehe Abschnitt 2). Eine Multi-Faktor-Anmeldung gibt es noch nicht.
- **Prompt Injection wird nicht verhindert.** Ein Modell kann Anweisungen folgen, die in einer Webseite, einem Dokument oder Webhook-Daten stecken. Die Sicherung sind Tool-Freigaben: Werkzeuge, die Daten verändern oder versenden, sollten eine Freigabe verlangen. Werkzeuge ohne Freigabe kann ein manipuliertes Modell aufrufen.
- **Kein TLS im Stack.** Host und Web-UI sprechen HTTP. Für Zugriffe über ein nicht vertrauenswürdiges Netz gehört ein Reverse Proxy mit TLS davor, siehe [Reverse Proxy](/de/configuration/04_reverse_proxy/).
- **Keine Alarmierung.** Verdächtige Aktivitäten wie gehäufte Fehlanmeldungen werden protokolliert, aber nicht gemeldet (siehe Abschnitt 9).

---

## 12. Implementierungs-Roadmap (Kritische Schwachstellen)

### 1. API-Absicherung (`/runs` & Autorisierung)
- [x] **Strikte Authentifizierung für `/runs`:** `requireSession` im `POST /runs`-Handler erzwingen.
- [x] **Agent-Berechtigungsprüfung:** Zugriffsschutz für Agenten vor dem Run-Start validieren.
- [x] **Rate-Limiting Fix:** Konsistentes Rate-Limiting für alle Nutzer sicherstellen.
- [x] **Autorisierter Policy-Lookup:** Datenbank-Lookups für Memory-Policies absichern.

### 2. WebUI & Browser-Sicherheit
- [x] **Fastify Helmet Integration:** Sicherheits-Header (CSP, HSTS, etc.) via `@fastify/helmet` aktivieren.
- [x] **Strikte CSP:** `connect-src` auf notwendige Provider-Endpunkte einschränken.
- [x] **Frame- & Clickjacking-Schutz:** `X-Frame-Options` und `X-Content-Type-Options` setzen.

### 3. Sitzungs- & Verbindungshärtung
- [x] **Bearer-Tokens statt Cookies:** Die Authentifizierung nutzt opake Session-Tokens im `Authorization`-Header — es gibt keine Cookie-Flags zu justieren.
- [x] **CORS-Einschränkung:** Wechsel von `origin: true` zu einer expliziten Allowlist.
- [x] **CSRF-Schutz:** Durch den Wechsel auf Bearer-Tokens strukturell erledigt.

### 4. Datenbank & Multi-Tenancy (Row Level Security)
- [x] **RLS-Framework:** Migration `V36` erstellt und `withRls`-Helper im Backend implementiert.
- [x] **Kern-Entitäten (Read/Write):**
    - [x] **Chat-System:** `GET /chats`, `GET /chats/:id`, `PATCH /chats/:chatId`, `DELETE /chats/:chatId` und automatische Isolation von Chat-Nachrichten via RLS umgesetzt.
    - [x] **Projekt-Verwaltung:** Vollständige RLS-Absicherung für Projekte (`GET`, `POST`, `PATCH`, `DELETE`).
    - [x] **Agent-Management:** `GET /agents`, `POST /agents`, `PATCH /agents/:id`, `DELETE /agents/:id` nutzen `withRls`. Sichtbarkeiten (public/private) werden auf DB-Ebene durch Policies erzwungen.
- [x] **Historie & Einstellungen:**
    - [x] **Run Logs:** Zugriff auf `/runs/:id` und `/runs/recent` via RLS abgesichert. `requireSession` für alle Run-Endpunkte ergänzt.
    - [x] **User Settings:** Persönliche Einstellungen und Profil-Daten (`/auth/me`) via RLS geschützt.
- [x] **Erweiterte Ressourcen:**
    - [x] **Chain-Absicherung:** RLS-Policies für `app.chains` und `app.chain_versions` implementiert (`V37`) und alle Routen auf `withRls` umgestellt.
    - [x] **Task-Isolation:** `app.tasks` um `owner_id` erweitert und via RLS abgesichert.
- [x] **Vektordaten & Memory:**
    - [x] **RLS für `vector`-Schema:** Namespace-Isolation auf DB-Ebene via `owner_id` und RLS-Policies umgesetzt. `MemoryAdapter` und API-Routen wurden auf `withRls` umgestellt.
- [x] **Abschluss & Validierung:**
    - [x] **Security Audit:** Systematische Testläufe zur Verifizierung der Mandantentrennung erfolgreich durchgeführt (`scripts/rls_audit.sql`). Rekursionsfehler in Policies behoben.
    - [x] **RLS Cleanup:** Redundante Filter wurden geprüft; RLS-Erzwingung via `FORCE ROW LEVEL SECURITY` aktiviert.


### 5. Observability & Auditing
- [x] **Security Auditing:** Protokollierung von unbefugten Zugriffsversuchen.
- [x] **Security Monitoring & Dashboard (Minimal-Lösung):**
    *   **Backend-Integration:** Erledigt. `GET /memory/stats` liefert aggregierte Sicherheitswarnungen.
    *   **Admin-Konsole:** Erledigt. Monitoring-Widgets in "Memory & Audit" integriert.
    *   **User-Info:** Erledigt. Trennung zwischen Admin-Status und Nutzer-Status gewahrt.


