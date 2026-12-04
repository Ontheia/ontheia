BEGIN;

-- Neue Tasks bekamen in der Web-UI eine eigene Memory-Policy mit dem
-- Task-Namespace vector.user.<user_id>.task.<task_id> (lesen und schreiben).
-- Weil die Task-Policy feldweise Vorrang hat, ersetzte sie die
-- Lese-Namespaces des Agenten: Die Agenten-Policy griff für diesen Task
-- scheinbar nicht. Neue Tasks erben jetzt die Agenten-Policy. Hier werden
-- bestehende Tasks zurückgesetzt, deren Policy noch exakt dieser Vorgabe
-- entspricht. Selbst angepasste Policies bleiben unverändert, ebenso die
-- Einträge im Task-Namespace.
--
-- ⚠️ chr(36) baut das Dollarzeichen der Platzhalter, sonst ersetzt Flyway
-- sie als eigene Platzhalter und bricht ab (wie in V81).
UPDATE app.tasks
   SET memory = '{}'::jsonb,
       updated_at = now()
 WHERE jsonb_strip_nulls(memory) = jsonb_build_object(
         'read_namespaces', jsonb_build_array('vector.user.' || chr(36) || '{user_id}.task.' || chr(36) || '{task_id}'),
         'write_namespace', 'vector.user.' || chr(36) || '{user_id}.task.' || chr(36) || '{task_id}',
         'allow_write', true,
         'allow_tool_write', false,
         'allow_tool_delete', false
       );

COMMIT;
