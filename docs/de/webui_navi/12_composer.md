# Composer

Der Composer ist die Eingabeleiste am unteren Rand der Chat-Ansicht. Er besteht aus drei Bereichen.

---

## Texteingabe

Mehrzeilige Textarea für die Nachricht. Wächst automatisch mit dem Inhalt.

- **Enter** → Nachricht senden (Desktop)
- **Shift + Enter** → Zeilenumbruch
- **Button ↑ (Senden)** → Nachricht absenden
- **Button ■ (Stopp)** → Laufenden Run abbrechen (erscheint während einer Ausführung)

### Befehle mit „/"

Ein **„/"** am Anfang der Eingabe oder nach einem Leerzeichen öffnet über der Textarea ein Befehlsmenü. Weiteres Tippen filtert es, „/su" zeigt nur noch die Suche.

| Befehl | Wirkung |
| --- | --- |
| **/vorlage** (auch `/template`) | Das Menü zeigt die [Prompt-Vorlagen](#prompt-vorlagen-popover) zum gewählten Task bzw. zur Chain, zum Agenten und die globalen. Tippen filtert nach Titel und Inhalt. Die gewählte Vorlage wird dort eingefügt, wo das „/wort" stand. |
| **/optimieren** (auch `/optimize`) | Schreibt den Prompt im Composer mit zusätzlichem Kontext um (Prompt-Optimierer). Der Text neben dem „/wort" wird ersetzt; währenddessen ist die Eingabe gesperrt. Erscheint nur, wenn ein Optimierer eingerichtet ist (`VITE_PROMPT_OPTIMIZER_CHAIN_ID`). |
| **/suche** (auch `/search`) | Macht die Textarea zum Suchfeld für die [Suche im Chat](/de/user/chat/04_interactions/). |
| **/kopieren** (auch `/copy`) | Kopiert die letzte Antwort des Agenten in die Zwischenablage. |
| **/umbenennen** (auch `/rename`) | Zeigt den Titel des Chats markiert in der Textarea. **Enter** speichert den neuen Titel, **Esc** bricht ab. |
| **/neu** (auch `/new`) | Öffnet einen neuen Chat ohne Projekt, wie „Neuer Chat" in der Seitenleiste. Text neben dem „/wort" steht danach im Composer des neuen Chats. |
| **/trace** | Blendet das [Trace-Panel](/de/user/chat/05_trace_panel/) ein oder aus. |

- **Bedienung:** Pfeiltasten wählen, **Enter** oder **Tab** führt aus, **Esc** schließt das Menü und lässt den Text stehen. Ein Klick auf einen Eintrag geht auch.
- **Mitten im Text:** Ausgeführt wird nur das „/wort", es verschwindet aus der Eingabe. Der übrige Text bleibt stehen.
- **Kein Treffer:** Passt kein Befehl mehr, schließt sich das Menü, und der Text wird ganz normal gesendet, etwa ein Pfad wie `/home/user/datei.txt`. „und/oder" oder eine URL öffnen das Menü gar nicht.
- **Modi:** `/vorlage`, `/suche` und `/umbenennen` nutzen die Textarea vorübergehend für ihre eigene Eingabe. Darüber steht ein Etikett mit **✕**. **Esc** oder **✕** beenden den Modus, danach steht der vorher geschriebene Text wieder da.
- **Leerer Chat:** Solange ein Chat keine Nachrichten hat, bietet das Menü nur `/vorlage` und `/optimieren` an.
- **Während eines Laufs** ist die Textarea gesperrt und damit auch das Menü.

---

## Tool-Freigabe-Banner

Wenn ein Agent ein Tool aufrufen möchte und die Tool-Freigabe auf „Nachfragen" steht, erscheint oberhalb der Textarea ein Genehmigungsbanner mit:

| Aktion | Beschreibung |
| --- | --- |
| **Einmalig erlauben** | Tool wird für diesen Aufruf freigegeben. |
| **Immer erlauben** | Tool wird für die gesamte Session dauerhaft freigegeben. |
| **Ablehnen** | Tool-Aufruf wird verweigert. |

Tool-Name, MCP-Server und Aufruf-Argumente werden im Banner angezeigt.

---

## Untere Leiste (Composer-Bar)

Linke Seite: **Provider/Agent-Auswahl** — rechte Seite: **Aktions-Buttons**.

### Provider/Agent-Auswahl (links)

Zwei gekoppelte Dropdowns:

| Dropdown | Inhalt |
| --- | --- |
| **Primär** | Provider (z. B. „OpenAI") oder Agent (z. B. „Personal Assistant") |
| **Sekundär** | Bei Provider: Modell · Bei Agent: Task oder Chain |

Nur Einträge mit aktivem „Im Composer anzeigen"-Flag erscheinen in der Auswahl.

Die Auswahl wird pro Chat gespeichert (bleibt nach Chat-Wechsel und Neuladen erhalten). Beim Wechsel auf einen Agenten übernimmt Ontheia dessen vom Administrator konfigurierten Tool-Freigabe-Modus für diesen Chat; eine Provider-Auswahl lässt den aktuellen Tool-Freigabe-Modus unverändert.

### Aktions-Buttons (rechts)

| Button | Beschreibung |
| --- | --- |
| **Kontextgröße (z. B. „8,9k T")** | Zeigt die Tokenanzahl des Prompts der letzten Anfrage (Kontext-Auslastung). Hover zeigt den genauen Wert. |
| **Shield / ShieldCheck** | Tool-Freigabe-Modus umschalten: „Nachfragen" ↔ „Voller Zugriff". Nur sichtbar wenn ein Agent gewählt ist. |
| **Lesezeichen+** | Prompt-Vorlagen öffnen (siehe unten). |

---

## Prompt-Vorlagen (Popover)

Öffnet sich über den Lesezeichen-Button. Ermöglicht das Speichern und Wiederverwenden häufiger Eingaben.

**Scope-Auswahl:** Vorlagen können einem Bereich zugeordnet werden:

| Scope | Beschreibung |
| --- | --- |
| **Task** | Spezifisch für den aktuell gewählten Task. |
| **Agent** | Spezifisch für den aktuell gewählten Agenten. |
| **Chain** | Spezifisch für die aktuell gewählte Chain. |
| **Global** | Für alle Kontexte verfügbar. |

**Aktionen:** Vorlage an der Cursorposition einfügen · Vorlage speichern · Vorlage löschen. Schneller einfügen lässt sich eine Vorlage mit dem Befehl `/vorlage`.

---

## Warnungen & Fehler

Über dem Composer werden Warnhinweise und Fehlermeldungen als Toast-Benachrichtigungen eingeblendet. Sie können einzeln über das **×**-Symbol geschlossen werden.
