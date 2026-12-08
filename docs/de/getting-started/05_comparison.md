---
title: "Ontheia im Vergleich"
---

*Stand: Dezember 2026. Die genannten Projekte entwickeln sich schnell; maßgeblich sind ihre eigenen Dokumentationen.*

Es gibt mehrere gute, selbst hostbare Werkzeuge rund um KI-Agenten. Diese Seite soll helfen, das passende zu finden. Sie beschreibt, was jedes Projekt gut kann, wo Ontheia anders ansetzt und wann ein anderes Projekt die bessere Wahl ist.

## Wo Ontheia ansetzt

Ontheia ist eine Agentenplattform, mit der man chattet oder Arbeit an KI-Agenten delegiert. Die Agenten arbeiten mit Werkzeugen, die über MCP und Skills angebunden sind. Aufträge bekommen sie auf zwei Wegen: im Chat vom Benutzer oder als Automation, ausgelöst durch einen Zeitplan oder einen Webhook. Im zweiten Fall arbeiten sie selbstständig, ohne dass jemand zusieht. Darauf ist der Rest ausgerichtet.

**Kontrolle**

- **Freigaben pro Agent und Werkzeug:** Jedes MCP-Werkzeug ist für einen Agenten erlaubt, freigabepflichtig oder gesperrt. Das gilt auch, wenn ein Agent an einen anderen delegiert: Der Sub-Agent hält die ganze Kette an, und die Anfrage nennt ihn beim Namen.
- **Inbox:** Ergebnisse, Fehler und wartende Freigaben unbeaufsichtigter Läufe landen an einer Stelle; auf Wunsch kommt eine Push-Nachricht aufs Handy (ntfy).
- **Trace:** Zu jedem Lauf zeigt ein Panel, welche Gedächtnis-Einträge mit welcher Relevanz in die Antwort eingeflossen sind, jeden Werkzeugaufruf mit Argumenten und Ergebnis, das Reasoning pro Agent und Sub-Agent und die technischen Ereignisse. Es ist eingebaut und braucht keinen Zusatzdienst.

**Agenten, die zusammenarbeiten**

- **Delegation:** Ein Agent gibt Teilaufgaben an einen anderen Agenten, einen bestimmten Task oder eine bestimmte Chain ab. Jeder Sub-Agent arbeitet mit seinem eigenen Auftrag und seinem eigenen Gedächtnis.
- **Chains:** Mehrstufige Abläufe aus Agenten, Werkzeugen, Gedächtnis und HTTP-Aufrufen, mit Verzweigungen, Schleifen, parallelen Zweigen und Wiederholungen, versioniert. Ein Agent kann intern eine Chain sein, ohne dass sich für den Aufrufer etwas ändert.
- **Skills:** Der offene SKILL.md-Standard, mit Scripts, die auch stundenlang im Hintergrund laufen können. Ein mitgelieferter Skill-Creator legt Skills an und testet, ob sie anspringen.

**Arbeit mit Dokumenten und Wissen**

- **Artefakte sind Dateien:** Was ein Agent schreibt, liegt als echte Datei auf dem Server und lässt sich im Seitenpanel ansehen und sicher bearbeiten; PDFs und Bilder öffnen in einer Leseansicht. Die Datei bleibt über den Chat hinaus nutzbar, auch für Automationen.
- **Wissensimport:** Ein Verzeichnisbaum wird in einem Durchgang zu einer Hierarchie von Wissensbereichen; PDFs werden vorher in Markdown umgewandelt, das man prüfen kann. Agenten lesen gezielt nur die Bereiche, die ihnen zugewiesen sind.

**Betrieb**

- **Mehrbenutzer bis in die Datenbank:** Rollen, Teams und Projekte; PostgreSQL Row Level Security trennt die Daten der Benutzer, auch das Gedächtnis (pgvector).
- **Alles auch per API:** Der Host ist eigenständig, die Web-UI nutzt nur seine API. Chats, Agenten, Läufe und Freigaben lassen sich aus Scripts und anderen Anwendungen steuern.
- **Vom eigenen Rechner bis zum Team-Server:** Installiert wird mit Docker, unter Linux und unter Windows mit WSL2 (getestet), unter macOS über Docker. Für eine Person genügt der eigene Rechner, für ein Team ein Server.
- **Lizenz:** AGPL-3.0, für Firmen zusätzlich eine kommerzielle Lizenz.

Die Bausteine einzeln gibt es auch anderswo. Ontheia verbindet sie in einem Paket.

## Open WebUI

**Was es ist:** Die verbreitetste selbst gehostete Chat-Oberfläche, ursprünglich für lokale Modelle über Ollama, heute für viele Anbieter.

**Was es gut kann:** Eine sehr ausgereifte Chat-Oberfläche mit großer Community und vielen Erweiterungen, gutes RAG und feine Berechtigungen für Gruppen.

**Wo Ontheia anders ansetzt:** Open WebUI ist vom Chat her gedacht; mehrstufige Abläufe entstehen dort in Python-Erweiterungen. Ontheia stellt unbeaufsichtigte Läufe mit Freigaben, Inbox, Delegation und Chains in den Mittelpunkt.

**Besser geeignet, wenn** vor allem eine ausgereifte Chat-Oberfläche für viele Nutzer gebraucht wird, mit großem Ökosystem an Erweiterungen.

**Lizenz:** Open WebUI License, BSD-3-Clause mit Branding-Klausel ([LICENSE](https://github.com/open-webui/open-webui/blob/main/LICENSE)). **Doku:** [docs.openwebui.com](https://docs.openwebui.com/)

## LibreChat

**Was es ist:** Eine selbst gehostete Chat-Plattform für viele Anbieter, die sich zu einer Agenten-Plattform entwickelt hat.

**Was es gut kann:** Vielseitige Agenten im Chat, die zusammenarbeiten und Code ausführen können, starke Unternehmens-Anmeldung (OAuth2, LDAP) und eine OpenAI-kompatible Agents API.

**Wo Ontheia anders ansetzt:** LibreChat ist Ontheia am nächsten und vom Chat her gewachsen; dort hat es deutlich mehr Funktionen. Ontheia hat Webhook-Trigger mit eigener Adresse, Token und Warteschlange, eine gemeinsame Inbox für alle unbeaufsichtigten Läufe, Chains mit Verzweigungen und Schleifen und einen eingebauten Trace.

**Besser geeignet, wenn** eine vielseitige Chat-Plattform mit Agenten, Unternehmens-Anmeldung und einer großen Community im Vordergrund steht.

**Lizenz:** MIT ([LICENSE](https://github.com/danny-avila/LibreChat/blob/main/LICENSE)). **Doku:** [librechat.ai/docs](https://www.librechat.ai/docs)

## Dify

**Was es ist:** Eine Plattform zum Bauen und Betreiben von LLM-Anwendungen: Workflows, RAG-Pipelines und Agenten auf einer grafischen Arbeitsfläche.

**Was es gut kann:** Ein ausgereifter visueller Workflow-Editor mit Laufhistorie pro Knoten, eine starke RAG-Pipeline und die Veröffentlichung fertiger Anwendungen als Web-App, API oder MCP-Server.

**Wo Ontheia anders ansetzt:** Dify richtet sich an Teams, die LLM-Anwendungen für andere bauen und veröffentlichen; gechattet wird mit der jeweils veröffentlichten App. Ontheia ist ein Arbeitsplatz für die eigenen Agenten einer Organisation: Chat, unbeaufsichtigte Läufe, Delegation und Freigaben für dieselben Agenten, mit Benutzertrennung in der Datenbank.

**Besser geeignet, wenn** LLM-Anwendungen gebaut, getestet und als App oder API veröffentlicht werden sollen.

**Lizenz:** Apache 2.0 mit Zusatzbedingungen ([LICENSE](https://github.com/langgenius/dify/blob/main/LICENSE)). **Doku:** [docs.dify.ai](https://docs.dify.ai/)

## n8n

**Was es ist:** Eine Plattform für Workflow-Automatisierung mit sehr vielen Integrationen, die KI-Agenten als Bausteine in Workflows einbindet.

**Was es gut kann:** Über 1.500 Integrationen und tausende Vorlagen, ein visueller Editor mit Code, wo nötig, und menschliche Freigaben für einzelne Werkzeugaufrufe über Chat, Slack, E-Mail und andere Kanäle.

**Wo Ontheia anders ansetzt:** n8n denkt in Workflows, in denen ein Agent ein Schritt ist. Ontheia denkt in Agenten, mit denen man auch chattet und die bei Bedarf unbeaufsichtigt laufen, mit eigenem Gedächtnis pro Agent und Benutzer. Für viele feste Integrationen zwischen Systemen ist n8n die reifere Wahl.

**Besser geeignet, wenn** es vor allem um Automatisierung zwischen vielen Diensten geht und ein Agent ein Baustein darin ist.

**Lizenz:** Sustainable Use License, fair-code ([LICENSE.md](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)). **Doku:** [docs.n8n.io](https://docs.n8n.io/)

## AnythingLLM

**Was es ist:** Eine Anwendung für den Chat mit eigenen Dokumenten und Agenten, als Desktop-App oder Docker-Installation.

**Was es gut kann:** Ein sehr einfacher Einstieg, besonders als Desktop-App mit lokalen Modellen, und eine gute Dokumentverarbeitung mit vielen Vektor-Datenbanken und Datenquellen.

**Wo Ontheia anders ansetzt:** AnythingLLM ist stark beim Einzelnen und seinen Dokumenten. Ontheia ist für mehrere Benutzer und unbeaufsichtigte Läufe mit Freigaben gebaut, mit Delegation zwischen Agenten. Installiert wird es mit Docker; eine Desktop-App mit eigenem Installer gibt es nicht.

**Besser geeignet, wenn** schnell und lokal mit eigenen Dokumenten gearbeitet werden soll, etwa auf dem eigenen Rechner.

**Lizenz:** MIT ([LICENSE](https://github.com/Mintplex-Labs/anything-llm/blob/master/LICENSE)). **Doku:** [docs.anythingllm.com](https://docs.anythingllm.com/)

## Wo Ontheia schwächer ist

**Projekt**

- **Ein Maintainer.** Die anderen Projekte haben Teams oder große Communities, mehr Tests in der Breite und schnellere Reaktionen.
- **Kleineres Ökosystem.** Es gibt weniger fertige Integrationen, Vorlagen und Erweiterungen. Werkzeuge kommen über MCP-Server, die man selbst auswählt und einrichtet.
- **Jünger.** Manches ist weniger erprobt. Die bekannten Grenzen des Sicherheitsmodells sind im [Sicherheitskonzept](/de/security/01_security_concept/#11-bekannte-grenzen) beschrieben, darunter, dass Skill-Scripts und Paket-MCP-Server im Host-Container laufen.

**Funktionen**

- **Kein grafischer Workflow-Editor.** Chains werden als Liste von Schritten mit Formularfeldern und JSON-Parametern gebaut. n8n und Dify bieten eine Arbeitsfläche mit Knoten und Testläufen pro Schritt.
- **Dateien kommen über den Server.** Dokumente für den Wissensimport und neue Skills legt man auf dem Server ab; einen Upload im Browser gibt es noch nicht.
- **Keine API-Schlüssel und kein OpenAI-kompatibler Endpunkt.** Scripts melden sich mit einem Benutzerkonto an. Fremde Anwendungen mit OpenAI-Anbindung lassen sich nicht direkt an Ontheia-Agenten hängen.
- **Delegation nacheinander.** Beauftragt ein Agent in einem Schritt mehrere Sub-Agenten, arbeiten sie nacheinander. Gleichzeitig laufen Sub-Agenten nur über den Parallel-Schritt einer Chain.
- **Teilen ist begrenzt.** Prompt-Vorlagen sind privat, Skills entweder global oder privat. Feinere Freigaben an Gruppen fehlen noch.
- **Keine interaktiven Artefakte.** HTML und SVG werden nicht live gerendert.

---

*Etwas veraltet oder falsch dargestellt? Hinweise und Korrekturen sind als [Issue](https://github.com/Ontheia/ontheia/issues) oder Pull Request willkommen.*
