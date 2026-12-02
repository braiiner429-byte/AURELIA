-- aurevia-dev · ref. qyjiqluwzhkyiwvfwepe
-- Migraciones originales 030, 031 y 032 incluidas en orden. Validación transaccional.
-- El SQL Editor no ofrece project-ref fiable: confirme el Dashboard aurevia-dev antes de ejecutar.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';DO $$
BEGIN
  IF to_regclass('public.media') IS NULL
     OR to_regclass('public.events') IS NULL
     OR to_regclass('public.event_media_settings') IS NULL
     OR to_regclass('public.event_tables') IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'media'
         AND column_name = 'moderation_status'
     )
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'media'
         AND column_name = 'allow_big_screen' AND data_type = 'boolean'
     )
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'media'
         AND column_name = 'consent_accepted' AND data_type = 'boolean'
     ) THEN
    RAISE EXCEPTION 'Dependencias de Aurevia Live no instaladas: media.allow_big_screen y consent_accepted son requeridos.';
  END IF;
END;
$$;

-- Expone los indicadores de autorización junto con el lector existente.
-- No cambia el alcance de Social; Aurevia Live filtra ambos indicadores antes de firmar URLs.
CREATE OR REPLACE FUNCTION public.list_approved_gallery_media(
  p_slug TEXT,
  p_table_id UUID DEFAULT NULL,
  p_featured_only BOOLEAN DEFAULT FALSE,
  p_limit INTEGER DEFAULT 24,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_settings public.event_media_settings%ROWTYPE;
  v_items JSONB := '[]'::jsonb;
  v_total INTEGER := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sesión requerida.';
  END IF;

  SELECT * INTO v_event
  FROM public.events
  WHERE slug = lower(trim(p_slug)) AND status IN ('published', 'live');

  IF NOT FOUND THEN
    RETURN jsonb_build_object('items', '[]'::jsonb, 'total', 0);
  END IF;

  SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_event.id;
  IF v_settings.album_expires_at IS NOT NULL AND NOW() > v_settings.album_expires_at THEN
    RETURN jsonb_build_object('items', '[]'::jsonb, 'total', 0, 'expired', TRUE);
  END IF;

  SELECT COUNT(*) INTO v_total
  FROM public.media m
  WHERE m.event_id = v_event.id
    AND m.moderation_status = 'approved'
    AND (p_table_id IS NULL OR m.table_id = p_table_id)
    AND (NOT p_featured_only OR m.is_featured = TRUE);

  SELECT COALESCE(jsonb_agg(row_data), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT jsonb_build_object(
      'id', m.id,
      'participant_name', m.participant_name,
      'caption', m.caption,
      'is_featured', m.is_featured,
      'is_minor_protected', m.is_minor_protected,
      'moderation_status', m.moderation_status,
      'consent_accepted', m.consent_accepted,
      'allow_big_screen', m.allow_big_screen,
      'original_path', m.original_path,
      'thumb_path', m.thumb_path,
      'width', m.width,
      'height', m.height,
      'table_id', m.table_id,
      'table_number', et.table_number,
      'table_name', et.table_name,
      'created_at', m.created_at
    ) AS row_data
    FROM public.media m
    LEFT JOIN public.event_tables et ON et.id = m.table_id
    WHERE m.event_id = v_event.id
      AND m.moderation_status = 'approved'
      AND (p_table_id IS NULL OR m.table_id = p_table_id)
      AND (NOT p_featured_only OR m.is_featured = TRUE)
    ORDER BY m.is_featured DESC, m.created_at DESC
    LIMIT GREATEST(1, LEAST(p_limit, 60))
    OFFSET GREATEST(0, p_offset)
  ) t;

  RETURN jsonb_build_object('items', v_items, 'total', v_total, 'expired', FALSE);
END;
$$;

-- CREATE OR REPLACE conserva las concesiones anteriores (solo authenticated).

DO $$
BEGIN
  IF to_regclass('public.events') IS NULL
     OR to_regclass('public.media') IS NULL
     OR to_regclass('public.messages') IS NULL
     OR to_regclass('public.display_devices') IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'events' AND column_name = 'enabled_modules'
     )
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'media' AND column_name = 'allow_big_screen'
     ) THEN
    RAISE EXCEPTION 'Dependencias existentes de Aurevia Live incompletas; no se instaló la migración 031.';
  END IF;
END;
$$;

-- Cierra la ruta de pantalla emparejada cuando Live está apagado y aplica
-- los toggles Social existentes en el servidor. CREATE OR REPLACE conserva grants.
CREATE OR REPLACE FUNCTION public.get_big_screen_state(
  p_slug TEXT,
  p_device_secret TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_state public.live_program_state%ROWTYPE;
  v_scene public.live_scenes%ROWTYPE;
  v_photos JSONB := '[]'::jsonb;
  v_messages JSONB := '[]'::jsonb;
  v_play_live JSONB;
  v_secret_hash TEXT;
  v_device public.display_devices%ROWTYPE;
  v_social_enabled BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_event
  FROM public.events
  WHERE slug = trim(p_slug) AND status IN ('published', 'live')
  LIMIT 1;

  IF v_event.id IS NULL THEN
    RETURN jsonb_build_object('error', 'Evento no encontrado o no publicado.');
  END IF;

  IF COALESCE((v_event.enabled_modules->>'big_screen')::BOOLEAN, FALSE) IS NOT TRUE THEN
    RETURN jsonb_build_object('error', 'Aurevia Live no está habilitado para esta celebración.');
  END IF;

  v_social_enabled := COALESCE((v_event.enabled_modules->>'gallery')::BOOLEAN, FALSE);

  IF p_device_secret IS NOT NULL AND length(trim(p_device_secret)) > 0 THEN
    v_secret_hash := encode(extensions.digest(trim(p_device_secret), 'sha256'), 'hex');
    SELECT * INTO v_device FROM public.display_devices
    WHERE event_id = v_event.id AND device_token_hash = v_secret_hash LIMIT 1;
    IF v_device.id IS NOT NULL THEN
      IF v_device.status = 'revoked' THEN
        RETURN jsonb_build_object('error', 'Esta pantalla fue revocada por el Director.', 'revoked', TRUE);
      END IF;
      UPDATE public.display_devices SET last_seen_at = NOW() WHERE id = v_device.id;
    END IF;
  END IF;

  SELECT * INTO v_state FROM public.live_program_state WHERE event_id = v_event.id;
  IF v_state.program_scene_id IS NOT NULL THEN
    SELECT * INTO v_scene FROM public.live_scenes WHERE id = v_state.program_scene_id;
  END IF;

  IF v_social_enabled THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', m.id, 'original_path', m.original_path, 'thumb_path', m.thumb_path,
      'participant_name', m.participant_name, 'caption', m.caption, 'is_featured', m.is_featured
    ) ORDER BY m.is_featured DESC, m.created_at DESC), '[]'::jsonb)
    INTO v_photos
    FROM (
      SELECT * FROM public.media
      WHERE event_id = v_event.id AND moderation_status = 'approved'
        AND consent_accepted IS TRUE AND allow_big_screen IS TRUE
      ORDER BY is_featured DESC, created_at DESC LIMIT 30
    ) m;

    IF COALESCE((v_event.enabled_modules->>'guestbook')::BOOLEAN, FALSE) THEN
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', msg.id, 'author_name', msg.author_name, 'message_text', msg.message_text,
        'signature_data_url', msg.signature_data_url, 'is_featured', msg.is_featured
      ) ORDER BY msg.is_featured DESC, msg.created_at DESC), '[]'::jsonb)
      INTO v_messages
      FROM (
        SELECT * FROM public.messages
        WHERE event_id = v_event.id AND moderation_status = 'approved' AND consent_accepted IS TRUE
        ORDER BY is_featured DESC, created_at DESC LIMIT 20
      ) msg;
    END IF;
  END IF;

  IF COALESCE((v_event.enabled_modules->>'games')::BOOLEAN, FALSE) THEN
    SELECT to_jsonb(als) INTO v_play_live
    FROM public.activity_live_state als WHERE als.event_id = v_event.id;
  END IF;

  RETURN jsonb_build_object(
    'event', jsonb_build_object(
      'id', v_event.id, 'slug', v_event.slug, 'title', v_event.title,
      'subtitle', v_event.subtitle, 'template_id', v_event.template_id,
      'published_config', v_event.published_config
    ),
    'program_state', CASE WHEN v_state.event_id IS NOT NULL THEN to_jsonb(v_state) ELSE NULL END,
    'scene', CASE WHEN v_scene.id IS NOT NULL THEN to_jsonb(v_scene) ELSE NULL END,
    'approved_photos', v_photos, 'approved_messages', v_messages,
    'play_live_state', v_play_live,
    'device', CASE WHEN v_device.id IS NOT NULL THEN jsonb_build_object('id', v_device.id, 'device_name', v_device.device_name) ELSE NULL END,
    'server_now', NOW()
  );
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.live_program_state') IS NULL
     OR to_regclass('public.events') IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'events' AND column_name = 'enabled_modules'
     ) THEN
    RAISE EXCEPTION 'Dependencias de Aurevia Live incompletas; no se instaló la configuración automática.';
  END IF;
END;
$$;

ALTER TABLE public.live_program_state
  ADD COLUMN IF NOT EXISTS automation_config JSONB NOT NULL DEFAULT
  '{"startsAt":null,"endsAt":null,"pace":"equilibrado","content":{"photos":true,"dedications":true,"qr":true,"playResults":true}}'::jsonb;

COMMENT ON COLUMN public.live_program_state.automation_config IS
  'Preferencias de presentación automática de Aurevia Live; solo el propietario del evento puede modificarlas por RLS existente.';
-- Reafirma el contrato de grants ya establecido por la migración 009 (mínimo privilegio).
REVOKE ALL ON FUNCTION public.list_approved_gallery_media(TEXT,UUID,BOOLEAN,INTEGER,INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_approved_gallery_media(TEXT,UUID,BOOLEAN,INTEGER,INTEGER) TO authenticated;

DO $assert$
DECLARE gallery_def text; screen_def text; config_type text; config_nullable text; config_default text;
BEGIN
  SELECT pg_get_functiondef(to_regprocedure('public.list_approved_gallery_media(text,uuid,boolean,integer,integer)')) INTO gallery_def;
  SELECT pg_get_functiondef(to_regprocedure('public.get_big_screen_state(text,text)')) INTO screen_def;
  SELECT data_type,is_nullable,column_default INTO config_type,config_nullable,config_default FROM information_schema.columns
    WHERE table_schema='public' AND table_name='live_program_state' AND column_name='automation_config';
  IF gallery_def IS NULL OR position('consent_accepted' in gallery_def)=0
     OR position('allow_big_screen' in gallery_def)=0
     OR position('moderation_status' in gallery_def)=0 THEN
    RAISE EXCEPTION 'Validación 030 fallida: el lector no expone las validaciones requeridas.';
  END IF;
  IF NOT has_function_privilege('authenticated',to_regprocedure('public.list_approved_gallery_media(text,uuid,boolean,integer,integer)'),'EXECUTE')
     OR has_function_privilege('anon',to_regprocedure('public.list_approved_gallery_media(text,uuid,boolean,integer,integer)'),'EXECUTE') THEN
    RAISE EXCEPTION 'Permisos inseguros en list_approved_gallery_media.';
  END IF;
  IF screen_def IS NULL OR position('big_screen' in screen_def)=0
     OR position('allow_big_screen' in screen_def)=0
     OR position('consent_accepted' in screen_def)=0 THEN
    RAISE EXCEPTION 'Validación 031 fallida: la proyección no respeta módulos y autorizaciones.';
  END IF;
  IF config_type IS DISTINCT FROM 'jsonb' OR config_nullable IS DISTINCT FROM 'NO'
     OR config_default IS NULL OR position('"pace"' in config_default)=0 THEN
    RAISE EXCEPTION 'Validación 032 fallida: automation_config no es JSONB NOT NULL.';
  END IF;
END;
$assert$;

SELECT 'VALIDACIÓN 030–032 APROBADA; los cambios se revierten al final.' AS resultado;
ROLLBACK;
