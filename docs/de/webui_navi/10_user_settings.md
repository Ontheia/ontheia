# Benutzereinstellungen

**Pfad:** Avatar-Dropdown → Einstellungen

Tab-Leiste: **Allgemein** · **Benutzerkonto** · **Info**

---

## Tab: Allgemein

### Oberfläche & Verhalten

| Feld | Typ | Optionen | Beschreibung |
| --- | --- | --- | --- |
| Sprache | Dropdown | `Deutsch`, `Englisch` | Sprache der Oberfläche und Rückmeldungen. |
| Theme | Dropdown | `Hell`, `Dunkel` | Erscheinungsbild der Anwendung. |
| Desktop-Benachrichtigungen | Toggle | — | Bei aktiven Benachrichtigungen werden neue Antworten, Run-Events und Abschlüsse von automatisierten Cron-Jobs angezeigt. |

### Sidebar Startzustand

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| Linke Sidebar (Navigation) | Checkbox | Beim Start der Anwendung geöffnet. |
| Rechte Sidebar (Aktivität) | Checkbox | Beim Start der Anwendung geöffnet. |

### Sidebar Verlauf & Limits

Steuert, wie viele Einträge in der Sidebar angezeigt werden (min. 5, max. 50).

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| Nachrichten (Chats) | Zahl | Anzahl der neuesten Chats, die der Verlauf und jeder Projektordner in der Sidebar zeigen; die Grenze gilt je Gruppe getrennt. Hat ein Projekt mehr Chats, steht am Ende des Ordners „N weitere". Eine Suche zeigt alle Treffer. |
| Status-Meldungen | Zahl | Maximale Anzahl angezeigter Status-Meldungen. |
| Warnungen | Zahl | Maximale Anzahl angezeigter Warnungen. |

### Standard-Picker

Legt die Vorauswahl beim Start eines neuen Chats fest.

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| Standard Provider oder Agent | Dropdown | Welcher Provider oder Agent im Composer vorausgewählt ist. |
| Standard Tool-Freigabe | Dropdown | Voreingestellte Tool-Freigabe-Stufe (`Nachfragen`, `Voller Zugriff`, `Blockiert`). |

Button: **[Einstellungen übernehmen]**

---

## Tab: Push-Benachrichtigungen

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| Topic | Text | Dein ntfy-Topic. **[Zufälliges Topic vorschlagen]** trägt ein schwer zu erratendes ein; der Kopier-Button kopiert es für die ntfy-App. |
| Zugangstoken (optional) | Passwort | Nur für ntfy-Server mit Anmeldung. Nach dem Speichern nicht wieder sichtbar; **Gespeichertes Token entfernen** löscht es. |

Bei welchen Einträgen eine Nachricht kommt, stellst du pro Cron-Job und Trigger ein (Automatisierung). Gespeichert wird mit dem globalen Button **[Einstellungen übernehmen]**. **[Testnachricht senden]** geht, sobald die Einstellungen übernommen sind. Hat der Admin Push-Benachrichtigungen nicht erlaubt, weist der Tab darauf hin.

> Details: [Push-Benachrichtigungen](/de/automation/04_push_notifications/).

---

## Tab: Benutzerkonto

### Profil

Aktualisiert den Anzeigenamen. Die E-Mail-Adresse ist unveränderlich (dient als eindeutige Kennung).

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| Anzeigename | Text | Sichtbarer Name in der Oberfläche. |
| Admin-Zugriff auf meinen Memory erlauben | Checkbox | Gibt Admins Lesezugriff auf persönliche Namespaces (z. B. `memory/session/chat`). Zugriff wird auditiert. |

### Avatar

Buttons: **[Neues Bild wählen]** · **[Avatar entfernen]**

### Passwort aktualisieren

| Feld | Typ | Beschreibung |
| --- | --- | --- |
| Aktuelles Passwort | Passwort | Verifiziert die Identität. |
| Neues Passwort | Passwort | Mindestens 8 Zeichen. |
| Neues Passwort bestätigen | Passwort | Muss mit dem neuen Passwort übereinstimmen. |

### Daten & Datenschutz

| Aktion | Beschreibung |
| --- | --- |
| **[Export herunterladen]** | Lädt alle Chats, Runs und Memory-Einträge als JSON-Datei herunter (Art. 20 DSGVO). |
| **[Mein Konto löschen]** | Löscht Konto, alle Chats, Runs und persönlichen Memory dauerhaft. Mit Bestätigungsdialog. Nicht rückgängig machbar. |

---

## Tab: Info

Rein informative Seite.

**Kontoübersicht** — Zeigt E-Mail, Rolle und letzte Runs.

**Admin-Session-Token** — Zeigt das aktuelle Authentifizierungs-Token (standardmäßig maskiert). Buttons: **[Token anzeigen / verbergen]** · **[Token kopieren]**.
