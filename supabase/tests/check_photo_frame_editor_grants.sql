-- Consulta de solo lectura para ejecutar antes y después de la instalación.
SELECT
  has_table_privilege('authenticated', 'public.photo_frames', 'SELECT') AS lectura_autenticada,
  has_table_privilege('authenticated', 'public.photo_frames', 'INSERT') AS insercion_autenticada,
  has_table_privilege('authenticated', 'public.photo_frames', 'UPDATE') AS actualizacion_autenticada,
  c.relrowsecurity AS rls_activa,
  EXISTS (
    SELECT FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'photo_frames' AND policyname = 'photo_frames_admin_all'
  ) AS politica_administrativa
FROM pg_class c
WHERE c.oid = 'public.photo_frames'::regclass;
