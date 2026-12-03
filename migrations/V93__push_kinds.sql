BEGIN;

-- Push-Benachrichtigung (ntfy) pro Cron-Job und pro Trigger: bei welchen
-- Arten von Posteingangs-Einträgen der Besitzer eine Nachricht bekommt.
-- Standard: Freigaben und Fehler, keine Ergebnisse. Wohin die Nachricht geht
-- (Topic, Token), steht in den Benutzereinstellungen.
ALTER TABLE app.cron_jobs
    ADD COLUMN IF NOT EXISTS push_kinds text[] NOT NULL DEFAULT ARRAY['approval', 'error']::text[]
        CHECK (push_kinds <@ ARRAY['approval', 'error', 'result']::text[]);

ALTER TABLE app.triggers
    ADD COLUMN IF NOT EXISTS push_kinds text[] NOT NULL DEFAULT ARRAY['approval', 'error']::text[]
        CHECK (push_kinds <@ ARRAY['approval', 'error', 'result']::text[]);

COMMIT;
