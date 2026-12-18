-- Prueba transaccional sobre la base local desechable.
BEGIN;
INSERT INTO auth.users (id, email, is_anonymous) VALUES
  ('00000000-0000-4000-8000-000000003501', 'frames-admin@example.invalid', false),
  ('00000000-0000-4000-8000-000000003502', NULL, true);
UPDATE public.profiles SET role = 'superadmin' WHERE id = '00000000-0000-4000-8000-000000003501';
INSERT INTO public.events (id, owner_id, slug, title, status, draft_config, published_config) VALUES
  ('00000000-0000-4000-8000-000000003510', '00000000-0000-4000-8000-000000003501', 'foto-local-marcos', 'Marcos de prueba', 'published', '{}', '{}');
INSERT INTO public.photo_frames (id, event_id, name, storage_path) VALUES
  ('00000000-0000-4000-8000-000000003511', '00000000-0000-4000-8000-000000003510', 'Personalizado existente', 'frames/personalizado.png');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003501', true);
INSERT INTO public.photo_frames (id, event_id, name) VALUES
  ('00000000-0000-4000-8000-000000003512', '00000000-0000-4000-8000-000000003510', 'Nuevo marco')
ON CONFLICT (id) DO UPDATE SET name = excluded.name;
INSERT INTO public.photo_frames (id, event_id, name) VALUES
  ('00000000-0000-4000-8000-000000003512', '00000000-0000-4000-8000-000000003510', 'Marco editado')
ON CONFLICT (id) DO UPDATE SET name = excluded.name;
SELECT (public.save_event_draft('00000000-0000-4000-8000-000000003510', '{}',
    '{"photoLive":{"enabled":true,"availability":"after","allowFileFallback":false,"allowDownloads":false}}', true)).id;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.photo_frames WHERE event_id = '00000000-0000-4000-8000-000000003510') <> 2 OR
     (SELECT storage_path FROM public.photo_frames WHERE id = '00000000-0000-4000-8000-000000003511') IS DISTINCT FROM 'frames/personalizado.png' OR
     (SELECT name FROM public.photo_frames WHERE id = '00000000-0000-4000-8000-000000003512') IS DISTINCT FROM 'Marco editado' THEN
    RAISE EXCEPTION 'No se recuperaron los marcos correctos.';
  END IF;
  IF (SELECT draft_config #>> '{photoLive,availability}' FROM public.events WHERE slug = 'foto-local-marcos') IS DISTINCT FROM 'after' OR
     (SELECT published_config #>> '{photoLive,availability}' FROM public.events WHERE slug = 'foto-local-marcos') IS NOT NULL THEN
    RAISE EXCEPTION 'No se respetó la separación entre borrador y publicación.';
  END IF;
END $$;

SELECT (public.publish_event('00000000-0000-4000-8000-000000003510')).id;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003502', true);
DO $$
DECLARE
  published jsonb;
BEGIN
  IF EXISTS (SELECT FROM public.photo_frames WHERE event_id = '00000000-0000-4000-8000-000000003510') THEN
    RAISE EXCEPTION 'Un invitado sin validar pudo leer los marcos.';
  END IF;
  SELECT published_config INTO published FROM public.validate_and_grant_guest_access('foto-local-marcos', NULL);
  IF published #>> '{photoLive,availability}' IS DISTINCT FROM 'after' OR
     published #>> '{photoLive,allowFileFallback}' IS DISTINCT FROM 'false' OR
     published #>> '{photoLive,allowDownloads}' IS DISTINCT FROM 'false' THEN
    RAISE EXCEPTION 'La sesión de invitado no recibió los permisos publicados.';
  END IF;
  IF NOT EXISTS (SELECT FROM public.photo_frames WHERE id = '00000000-0000-4000-8000-000000003512') THEN
    RAISE EXCEPTION 'Un invitado validado no pudo leer el marco activo.';
  END IF;
  UPDATE public.photo_frames SET name = 'Edición no autorizada' WHERE id = '00000000-0000-4000-8000-000000003512';
  IF FOUND THEN RAISE EXCEPTION 'Un invitado pudo actualizar un marco.'; END IF;
  BEGIN
    INSERT INTO public.photo_frames (event_id, name) VALUES ('00000000-0000-4000-8000-000000003510', 'No autorizado');
    RAISE EXCEPTION 'Un invitado pudo insertar un marco.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.photo_frames (owner_user_id, is_reusable, name) VALUES (auth.uid(), true, 'Reutilizable no autorizado');
    RAISE EXCEPTION 'Un invitado pudo crear un marco reutilizable.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
SELECT 'OK: marcos, borrador, publicación y permisos de invitado' AS resultado;
ROLLBACK;
