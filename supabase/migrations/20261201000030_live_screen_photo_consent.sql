BEGIN;

DO $$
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
COMMIT;
