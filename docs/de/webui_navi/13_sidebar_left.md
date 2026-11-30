# Linke Sidebar

Die linke Sidebar ist die primäre Navigation der Chat-Ansicht.

---

## Aufbau

```
Logo / Header
────────────────────
[+ Neuer Chat]
Posteingang (Zähler)
Suchfeld
────────────────────
── Projekte ──
  Projekt-Name
    Chat-Einträge
── Verlauf ──
  Chat-Einträge (ohne Projekt)
────────────────────
Benutzermenü (Avatar)
```

---

## Elemente

### Neuer Chat
Button oben links — öffnet einen leeren Chat ohne Projekt-Zuordnung.

### Posteingang
Öffnet den [Posteingang](/de/webui_navi/16_inbox/) mit den Freigaben, Ergebnissen und Fehlern von Hintergrundläufen. Die Zahl daneben nennt die offenen Einträge; bei eingeklappter Sidebar zeigt ein Punkt am Symbol, dass etwas offen ist.

### Suchfeld
Beim Tippen filtert das Feld die Chat-Liste nach Titel, lokal über die geladenen Einträge.

**Enter** oder der Button **↵** rechts im Feld durchsucht den **Inhalt** aller eigenen Chats (ab 3 Zeichen). Die Treffer erscheinen im Chatbereich unter der Adresse `/search?q=…`; auf dem Handy schließt sich die Sidebar dabei.

- Gesucht wird in den eigenen Nachrichten, den Antworten der Agenten und in den Chat-Titeln, auch in Projekten und in Chats aus Triggern und Zeitplänen. Werkzeugergebnisse, Systemnachrichten und gelöschte Nachrichten gehören nicht dazu.
- Jedes Wort zählt auch als Wortanfang: „rechnung" findet „Rechnungsnummer". Bei mehreren Wörtern muss jedes in derselben Nachricht vorkommen.
- Die Liste ist nach Chats gruppiert und nach Relevanz sortiert; ein Treffer im Titel zählt am stärksten. Je Chat stehen Titel, Projekt, Datum und bis zu drei Treffer mit Ausschnitt, das Suchwort hervorgehoben. „+ n weitere Treffer" öffnet den Chat.
- Ein Klick auf den Titel öffnet den Chat, ein Klick auf einen Treffer springt im Chat zu dieser Nachricht und hebt sie kurz hervor.
- Zuerst erscheinen 20 Chats, **Weitere Chats laden** holt die nächsten. Mit „Zurück" im Browser kommt man aus dem Chat wieder zur Trefferliste.
- Wechselt man aus der Trefferliste in einen Chat, wird das Suchfeld geleert, damit die Sidebar nicht weiter nach dem Suchbegriff gefiltert bleibt. Auf der Trefferliste steht der Begriff wieder im Feld.

### Projekte
Gruppiert Chats unter einem frei wählbaren Projektnamen. Ein Chat kann einem Projekt zugeordnet werden. Projekte sind benutzerspezifisch (nur für den eigenen Account sichtbar).

### Verlauf
Zeigt alle Chats ohne Projekt-Zuordnung, chronologisch absteigend.

### Chat-Titel
Ein neuer Chat heißt zunächst wie seine erste Nachricht. Ist in der Administration ein Summarizer-Modell eingestellt ([Allgemein › Summarizer](/de/webui_navi/02_admin_general/)), benennt es den Chat nach der ersten erfolgreichen Antwort einmalig mit 3 bis 6 Wörtern in der Sprache des Gesprächs. Der neue Titel erscheint nach wenigen Sekunden ohne Neuladen.

- Ein Titel, den du selbst vergibst (Umbenennen), wird nie überschrieben, auch nicht, wenn du während der Erzeugung umbenennst.
- Chats aus Triggern und Zeitplänen behalten den Titel aus ihrer Vorlage.
- Schlägt die Erzeugung fehl oder ist kein Modell eingestellt, bleibt die erste Nachricht der Titel.

### Chat-Eintrag (Kontextmenü)
Rechtsklick oder ⋯-Menü auf einem Chat-Eintrag:

| Aktion | Beschreibung |
| --- | --- |
| Umbenennen | Chat-Titel ändern. |
| In Projekt verschieben | Chat einem Projekt zuordnen oder daraus entfernen. |
| Löschen | Chat dauerhaft löschen (mit Bestätigung). |

### Chat-Eintrag (laufender Run)
Läuft in einem Chat gerade ein Run, ersetzt ein **Stop-Button** (Quadrat-Symbol, Hover rot) das Drei-Punkte-Menü an der Position der Aktionsfläche. Ein Klick sendet `POST /runs/:id/stop` und beendet den Run; das Menü ist erst wieder erreichbar, wenn der Server den Endzustand gemeldet hat und der Button verschwunden ist. In der Mobil-Ansicht ist der Button dadurch der einzige Weg, einen laufenden Run zu stoppen, ohne den Chat zu öffnen (siehe auch [Rechte Sidebar — Run-Status](/de/webui_navi/14_sidebar_right/)).

---

## Benutzermenü (Avatar-Dropdown)

Am unteren Rand der linken Sidebar. Öffnet ein Dropdown-Menü mit:

| Eintrag | Ziel |
| --- | --- |
| **Administration** | Admin-Konsole (nur für Admins sichtbar) |
| **Einstellungen** | Benutzereinstellungen |
| **Automatisierung** | Zeitpläne und Trigger |
| **Dokumentation** | Öffnet [docs.ontheia.ai](https://docs.ontheia.ai) in einem neuen Tab — in der Sprache der Oberfläche |
| **Abmelden** | Session beenden |

> **Dokumentation** steht durch einen Trenner abgesetzt und trägt ein Pfeil-Symbol: Die Einträge darüber führen innerhalb der Installation, dieser verlässt sie.
