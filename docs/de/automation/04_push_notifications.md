# Push-Benachrichtigungen (ntfy)

Ein Hintergrundlauf, der dich braucht, soll nicht unbemerkt warten. Schreibt ein Lauf aus einem [Zeitplan](/de/automation/01_overview/) oder einem [Trigger](/de/automation/02_triggers/) einen Eintrag in deinen [Posteingang](/de/automation/03_inbox/), kann Ontheia eine Nachricht aufs Handy schicken. Ein Tipp darauf öffnet den Posteingang.

Ontheia nutzt dafür [ntfy](https://ntfy.sh): einen quelloffenen Push-Dienst mit Apps für Android und iOS. Du kannst den öffentlichen Server `ntfy.sh` nutzen oder einen eigenen betreiben.

## Ablauf

```
Hintergrundlauf schreibt einen Eintrag in den Posteingang
  │
  ▼
Ontheia schickt eine kurze Nachricht an den ntfy-Server (Topic des Besitzers)
  │
  ▼
ntfy-App auf dem Handy zeigt sie an  →  Tipp  →  <Adresse der Web-UI>/inbox
```

Die Nachricht geht raus, nachdem der Eintrag gespeichert ist. Ist der ntfy-Server nicht erreichbar, bleibt der Eintrag wie gewohnt im Posteingang; der Lauf merkt davon nichts.

## Einrichtung durch den Admin

**Pfad:** Avatar-Dropdown → Admin → Allgemein → **Push-Benachrichtigungen**

| Feld | Beschreibung |
| --- | --- |
| Push-Benachrichtigungen erlauben | Standard: aus. Ohne diesen Schalter gehen keine Nachrichten raus, und Benutzer sehen in ihren Einstellungen einen Hinweis. |
| ntfy-Server | Standard: `https://ntfy.sh`. Ein eigener ntfy-Server ist möglich. Benutzer können keinen anderen Server wählen. So kann niemand den Host Anfragen an andere Adressen schicken lassen. |
| Adresse der Web-UI | Der Link in einer Nachricht ist diese Adresse mit `/inbox` dahinter. Vorbelegt mit der Adresse, unter der du die Seite geöffnet hast, zum Beispiel `http://192.0.2.10:5173` oder hinter einem Reverse Proxy `https://ontheia.example.com`. `localhost` kann ein Handy nicht öffnen; die Seite weist darauf hin. Leer: Nachrichten gehen ohne Link raus. |

Der Abschnitt wird mit dem globalen Button **[Einstellungen übernehmen]** gespeichert.

## Einrichtung durch jeden Benutzer

1. Die ntfy-App installieren ([Android](https://play.google.com/store/apps/details?id=io.heckel.ntfy), [iOS](https://apps.apple.com/app/ntfy/id1625396347)).
2. In Ontheia: Avatar-Dropdown → Einstellungen → **Push-Benachrichtigungen**.
3. **[Zufälliges Topic vorschlagen]** klicken, das Topic kopieren und **[Einstellungen übernehmen]**.
4. In der ntfy-App dasselbe Topic auf demselben Server abonnieren.
5. **[Testnachricht senden]**. Sie sollte nach wenigen Sekunden ankommen.

| Feld | Beschreibung |
| --- | --- |
| Topic | Dein Kanal auf dem ntfy-Server. Buchstaben, Ziffern, `-` und `_`, höchstens 64 Zeichen. |
| Zugangstoken | Nur wenn der ntfy-Server eine Anmeldung verlangt. Wird gespeichert und nicht wieder angezeigt; ersetzen oder entfernen ist möglich. |

## Welche Einträge eine Nachricht auslösen

Eingestellt pro Cron-Job und pro Trigger in dessen Dialog (Automatisierung), unter **Push-Benachrichtigung bei**:

| Art | Standard | Nur möglich, wenn der Job … |
| --- | --- | --- |
| Freigabe | an | Freigaben im Posteingang anfragt |
| Fehler | an | Fehler im Posteingang meldet (Trigger: nicht bei **Nichts**) |
| Ergebnis | aus | Ergebnisse im Posteingang meldet (Cron: **Ergebnis melden**; Trigger: **Jedes Ergebnis**) |

So bleibt ein vielbeschäftigter Job still, etwa einer, der jedes gescannte Dokument ablegt, während ein wichtiger Nachtbericht sein Ergebnis melden kann. Einträge, die zu keinem Job gehören, etwa der Hinweis auf Läufe, die ein Neustart des Hosts abgebrochen hat, nutzen den Standard.

## Was eine Nachricht enthält

| Art | Titel | Text | Priorität |
| --- | --- | --- | --- |
| Freigabe | Ontheia: Freigabe nötig | Titel des Eintrags und Werkzeugname (`server › tool`) | hoch |
| Fehler | Ontheia: Lauf fehlgeschlagen | Titel des Eintrags | normal |
| Ergebnis | Ontheia: Lauf fertig | Titel des Eintrags | niedrig |

Argumente von Werkzeugaufrufen, Ergebnistexte und die Daten, die ein Trigger empfangen hat, werden **nie** gesendet. Die siehst du nach dem Tipp in Ontheia, hinter deiner Anmeldung. Der Titel des Eintrags ist der Name des Triggers oder Zeitplans.

Nachrichten erscheinen in der Sprache, die in deinen Einstellungen gewählt ist.

## Datenschutz und Sicherheit

- **Bei `ntfy.sh` ist das Topic der Schutz.** Wer es kennt, kann deine Nachrichten lesen und dir Nachrichten schicken. Nimm das vorgeschlagene zufällige Topic oder betreib einen eigenen ntfy-Server mit Zugriffskontrolle und Zugangstoken.
- **Keine Freigabe aus der Benachrichtigung.** Eine Nachricht öffnet nur den Posteingang. Freigeben oder ablehnen geschieht immer in Ontheia, angemeldet.
- **Speicherung:** Topic und Token liegen in deinen Benutzereinstellungen in der Datenbank, im Klartext, durch Row Level Security von anderen Benutzern getrennt. Das Token gibt die API nie zurück.
- **Grenze:** höchstens 20 Nachrichten pro Benutzer und Minute. Weitere entfallen (die Einträge bleiben im Posteingang) und werden einmal im Log vermerkt.

## Überwachung

Die Prometheus-Kennzahl `ontheia_push_notifications_total` zählt Nachrichten nach `status`: `sent`, `failed`, `dropped`. Fehler werden ohne Topic und Token geloggt.
