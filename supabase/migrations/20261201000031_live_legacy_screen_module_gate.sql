BEGIN;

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

COMMIT;
