-- ==============================================================================
-- AUREVIA PHOTO LIVE — FASE 2: MARCOS PERSISTENTES, METADATOS DE MARCO,
-- OCULTAMIENTO, PANTALLA GIGANTE Y VERSIÓN SIN MARCO
-- ==============================================================================

-- 1. Tabla de Marcos Fotográficos (exclusivos de evento y reutilizables)
CREATE TABLE IF NOT EXISTS public.photo_frames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_reusable BOOLEAN NOT NULL DEFAULT FALSE,
    name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
    family TEXT NOT NULL DEFAULT 'signature' CHECK (family IN ('signature', 'botanical', 'editorial', 'golden_night')),
    format TEXT NOT NULL DEFAULT 'portrait_3_4' CHECK (format IN ('vertical_9_16', 'portrait_3_4', 'square_1_1', 'landscape_4_3', 'landscape_16_9')),
    width INTEGER NOT NULL DEFAULT 1200 CHECK (width > 0),
    height INTEGER NOT NULL DEFAULT 1600 CHECK (height > 0),
    storage_path TEXT,
    editable_text TEXT NOT NULL DEFAULT '',
    subtitle_date TEXT NOT NULL DEFAULT '',
    monogram TEXT NOT NULL DEFAULT '',
    primary_color TEXT NOT NULL DEFAULT '#193B32',
    accent_color TEXT NOT NULL DEFAULT '#B99A61',
    text_position TEXT NOT NULL DEFAULT 'bottom' CHECK (text_position IN ('top', 'bottom')),
    safe_area JSONB NOT NULL DEFAULT '{"topPct":5,"rightPct":5,"bottomPct":12,"leftPct":5}'::jsonb,
    sort_order INTEGER NOT NULL DEFAULT 1,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_photo_frames_event ON public.photo_frames(event_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_photo_frames_reusable ON public.photo_frames(owner_user_id, is_reusable) WHERE is_reusable = TRUE;

ALTER TABLE public.photo_frames ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS photo_frames_admin_all ON public.photo_frames;
CREATE POLICY photo_frames_admin_all ON public.photo_frames
    FOR ALL
    USING (
        (event_id IS NOT NULL AND public.is_event_admin(event_id))
        OR (is_reusable = TRUE AND owner_user_id = auth.uid())
    )
    WITH CHECK (
        (event_id IS NOT NULL AND public.is_event_admin(event_id))
        OR (is_reusable = TRUE AND owner_user_id = auth.uid())
    );

DROP POLICY IF EXISTS photo_frames_guest_read ON public.photo_frames;
CREATE POLICY photo_frames_guest_read ON public.photo_frames
    FOR SELECT
    USING (
        active = TRUE
        AND event_id IS NOT NULL
        AND EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = photo_frames.event_id
              AND e.status IN ('published', 'live')
        )
    );

-- 2. Extensión no destructiva de public.media para marco, versión, sin marco y pantalla gigante
ALTER TABLE public.media
    ADD COLUMN IF NOT EXISTS frame_id TEXT,
    ADD COLUMN IF NOT EXISTS frame_version INTEGER DEFAULT 1,
    ADD COLUMN IF NOT EXISTS unframed_path TEXT,
    ADD COLUMN IF NOT EXISTS allow_big_screen BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
DECLARE
    v_constraint TEXT;
BEGIN
    SELECT conname INTO v_constraint
    FROM pg_constraint
    WHERE conrelid = 'public.media'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%moderation_status%';
    IF v_constraint IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.media DROP CONSTRAINT %I', v_constraint);
    END IF;
    ALTER TABLE public.media
        ADD CONSTRAINT media_moderation_status_check
        CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'hidden'));
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

DO $$
DECLARE
    v_constraint TEXT;
BEGIN
    SELECT conname INTO v_constraint
    FROM pg_constraint
    WHERE conrelid = 'public.media_moderation_logs'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%action%';
    IF v_constraint IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.media_moderation_logs DROP CONSTRAINT %I', v_constraint);
    END IF;
    ALTER TABLE public.media_moderation_logs
        ADD CONSTRAINT media_moderation_logs_action_check
        CHECK (action IN ('approve', 'reject', 'hide', 'feature', 'unfeature', 'allow_screen', 'disallow_screen', 'delete'));
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

-- 3. Registrar metadatos inmutables del marco utilizado en la fotografía
CREATE OR REPLACE FUNCTION public.record_media_frame_metadata(
    p_media_id UUID,
    p_frame_id TEXT,
    p_frame_version INTEGER DEFAULT 1,
    p_unframed_path TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada.';
    END IF;

    UPDATE public.media
    SET frame_id = p_frame_id,
        frame_version = COALESCE(p_frame_version, 1),
        unframed_path = COALESCE(p_unframed_path, unframed_path)
    WHERE id = p_media_id
      AND uploader_user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Ampliar moderate_media_batch con ocultar y autorizar para pantalla gigante
CREATE OR REPLACE FUNCTION public.moderate_media_batch(
    p_event_id UUID,
    p_media_ids UUID[],
    p_action TEXT,
    p_note TEXT DEFAULT ''
)
RETURNS JSONB AS $$
DECLARE
    v_affected INTEGER := 0;
    v_deleted_paths TEXT[] := ARRAY[]::TEXT[];
    v_item UUID;
BEGIN
    IF NOT public.is_event_admin(p_event_id) THEN
        RAISE EXCEPTION 'Permisos administrativos requeridos.';
    END IF;

    IF p_action NOT IN ('approve', 'reject', 'hide', 'feature', 'unfeature', 'allow_screen', 'disallow_screen', 'delete') THEN
        RAISE EXCEPTION 'Acción de moderación inválida.';
    END IF;

    IF array_length(p_media_ids, 1) IS NULL THEN
        RETURN jsonb_build_object('affected', 0, 'deleted_paths', '[]'::jsonb);
    END IF;

    IF p_action = 'approve' THEN
        UPDATE public.media
        SET moderation_status = 'approved', moderated_at = NOW(), moderated_by = auth.uid()
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'reject' THEN
        UPDATE public.media
        SET moderation_status = 'rejected', is_featured = FALSE, allow_big_screen = FALSE, moderated_at = NOW(), moderated_by = auth.uid()
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'hide' THEN
        UPDATE public.media
        SET moderation_status = 'hidden', is_featured = FALSE, allow_big_screen = FALSE, moderated_at = NOW(), moderated_by = auth.uid()
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'feature' THEN
        UPDATE public.media
        SET is_featured = TRUE, moderation_status = 'approved', moderated_at = NOW(), moderated_by = auth.uid()
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'unfeature' THEN
        UPDATE public.media
        SET is_featured = FALSE
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'allow_screen' THEN
        UPDATE public.media
        SET allow_big_screen = TRUE
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'disallow_screen' THEN
        UPDATE public.media
        SET allow_big_screen = FALSE
        WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    ELSIF p_action = 'delete' THEN
        SELECT COALESCE(array_agg(p), ARRAY[]::TEXT[]) INTO v_deleted_paths
        FROM (
            SELECT original_path AS p FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids)
            UNION ALL
            SELECT thumb_path AS p FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids)
            UNION ALL
            SELECT unframed_path AS p FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids) AND unframed_path IS NOT NULL
        ) t;

        DELETE FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    END IF;

    FOREACH v_item IN ARRAY p_media_ids LOOP
        INSERT INTO public.media_moderation_logs (event_id, media_id, action, note, performed_by)
        VALUES (
            p_event_id,
            CASE WHEN p_action = 'delete' THEN NULL ELSE v_item END,
            p_action,
            COALESCE(p_note, ''),
            auth.uid()
        );
    END LOOP;

    PERFORM public.refresh_event_storage_usage(p_event_id);

    RETURN jsonb_build_object(
        'affected', v_affected,
        'deleted_paths', to_jsonb(v_deleted_paths)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
