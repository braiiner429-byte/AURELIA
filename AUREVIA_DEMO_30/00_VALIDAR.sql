-- Aurevia Demo 30 · validación de solo lectura (transacción reversible)
-- Destino previsto: aurevia-dev · referencia qyjiqluwzhkyiwvfwepe.
-- Abra este SQL Editor desde el proyecto de desarrollo correcto. PostgreSQL no
-- expone de forma universal el project-ref al SQL Editor; verifique el encabezado
-- del Dashboard antes de ejecutar cualquier script de escritura.
BEGIN TRANSACTION READ ONLY;

SELECT current_database() AS database_name,
       auth.role() AS request_role;

SELECT obj AS objeto_requerido,
       to_regclass(obj) IS NOT NULL AS existe
FROM unnest(ARRAY[
  'public.events','public.profiles','public.invitation_groups','public.guests',
  'public.event_tables','public.table_assignments','public.event_media_settings',
  'public.media','public.messages','public.live_timelines','public.live_program_state',
  'public.play_individual_events','public.play_individual_participants',
  'public.play_individual_answers','public.play_individual_moments',
  'public.play_individual_awards'
]) AS x(obj)
ORDER BY obj;

SELECT signature AS funcion_requerida,
       to_regprocedure(signature) IS NOT NULL AS existe,
       CASE WHEN to_regprocedure(signature) IS NULL THEN NULL
            ELSE has_function_privilege('authenticated',to_regprocedure(signature),'EXECUTE') END AS ejecutable_por_autenticado,
       CASE WHEN to_regprocedure(signature) IS NULL THEN NULL
            ELSE has_function_privilege('anon',to_regprocedure(signature),'EXECUTE') END AS ejecutable_por_anon
FROM unnest(ARRAY[
  'public.is_superadmin()','public.play_individual_configure(text,boolean,timestamp with time zone,timestamp with time zone,text,boolean)',
  'public.play_individual_save_settings(text,jsonb,jsonb,text,bigint)',
  'public.play_individual_join(uuid,text)','public.play_individual_progress(uuid)',
  'public.play_individual_save_answer(uuid,integer,integer,integer)',
  'public.play_individual_solve(uuid,text[])','public.play_individual_finalize(uuid,boolean)',
  'public.play_individual_score(uuid,uuid)',
  'public.get_big_screen_state(text,text)',
  'public.list_approved_gallery_media(text,uuid,boolean,integer)'
]) AS x(signature)
ORDER BY signature;

SELECT c.relname AS tabla,
       c.relrowsecurity AS rls_habilitado
FROM pg_class c
JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public'
  AND c.relname IN ('events','invitation_groups','guests','event_tables',
    'event_media_settings','media','messages','play_individual_events',
    'play_individual_participants','play_individual_answers','play_individual_moments',
    'play_individual_awards','live_program_state')
ORDER BY c.relname;

SELECT version AS migracion_aplicada
FROM supabase_migrations.schema_migrations
WHERE version IN (
  '20261126000001','20261126000006','20261126000007','20261126000009',
  '20261126000013','20261201000021','20261201000022','20261201000023',
  '20261201000024','20261201000025','20261201000026','20261201000027',
  '20261201000028','20261201000029','20261201000030','20261201000031',
  '20261201000032'
)
ORDER BY version;

SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema='public'
  AND (table_name='live_program_state' AND column_name='automation_config'
    OR table_name='media' AND column_name='allow_big_screen'
    OR table_name='play_individual_events' AND column_name IN
      ('secret_phrase','content_ready','client_editing','prize','rehearsal_for'))
ORDER BY table_name,column_name;

ROLLBACK;
