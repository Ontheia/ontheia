BEGIN;

-- Selbstregistrierung war seit V49 standardmäßig an. Für eine Installation,
-- die oft nur einen oder wenige Nutzer hat, ist „aus“ die sichere Vorgabe:
-- sonst kann jeder, der den Host erreicht, Konten anlegen, die auf Freigabe
-- warten. Wer die Selbstregistrierung nutzt, schaltet sie in der
-- Admin-Konsole (Allgemeine Einstellungen) wieder ein.
UPDATE app.system_settings
   SET value = 'false'::jsonb,
       updated_at = now()
 WHERE key = 'allow_self_signup';

COMMIT;
