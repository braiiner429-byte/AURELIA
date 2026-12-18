-- Aurevia Live 030–032 · inspección estructural, independiente del ledger.
-- Ejecutar en aurevia-dev (ref. qyjiqluwzhkyiwvfwepe). Solo lectura.
BEGIN TRANSACTION READ ONLY;

-- 1) Dependencias y presencia de columnas requeridas.
WITH expected_objects(name,kind) AS (VALUES
 ('public.events','tabla'),('public.media','tabla'),('public.event_media_settings','tabla'),
 ('public.event_tables','tabla'),('public.messages','tabla'),('public.display_devices','tabla'),
 ('public.live_program_state','tabla'),('public.activity_live_state','tabla')
)
SELECT name,kind,to_regclass(name) IS NOT NULL AS existe
FROM expected_objects ORDER BY name;

WITH expected_columns(table_name,column_name,data_type) AS (VALUES
 ('media','moderation_status','text'),('media','consent_accepted','boolean'),
 ('media','allow_big_screen','boolean'),('events','enabled_modules','jsonb'),
 ('live_program_state','automation_config','jsonb')
)
SELECT e.table_name,e.column_name,e.data_type,
       c.data_type AS tipo_instalado,(c.column_name IS NOT NULL) AS existe,
       c.is_nullable,c.column_default
FROM expected_columns e
LEFT JOIN information_schema.columns c
  ON c.table_schema='public' AND c.table_name=e.table_name AND c.column_name=e.column_name
ORDER BY e.table_name,e.column_name;

-- 2) Definiciones actuales: confirma que las versiones contienen sus cambios clave.
WITH expected_functions(signature,requires_text) AS (VALUES
 ('public.list_approved_gallery_media(text,uuid,boolean,integer,integer)','allow_big_screen'),
 ('public.get_big_screen_state(text,text)','moderation_status'),
 ('public.get_big_screen_state(text,text)','big_screen')
)
SELECT e.signature,e.requires_text,p.oid IS NOT NULL AS existe,
       CASE WHEN p.oid IS NULL THEN false ELSE
         position(e.requires_text in pg_get_functiondef(p.oid))>0 END AS cambio_presente,
       COALESCE(p.prosecdef,false) AS security_definer,
       CASE WHEN p.oid IS NULL THEN NULL ELSE has_function_privilege('anon',p.oid,'EXECUTE') END AS anon_execute,
       CASE WHEN p.oid IS NULL THEN NULL ELSE has_function_privilege('authenticated',p.oid,'EXECUTE') END AS authenticated_execute
FROM expected_functions e
LEFT JOIN LATERAL (SELECT to_regprocedure(e.signature)::oid AS oid) r ON true
LEFT JOIN pg_proc p ON p.oid=r.oid
ORDER BY e.signature,e.requires_text;

-- 3) Estado de RLS/políticas y privilegios efectivos por los roles API.
SELECT c.relname AS tabla,c.relrowsecurity AS rls,
       has_table_privilege('anon',c.oid,'SELECT') AS anon_select,
       has_table_privilege('authenticated',c.oid,'SELECT') AS authenticated_select,
       has_table_privilege('authenticated',c.oid,'UPDATE') AS authenticated_update
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN
 ('events','media','event_media_settings','messages','display_devices','live_program_state')
ORDER BY c.relname;

SELECT schemaname,tablename,policyname,roles,cmd,qual,with_check
FROM pg_policies WHERE schemaname='public'
  AND tablename IN ('events','media','event_media_settings','messages','display_devices','live_program_state')
ORDER BY tablename,policyname;

-- automation_config no se debe volver legible para anon por instalar la 032.
SELECT c.relname,a.attname,
       has_column_privilege('anon',c.oid,a.attnum,'SELECT') AS anon_select,
       has_column_privilege('authenticated',c.oid,a.attnum,'SELECT') AS authenticated_select,
       has_column_privilege('authenticated',c.oid,a.attnum,'UPDATE') AS authenticated_update
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
WHERE n.nspname='public' AND c.relname='live_program_state' AND a.attname='automation_config';

-- 4) Estas migraciones no crean triggers; lista los triggers existentes en sus tablas.
SELECT event_object_table AS tabla,trigger_name,event_manipulation,action_timing,
       action_statement
FROM information_schema.triggers
WHERE event_object_schema='public'
  AND event_object_table IN ('events','media','live_program_state')
ORDER BY event_object_table,trigger_name,event_manipulation;

-- Esta inspección no consulta supabase_migrations.schema_migrations.
ROLLBACK;
