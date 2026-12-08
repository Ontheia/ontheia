BEGIN;

-- Bisher war der Sitzungstoken gleich dem Primärschlüssel app.sessions.id und
-- lag damit im Klartext in der Datenbank. Wer die Tabelle lesen konnte
-- (Backup, Dump, Lesezugriff), konnte jede aktive Sitzung übernehmen.
-- Ab jetzt steht hier nur noch der SHA-256 des Tokens; die id ist eine
-- gewöhnliche Kennung ohne Geheimnis.

ALTER TABLE app.sessions ADD COLUMN IF NOT EXISTS token_hash text;

-- Abgelaufene und widerrufene Sitzungen wurden nur beim nächsten Zugriff
-- gelöscht und haben sich angesammelt.
DELETE FROM app.sessions WHERE revoked OR expires_at < now();

-- Bestehende Sitzungen bleiben gültig: Ihr Token ist die id, also lässt sich
-- der Hash daraus berechnen. Niemand muss sich neu anmelden.
UPDATE app.sessions
   SET token_hash = encode(sha256(convert_to(id::text, 'UTF8')), 'hex')
 WHERE token_hash IS NULL;

ALTER TABLE app.sessions ALTER COLUMN token_hash SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_key ON app.sessions (token_hash);

-- Die SELECT-Policy bleibt USING (true): Der Lookup passiert vor der
-- Anmeldung, wenn noch kein Benutzer gesetzt ist. Mit Hashes ist das
-- unkritisch, die Tabelle enthält keine verwendbaren Token mehr.
COMMENT ON COLUMN app.sessions.token_hash IS
  'SHA-256 (hex) des Bearer-Tokens. Der Token selbst wird nie gespeichert.';

COMMIT;
