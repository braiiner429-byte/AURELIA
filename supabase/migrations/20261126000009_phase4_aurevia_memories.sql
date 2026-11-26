-- ==============================================================================
-- AUREVIA — FASE 4: AUREVIA MEMORIES (Galería Colaborativa, Dedicatorias,
-- Álbum Privado, Generador QR y Almacenamiento Privado con Cuotas)
-- ==============================================================================

-- 1. Configuración comercial y privacidad de Memories por evento
CREATE TABLE IF NOT EXISTS public.event_media_settings (
    event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    gallery_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    guestbook_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    memories_open_at TIMESTAMPTZ,
    memories_close_at TIMESTAMPTZ,
    album_expires_at TIMESTAMPTZ,
    max_photos_per_participant INTEGER NOT NULL DEFAULT 15 CHECK (max_photos_per_participant BETWEEN 1 AND 200),
    storage_quota_bytes BIGINT NOT NULL DEFAULT 262144000 CHECK (storage_quota_bytes BETWEEN 1048576 AND 10737418240), -- 250 MB default
    max_resolution_px INTEGER NOT NULL DEFAULT 1920 CHECK (max_resolution_px BETWEEN 800 AND 4096),
    moderation_required BOOLEAN NOT NULL DEFAULT TRUE,
    allow_guest_downloads BOOLEAN NOT NULL DEFAULT TRUE,
    allow_table_filter BOOLEAN NOT NULL DEFAULT TRUE,
    qr_mode TEXT NOT NULL DEFAULT 'general' CHECK (qr_mode IN ('general', 'by_table')),
    welcome_headline TEXT NOT NULL DEFAULT 'Comparte los mejores momentos',
    welcome_subtext TEXT NOT NULL DEFAULT 'Escanea, captura y comparte tus recuerdos de esta celebración.',
    privacy_notice TEXT NOT NULL DEFAULT 'Tus fotografías y dedicatorias serán revisadas por los anfitriones antes de publicarse en el álbum del evento.',
    retention_days INTEGER NOT NULL DEFAULT 180 CHECK (retention_days BETWEEN 7 AND 3650),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Uso de almacenamiento por evento (control transaccional de cuotas)
CREATE TABLE IF NOT EXISTS public.event_storage_usage (
    event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    used_bytes BIGINT NOT NULL DEFAULT 0 CHECK (used_bytes >= 0),
    media_count INTEGER NOT NULL DEFAULT 0 CHECK (media_count >= 0),
    approved_count INTEGER NOT NULL DEFAULT 0 CHECK (approved_count >= 0),
    pending_count INTEGER NOT NULL DEFAULT 0 CHECK (pending_count >= 0),
    rejected_count INTEGER NOT NULL DEFAULT 0 CHECK (rejected_count >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Sesiones de carga (control de concurrencia, huérfanos y limpieza)
CREATE TABLE IF NOT EXISTS public.media_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    media_id UUID NOT NULL UNIQUE,
    uploader_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invitation_group_id UUID REFERENCES public.invitation_groups(id) ON DELETE SET NULL,
    table_id UUID REFERENCES public.event_tables(id) ON DELETE SET NULL,
    participant_name TEXT NOT NULL DEFAULT '',
    expected_bytes BIGINT NOT NULL CHECK (expected_bytes > 0 AND expected_bytes <= 10485760),
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    file_sha256 TEXT NOT NULL,
    original_path TEXT NOT NULL,
    thumb_path TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'completed', 'aborted', 'expired')),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_media_uploads_event_status ON public.media_uploads(event_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_media_uploads_user_event ON public.media_uploads(uploader_user_id, event_id);

-- 4. Fotografías colaborativas
CREATE TABLE IF NOT EXISTS public.media (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    upload_id UUID UNIQUE REFERENCES public.media_uploads(id) ON DELETE SET NULL,
    uploader_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invitation_group_id UUID REFERENCES public.invitation_groups(id) ON DELETE SET NULL,
    table_id UUID REFERENCES public.event_tables(id) ON DELETE SET NULL,
    participant_name TEXT NOT NULL DEFAULT 'Invitado',
    caption TEXT NOT NULL DEFAULT '' CHECK (char_length(caption) <= 240),
    is_minor_protected BOOLEAN NOT NULL DEFAULT FALSE,
    consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    consent_at TIMESTAMPTZ,
    moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    original_path TEXT NOT NULL,
    thumb_path TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    width INTEGER NOT NULL DEFAULT 0 CHECK (width >= 0),
    height INTEGER NOT NULL DEFAULT 0 CHECK (height >= 0),
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
    thumb_size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (thumb_size_bytes >= 0),
    file_sha256 TEXT NOT NULL,
    moderated_at TIMESTAMPTZ,
    moderated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_event_status_created ON public.media(event_id, moderation_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_event_table ON public.media(event_id, table_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_media_dedup_sha256
    ON public.media(event_id, file_sha256)
    WHERE moderation_status <> 'rejected';

-- 5. Variantes de archivo (original + miniatura)
CREATE TABLE IF NOT EXISTS public.media_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    media_id UUID NOT NULL REFERENCES public.media(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    variant_type TEXT NOT NULL CHECK (variant_type IN ('original', 'thumbnail')),
    storage_path TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    width INTEGER NOT NULL DEFAULT 0,
    height INTEGER NOT NULL DEFAULT 0,
    size_bytes BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_variants_media ON public.media_variants(media_id);

-- 6. Bitácora de moderación
CREATE TABLE IF NOT EXISTS public.media_moderation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    media_id UUID REFERENCES public.media(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (action IN ('approve', 'reject', 'feature', 'unfeature', 'delete')),
    note TEXT NOT NULL DEFAULT '',
    performed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_mod_logs_event ON public.media_moderation_logs(event_id, created_at DESC);

-- 7. Libro digital de dedicatorias
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invitation_group_id UUID REFERENCES public.invitation_groups(id) ON DELETE SET NULL,
    table_id UUID REFERENCES public.event_tables(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 2 AND 80),
    message_text TEXT NOT NULL CHECK (char_length(trim(message_text)) BETWEEN 2 AND 600),
    signature_data_url TEXT NOT NULL DEFAULT '' CHECK (char_length(signature_data_url) <= 262144),
    consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    moderated_at TIMESTAMPTZ,
    moderated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_event_status_created ON public.messages(event_id, moderation_status, created_at DESC);

-- 8. Favoritos del álbum privado
CREATE TABLE IF NOT EXISTS public.album_favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    media_id UUID NOT NULL REFERENCES public.media(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, media_id, user_id)
);

-- 9. Triggers de inicialización automática para eventos nuevos y existentes
CREATE OR REPLACE FUNCTION public.ensure_event_memories_rows(p_event_id UUID)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.event_media_settings (event_id) VALUES (p_event_id) ON CONFLICT (event_id) DO NOTHING;
    INSERT INTO public.event_storage_usage (event_id) VALUES (p_event_id) ON CONFLICT (event_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.trg_init_event_memories()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM public.ensure_event_memories_rows(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_events_init_memories ON public.events;
CREATE TRIGGER trg_events_init_memories
AFTER INSERT ON public.events
FOR EACH ROW EXECUTE FUNCTION public.trg_init_event_memories();

INSERT INTO public.event_media_settings (event_id)
SELECT id FROM public.events ON CONFLICT (event_id) DO NOTHING;

INSERT INTO public.event_storage_usage (event_id)
SELECT id FROM public.events ON CONFLICT (event_id) DO NOTHING;

-- Helper de recálculo exacto de almacenamiento y contadores por evento
CREATE OR REPLACE FUNCTION public.recalculate_event_storage_usage(p_event_id UUID)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.event_storage_usage (
        event_id, used_bytes, media_count, approved_count, pending_count, rejected_count, updated_at
    )
    SELECT
        p_event_id,
        COALESCE(SUM(m.file_size_bytes + m.thumb_size_bytes), 0),
        COUNT(*),
        COUNT(*) FILTER (WHERE m.moderation_status = 'approved'),
        COUNT(*) FILTER (WHERE m.moderation_status = 'pending'),
        COUNT(*) FILTER (WHERE m.moderation_status = 'rejected'),
        NOW()
    FROM public.media m
    WHERE m.event_id = p_event_id
    ON CONFLICT (event_id) DO UPDATE SET
        used_bytes = EXCLUDED.used_bytes,
        media_count = EXCLUDED.media_count,
        approved_count = EXCLUDED.approved_count,
        pending_count = EXCLUDED.pending_count,
        rejected_count = EXCLUDED.rejected_count,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 10. RLS y Privilegios mínimos en todas las tablas Fase 4
ALTER TABLE public.event_media_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_storage_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_moderation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_favorites ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_media_settings FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.event_storage_usage FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.media_uploads FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.media FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.media_variants FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.media_moderation_logs FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.messages FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.album_favorites FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE ON TABLE public.event_media_settings TO authenticated;
GRANT SELECT ON TABLE public.event_storage_usage TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.media_uploads TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.media TO authenticated;
GRANT SELECT ON TABLE public.media_variants TO authenticated;
GRANT SELECT ON TABLE public.media_moderation_logs TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.messages TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.album_favorites TO authenticated;

-- Políticas de propietario y acceso controlado para aprobados
CREATE POLICY "media_settings_owner_all" ON public.event_media_settings FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "storage_usage_owner_select" ON public.event_storage_usage FOR SELECT
USING (public.is_event_owner(event_id));

CREATE POLICY "media_uploads_owner_or_own" ON public.media_uploads FOR SELECT
USING (public.is_event_owner(event_id) OR uploader_user_id = auth.uid());

CREATE POLICY "media_select_owner_or_approved_or_own" ON public.media FOR SELECT
USING (
    public.is_event_owner(event_id)
    OR uploader_user_id = auth.uid()
    OR (moderation_status = 'approved' AND public.has_event_guest_access(event_id))
);

CREATE POLICY "media_owner_update_delete" ON public.media FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "media_variants_select_owner_or_approved" ON public.media_variants FOR SELECT
USING (
    public.is_event_owner(event_id)
    OR EXISTS (
        SELECT 1 FROM public.media m
        WHERE m.id = media_variants.media_id
          AND (m.uploader_user_id = auth.uid() OR (m.moderation_status = 'approved' AND public.has_event_guest_access(m.event_id)))
    )
);

CREATE POLICY "media_mod_logs_owner_select" ON public.media_moderation_logs FOR SELECT
USING (public.is_event_owner(event_id));

CREATE POLICY "messages_select_owner_or_approved_or_own" ON public.messages FOR SELECT
USING (
    public.is_event_owner(event_id)
    OR author_user_id = auth.uid()
    OR (moderation_status = 'approved' AND public.has_event_guest_access(event_id))
);

CREATE POLICY "messages_owner_all" ON public.messages FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "album_favorites_owner_all" ON public.album_favorites FOR ALL
USING (public.is_event_owner(event_id) AND user_id = auth.uid())
WITH CHECK (public.is_event_owner(event_id) AND user_id = auth.uid());

-- 11. Bucket privado dedicado 'aurevia-memories' (sin videos, solo JPEG/PNG/WebP, 10MB max)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'aurevia-memories',
    'aurevia-memories',
    FALSE,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE SET
    public = FALSE,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[];

CREATE OR REPLACE FUNCTION public.storage_media_id_from_path(p_name TEXT)
RETURNS UUID AS $$
DECLARE
    v_part TEXT;
BEGIN
    v_part := split_part(p_name, '/', 2);
    IF v_part ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
        RETURN v_part::uuid;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

DROP POLICY IF EXISTS "memories_storage_select_approved_or_owner" ON storage.objects;
CREATE POLICY "memories_storage_select_approved_or_owner"
ON storage.objects FOR SELECT
USING (
    bucket_id = 'aurevia-memories'
    AND (
        public.is_event_owner(public.storage_event_id_from_path(name))
        OR EXISTS (
            SELECT 1 FROM public.media m
            WHERE m.id = public.storage_media_id_from_path(name)
              AND m.event_id = public.storage_event_id_from_path(name)
              AND (
                  m.uploader_user_id = auth.uid()
                  OR (m.moderation_status = 'approved' AND public.has_event_guest_access(m.event_id))
              )
        )
    )
);

DROP POLICY IF EXISTS "memories_storage_insert_initiated" ON storage.objects;
CREATE POLICY "memories_storage_insert_initiated"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'aurevia-memories'
    AND (
        public.is_event_owner(public.storage_event_id_from_path(name))
        OR EXISTS (
            SELECT 1 FROM public.media_uploads mu
            WHERE mu.media_id = public.storage_media_id_from_path(name)
              AND mu.event_id = public.storage_event_id_from_path(name)
              AND mu.uploader_user_id = auth.uid()
              AND mu.status = 'initiated'
              AND mu.expires_at > NOW()
              AND (name = mu.original_path OR name = mu.thumb_path)
        )
    )
);

DROP POLICY IF EXISTS "memories_storage_delete_owner_only" ON storage.objects;
CREATE POLICY "memories_storage_delete_owner_only"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'aurevia-memories'
    AND public.is_event_owner(public.storage_event_id_from_path(name))
);

-- 12. RPCs transaccionales de AUREVIA MEMORIES

-- 12.1 Contexto del portal móvil Memories (/e/:slug/memories, /gallery, /messages)
CREATE OR REPLACE FUNCTION public.get_memories_portal_context(
    p_slug TEXT,
    p_token TEXT DEFAULT NULL,
    p_table_number INTEGER DEFAULT NULL
)
RETURNS JSONB AS $$
#variable_conflict use_column
DECLARE
    v_event public.events%ROWTYPE;
    v_settings public.event_media_settings%ROWTYPE;
    v_tok public.invitation_tokens%ROWTYPE;
    v_group public.invitation_groups%ROWTYPE;
    v_table public.event_tables%ROWTYPE;
    v_hash TEXT;
    v_participant_photos INTEGER := 0;
    v_approved_photos INTEGER := 0;
    v_approved_messages INTEGER := 0;
    v_is_open BOOLEAN := TRUE;
    v_is_album_expired BOOLEAN := FALSE;
    v_tables JSONB := '[]'::jsonb;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Se requiere sesión anónima o autenticada para acceder a Memories.';
    END IF;

    SELECT * INTO v_event
    FROM public.events
    WHERE slug = lower(trim(p_slug))
      AND status IN ('published', 'live');

    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'Este evento no se encuentra publicado actualmente.');
    END IF;

    PERFORM public.ensure_event_memories_rows(v_event.id);
    SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_event.id;

    INSERT INTO public.event_guest_access (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    -- Identificación opcional vía token de invitación (Fase 3)
    IF p_token IS NOT NULL AND length(trim(p_token)) >= 16 THEN
        v_hash := encode(extensions.digest(trim(p_token), 'sha256'), 'hex');
        SELECT * INTO v_tok
        FROM public.invitation_tokens
        WHERE token_hash = v_hash AND event_id = v_event.id AND is_active = TRUE;

        IF FOUND THEN
            SELECT * INTO v_group FROM public.invitation_groups WHERE id = v_tok.group_id;
            SELECT et.* INTO v_table
            FROM public.guests g
            JOIN public.table_assignments ta ON ta.guest_id = g.id
            JOIN public.event_tables et ON et.id = ta.table_id
            WHERE g.group_id = v_group.id AND g.event_id = v_event.id
            LIMIT 1;
        END IF;
    END IF;

    -- Identificación opcional vía número de mesa del QR (?mesa=N)
    IF v_table.id IS NULL AND p_table_number IS NOT NULL THEN
        SELECT * INTO v_table
        FROM public.event_tables
        WHERE event_id = v_event.id AND table_number = p_table_number;
    END IF;

    IF v_settings.memories_open_at IS NOT NULL AND NOW() < v_settings.memories_open_at THEN
        v_is_open := FALSE;
    END IF;
    IF v_settings.memories_close_at IS NOT NULL AND NOW() > v_settings.memories_close_at THEN
        v_is_open := FALSE;
    END IF;
    IF v_settings.album_expires_at IS NOT NULL AND NOW() > v_settings.album_expires_at THEN
        v_is_album_expired := TRUE;
    END IF;

    SELECT COUNT(*) INTO v_participant_photos
    FROM public.media
    WHERE event_id = v_event.id
      AND uploader_user_id = auth.uid()
      AND moderation_status <> 'rejected';

    SELECT COUNT(*) INTO v_approved_photos
    FROM public.media
    WHERE event_id = v_event.id AND moderation_status = 'approved';

    SELECT COUNT(*) INTO v_approved_messages
    FROM public.messages
    WHERE event_id = v_event.id AND moderation_status = 'approved';

    IF v_settings.allow_table_filter THEN
        SELECT COALESCE(jsonb_agg(jsonb_build_object(
            'id', id,
            'table_number', table_number,
            'table_name', table_name
        ) ORDER BY table_number ASC), '[]'::jsonb)
        INTO v_tables
        FROM public.event_tables
        WHERE event_id = v_event.id;
    END IF;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'event', jsonb_build_object(
            'id', v_event.id,
            'slug', v_event.slug,
            'title', v_event.title,
            'subtitle', v_event.subtitle,
            'event_date', v_event.event_date,
            'published_config', v_event.published_config
        ),
        'settings', to_jsonb(v_settings),
        'is_open', v_is_open,
        'is_album_expired', v_is_album_expired,
        'participant_photos_count', v_participant_photos,
        'approved_photos_count', v_approved_photos,
        'approved_messages_count', v_approved_messages,
        'group', CASE WHEN v_group.id IS NULL THEN NULL ELSE jsonb_build_object(
            'id', v_group.id,
            'group_name', v_group.group_name
        ) END,
        'table', CASE WHEN v_table.id IS NULL THEN NULL ELSE jsonb_build_object(
            'id', v_table.id,
            'table_number', v_table.table_number,
            'table_name', v_table.table_name
        ) END,
        'tables', v_tables
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- 12.2 Iniciar carga autorizada de fotografía (valida cuota evento, límite participante y duplicados)
CREATE OR REPLACE FUNCTION public.initiate_media_upload(
    p_slug TEXT,
    p_mime_type TEXT,
    p_expected_bytes BIGINT,
    p_file_sha256 TEXT,
    p_participant_name TEXT DEFAULT 'Invitado',
    p_consent_accepted BOOLEAN DEFAULT FALSE,
    p_table_id UUID DEFAULT NULL,
    p_invitation_group_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
#variable_conflict use_column
DECLARE
    v_event public.events%ROWTYPE;
    v_settings public.event_media_settings%ROWTYPE;
    v_usage public.event_storage_usage%ROWTYPE;
    v_media_id UUID := gen_random_uuid();
    v_upload_id UUID;
    v_ext TEXT;
    v_orig_path TEXT;
    v_thumb_path TEXT;
    v_participant_count INTEGER;
    v_inflight_bytes BIGINT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada.';
    END IF;

    IF NOT p_consent_accepted THEN
        RAISE EXCEPTION 'Debes aceptar el aviso de privacidad y consentimiento antes de subir fotografías.';
    END IF;

    IF p_mime_type NOT IN ('image/jpeg', 'image/png', 'image/webp') THEN
        RAISE EXCEPTION 'Formato no permitido (%). Solo se admiten JPEG, PNG o WebP.', p_mime_type;
    END IF;

    IF p_expected_bytes IS NULL OR p_expected_bytes <= 0 OR p_expected_bytes > 10485760 THEN
        RAISE EXCEPTION 'El archivo supera el límite máximo de 10 MB por fotografía.';
    END IF;

    IF p_file_sha256 IS NULL OR length(trim(p_file_sha256)) < 16 THEN
        RAISE EXCEPTION 'Huella digital del archivo inválida.';
    END IF;

    SELECT * INTO v_event
    FROM public.events
    WHERE slug = lower(trim(p_slug)) AND status IN ('published', 'live');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El evento no está disponible para recibir fotografías.';
    END IF;

    PERFORM public.ensure_event_memories_rows(v_event.id);
    SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_event.id;

    IF NOT v_settings.gallery_enabled THEN
        RAISE EXCEPTION 'La galería colaborativa está deshabilitada para este evento.';
    END IF;

    IF v_settings.memories_open_at IS NOT NULL AND NOW() < v_settings.memories_open_at THEN
        RAISE EXCEPTION 'La recepción de recuerdos aún no ha abierto.';
    END IF;

    IF v_settings.memories_close_at IS NOT NULL AND NOW() > v_settings.memories_close_at THEN
        RAISE EXCEPTION 'El período para subir fotografías ha cerrado.';
    END IF;

    IF v_settings.album_expires_at IS NOT NULL AND NOW() > v_settings.album_expires_at THEN
        RAISE EXCEPTION 'El álbum del evento ha expirado.';
    END IF;

    -- Lock transaccional sobre cuota de almacenamiento del evento
    SELECT * INTO v_usage
    FROM public.event_storage_usage
    WHERE event_id = v_event.id
    FOR UPDATE;

    -- Limpiar uploads vencidos de más de 30 minutos
    UPDATE public.media_uploads
    SET status = 'expired'
    WHERE event_id = v_event.id AND status = 'initiated' AND expires_at <= NOW();

    -- Anti-duplicados por SHA-256 dentro del evento
    IF EXISTS (
        SELECT 1 FROM public.media
        WHERE event_id = v_event.id
          AND file_sha256 = lower(trim(p_file_sha256))
          AND moderation_status <> 'rejected'
    ) THEN
        RAISE EXCEPTION 'Esta fotografía ya fue compartida anteriormente en este evento.';
    END IF;

    -- Límite de fotografías por participante (incluye cargas activas en vuelo)
    SELECT COUNT(*) INTO v_participant_count
    FROM (
        SELECT id FROM public.media
        WHERE event_id = v_event.id AND uploader_user_id = auth.uid() AND moderation_status <> 'rejected'
        UNION ALL
        SELECT id FROM public.media_uploads
        WHERE event_id = v_event.id AND uploader_user_id = auth.uid() AND status = 'initiated' AND expires_at > NOW()
    ) sub;

    IF v_participant_count >= v_settings.max_photos_per_participant THEN
        RAISE EXCEPTION 'Alcanzaste el límite de % fotografías permitidas por participante.', v_settings.max_photos_per_participant;
    END IF;

    SELECT COALESCE(SUM(expected_bytes), 0) INTO v_inflight_bytes
    FROM public.media_uploads
    WHERE event_id = v_event.id AND status = 'initiated' AND expires_at > NOW();

    IF (v_usage.used_bytes + v_inflight_bytes + p_expected_bytes) > v_settings.storage_quota_bytes THEN
        RAISE EXCEPTION 'Se alcanzó la cuota máxima de almacenamiento configurada para este evento.';
    END IF;

    -- Validar pertenencia opcional de table_id e invitation_group_id al mismo evento
    IF p_table_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.event_tables WHERE id = p_table_id AND event_id = v_event.id
    ) THEN
        RAISE EXCEPTION 'La mesa indicada no pertenece a este evento.';
    END IF;

    IF p_invitation_group_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.invitation_groups WHERE id = p_invitation_group_id AND event_id = v_event.id
    ) THEN
        RAISE EXCEPTION 'El grupo de invitación no pertenece a este evento.';
    END IF;

    v_ext := CASE p_mime_type
        WHEN 'image/png' THEN 'png'
        WHEN 'image/webp' THEN 'webp'
        ELSE 'jpg'
    END;

    v_orig_path := format('%s/%s/original.%s', v_event.id, v_media_id, v_ext);
    v_thumb_path := format('%s/%s/thumb.webp', v_event.id, v_media_id);

    INSERT INTO public.event_guest_access (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    INSERT INTO public.media_uploads (
        event_id, media_id, uploader_user_id, invitation_group_id, table_id,
        participant_name, expected_bytes, mime_type, file_sha256, original_path, thumb_path
    ) VALUES (
        v_event.id, v_media_id, auth.uid(), p_invitation_group_id, p_table_id,
        COALESCE(NULLIF(trim(p_participant_name), ''), 'Invitado'),
        p_expected_bytes, p_mime_type, lower(trim(p_file_sha256)), v_orig_path, v_thumb_path
    )
    RETURNING id INTO v_upload_id;

    RETURN jsonb_build_object(
        'upload_id', v_upload_id,
        'media_id', v_media_id,
        'event_id', v_event.id,
        'original_path', v_orig_path,
        'thumb_path', v_thumb_path
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 12.3 Confirmar carga completada validando objetos reales en Storage
CREATE OR REPLACE FUNCTION public.complete_media_upload(
    p_upload_id UUID,
    p_width INTEGER DEFAULT 0,
    p_height INTEGER DEFAULT 0,
    p_thumb_width INTEGER DEFAULT 0,
    p_thumb_height INTEGER DEFAULT 0,
    p_caption TEXT DEFAULT '',
    p_is_minor_protected BOOLEAN DEFAULT FALSE
)
RETURNS JSONB AS $$
#variable_conflict use_column
DECLARE
    v_up public.media_uploads%ROWTYPE;
    v_settings public.event_media_settings%ROWTYPE;
    v_orig_obj RECORD;
    v_thumb_obj RECORD;
    v_orig_size BIGINT;
    v_thumb_size BIGINT := 0;
    v_orig_mime TEXT;
    v_status TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada.';
    END IF;

    SELECT * INTO v_up
    FROM public.media_uploads
    WHERE id = p_upload_id AND uploader_user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Sesión de carga no encontrada o no autorizada.';
    END IF;

    IF v_up.status = 'completed' THEN
        RETURN jsonb_build_object('media_id', v_up.media_id, 'status', 'completed');
    END IF;

    IF v_up.status <> 'initiated' THEN
        RAISE EXCEPTION 'Esta carga ya fue cancelada o expiró.';
    END IF;

    -- Verificar existencia real y tamaño real en storage.objects (no confiar solo en el navegador)
    SELECT id, metadata INTO v_orig_obj
    FROM storage.objects
    WHERE bucket_id = 'aurevia-memories' AND name = v_up.original_path;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El archivo original no se encuentra en Storage privado.';
    END IF;

    v_orig_size := COALESCE((v_orig_obj.metadata->>'size')::bigint, v_up.expected_bytes);
    v_orig_mime := COALESCE(v_orig_obj.metadata->>'mimetype', v_up.mime_type);

    IF v_orig_mime NOT IN ('image/jpeg', 'image/png', 'image/webp') THEN
        RAISE EXCEPTION 'Tipo MIME real inválido en Storage (%).', v_orig_mime;
    END IF;
    IF v_orig_size <= 0 OR v_orig_size > 10485760 THEN
        RAISE EXCEPTION 'Tamaño real en Storage fuera de rango permitido.';
    END IF;

    SELECT id, metadata INTO v_thumb_obj
    FROM storage.objects
    WHERE bucket_id = 'aurevia-memories' AND name = v_up.thumb_path;

    IF FOUND THEN
        v_thumb_size := COALESCE((v_thumb_obj.metadata->>'size')::bigint, 0);
    END IF;

    SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_up.event_id;
    v_status := CASE WHEN v_settings.moderation_required THEN 'pending' ELSE 'approved' END;

    INSERT INTO public.media (
        id, event_id, upload_id, uploader_user_id, invitation_group_id, table_id,
        participant_name, caption, is_minor_protected, consent_accepted, consent_at,
        moderation_status, original_path, thumb_path, mime_type,
        width, height, file_size_bytes, thumb_size_bytes, file_sha256
    ) VALUES (
        v_up.media_id, v_up.event_id, v_up.id, v_up.uploader_user_id, v_up.invitation_group_id, v_up.table_id,
        v_up.participant_name, left(trim(COALESCE(p_caption, '')), 240), p_is_minor_protected, TRUE, NOW(),
        v_status, v_up.original_path, CASE WHEN v_thumb_size > 0 THEN v_up.thumb_path ELSE v_up.original_path END,
        v_orig_mime, GREATEST(0, p_width), GREATEST(0, p_height), v_orig_size, v_thumb_size, v_up.file_sha256
    );

    INSERT INTO public.media_variants (media_id, event_id, variant_type, storage_path, mime_type, width, height, size_bytes)
    VALUES (v_up.media_id, v_up.event_id, 'original', v_up.original_path, v_orig_mime, GREATEST(0, p_width), GREATEST(0, p_height), v_orig_size);

    IF v_thumb_size > 0 THEN
        INSERT INTO public.media_variants (media_id, event_id, variant_type, storage_path, mime_type, width, height, size_bytes)
        VALUES (v_up.media_id, v_up.event_id, 'thumbnail', v_up.thumb_path, 'image/webp', GREATEST(0, p_thumb_width), GREATEST(0, p_thumb_height), v_thumb_size);
    END IF;

    UPDATE public.media_uploads
    SET status = 'completed', completed_at = NOW()
    WHERE id = v_up.id;

    PERFORM public.recalculate_event_storage_usage(v_up.event_id);

    RETURN jsonb_build_object(
        'media_id', v_up.media_id,
        'moderation_status', v_status,
        'file_size_bytes', v_orig_size
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, storage;

-- 12.4 Abortar carga fallida / cancelada por el usuario
CREATE OR REPLACE FUNCTION public.abort_media_upload(p_upload_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE public.media_uploads
    SET status = 'aborted'
    WHERE id = p_upload_id
      AND uploader_user_id = auth.uid()
      AND status = 'initiated';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 12.5 Limpieza de cargas incompletas y detección de archivos huérfanos (Owner)
CREATE OR REPLACE FUNCTION public.cleanup_incomplete_media_uploads(p_event_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_expired_count INTEGER := 0;
    v_orphans JSONB := '[]'::jsonb;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para limpiar cargas de este evento.';
    END IF;

    UPDATE public.media_uploads
    SET status = 'expired'
    WHERE event_id = p_event_id AND status = 'initiated' AND expires_at <= NOW();
    GET DIAGNOSTICS v_expired_count = ROW_COUNT;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'path', o.name,
        'size_bytes', COALESCE((o.metadata->>'size')::bigint, 0),
        'created_at', o.created_at
    )), '[]'::jsonb)
    INTO v_orphans
    FROM storage.objects o
    WHERE o.bucket_id = 'aurevia-memories'
      AND public.storage_event_id_from_path(o.name) = p_event_id
      AND NOT EXISTS (
          SELECT 1 FROM public.media m
          WHERE m.event_id = p_event_id AND (m.original_path = o.name OR m.thumb_path = o.name)
      )
      AND NOT EXISTS (
          SELECT 1 FROM public.media_uploads mu
          WHERE mu.event_id = p_event_id AND mu.status = 'initiated' AND mu.expires_at > NOW()
            AND (mu.original_path = o.name OR mu.thumb_path = o.name)
      );

    PERFORM public.recalculate_event_storage_usage(p_event_id);

    RETURN jsonb_build_object(
        'expired_uploads_marked', v_expired_count,
        'orphan_objects', v_orphans
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, storage;

-- 12.6 Moderación individual y por lotes (Owner)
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
    v_id UUID;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para moderar fotografías de este evento.';
    END IF;

    IF p_action NOT IN ('approve', 'reject', 'feature', 'unfeature', 'delete') THEN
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
        SET moderation_status = 'rejected', is_featured = FALSE, moderated_at = NOW(), moderated_by = auth.uid()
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
    ELSIF p_action = 'delete' THEN
        SELECT COALESCE(array_agg(p), ARRAY[]::TEXT[]) INTO v_deleted_paths
        FROM (
            SELECT original_path AS p FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids)
            UNION
            SELECT thumb_path AS p FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids)
        ) paths;

        DELETE FROM public.media WHERE event_id = p_event_id AND id = ANY(p_media_ids);
        GET DIAGNOSTICS v_affected = ROW_COUNT;
    END IF;

    FOREACH v_id IN ARRAY p_media_ids LOOP
        INSERT INTO public.media_moderation_logs (event_id, media_id, action, note, performed_by)
        VALUES (
            p_event_id,
            CASE WHEN p_action = 'delete' THEN NULL ELSE v_id END,
            p_action,
            left(trim(COALESCE(p_note, '')), 200),
            auth.uid()
        );
    END LOOP;

    PERFORM public.recalculate_event_storage_usage(p_event_id);

    RETURN jsonb_build_object(
        'affected', v_affected,
        'deleted_paths', to_jsonb(v_deleted_paths)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 12.7 Consulta paginada de galería aprobada (nunca expone pendientes/rechazadas)
CREATE OR REPLACE FUNCTION public.list_approved_gallery_media(
    p_slug TEXT,
    p_table_id UUID DEFAULT NULL,
    p_featured_only BOOLEAN DEFAULT FALSE,
    p_limit INTEGER DEFAULT 24,
    p_offset INTEGER DEFAULT 0
)
RETURNS JSONB AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 12.8 Libro digital de dedicatorias (envío con anti-spam y moderación)
CREATE OR REPLACE FUNCTION public.submit_guest_message(
    p_slug TEXT,
    p_author_name TEXT,
    p_message_text TEXT,
    p_signature_data_url TEXT DEFAULT '',
    p_consent_accepted BOOLEAN DEFAULT FALSE,
    p_table_id UUID DEFAULT NULL,
    p_invitation_group_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_settings public.event_media_settings%ROWTYPE;
    v_recent_count INTEGER;
    v_clean_name TEXT;
    v_clean_msg TEXT;
    v_clean_sig TEXT;
    v_status TEXT;
    v_new_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    IF NOT p_consent_accepted THEN
        RAISE EXCEPTION 'Debes aceptar el consentimiento de privacidad para enviar tu dedicatoria.';
    END IF;

    v_clean_name := regexp_replace(trim(COALESCE(p_author_name, '')), '[<>]', '', 'g');
    v_clean_msg := regexp_replace(trim(COALESCE(p_message_text, '')), '[<>]', '', 'g');
    v_clean_sig := trim(COALESCE(p_signature_data_url, ''));

    IF char_length(v_clean_name) < 2 OR char_length(v_clean_name) > 80 THEN
        RAISE EXCEPTION 'El nombre o alias debe tener entre 2 y 80 caracteres.';
    END IF;

    IF char_length(v_clean_msg) < 2 OR char_length(v_clean_msg) > 600 THEN
        RAISE EXCEPTION 'La dedicatoria debe tener entre 2 y 600 caracteres.';
    END IF;

    IF v_clean_sig <> '' AND (v_clean_sig !~ '^data:image/png;base64,' OR char_length(v_clean_sig) > 262144) THEN
        RAISE EXCEPTION 'La firma manuscrita tiene un formato o tamaño inválido.';
    END IF;

    SELECT * INTO v_event FROM public.events WHERE slug = lower(trim(p_slug)) AND status IN ('published', 'live');
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El evento no se encuentra disponible.';
    END IF;

    PERFORM public.ensure_event_memories_rows(v_event.id);
    SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_event.id;

    IF NOT v_settings.guestbook_enabled THEN
        RAISE EXCEPTION 'El libro de dedicatorias está deshabilitado para este evento.';
    END IF;

    IF v_settings.memories_close_at IS NOT NULL AND NOW() > v_settings.memories_close_at THEN
        RAISE EXCEPTION 'El libro de dedicatorias ha cerrado.';
    END IF;

    -- Anti-spam: máximo 5 dedicatorias cada 5 minutos por participante en un evento
    SELECT COUNT(*) INTO v_recent_count
    FROM public.messages
    WHERE event_id = v_event.id
      AND author_user_id = auth.uid()
      AND created_at > NOW() - INTERVAL '5 minutes';

    IF v_recent_count >= 5 THEN
        RAISE EXCEPTION 'Has enviado varias dedicatorias seguidas. Espera unos minutos antes de enviar otra.';
    END IF;

    INSERT INTO public.event_guest_access (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    v_status := CASE WHEN v_settings.moderation_required THEN 'pending' ELSE 'approved' END;

    INSERT INTO public.messages (
        event_id, author_user_id, invitation_group_id, table_id,
        author_name, message_text, signature_data_url, consent_accepted, moderation_status
    ) VALUES (
        v_event.id, auth.uid(), p_invitation_group_id, p_table_id,
        v_clean_name, v_clean_msg, v_clean_sig, TRUE, v_status
    )
    RETURNING id INTO v_new_id;

    RETURN jsonb_build_object('id', v_new_id, 'moderation_status', v_status);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 12.9 Moderación de dedicatorias (Owner)
CREATE OR REPLACE FUNCTION public.moderate_guest_message(
    p_event_id UUID,
    p_message_id UUID,
    p_action TEXT
)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    IF p_action = 'approve' THEN
        UPDATE public.messages SET moderation_status = 'approved', moderated_at = NOW(), moderated_by = auth.uid()
        WHERE id = p_message_id AND event_id = p_event_id;
    ELSIF p_action = 'reject' THEN
        UPDATE public.messages SET moderation_status = 'rejected', is_featured = FALSE, moderated_at = NOW(), moderated_by = auth.uid()
        WHERE id = p_message_id AND event_id = p_event_id;
    ELSIF p_action = 'feature' THEN
        UPDATE public.messages SET is_featured = TRUE, moderation_status = 'approved', moderated_at = NOW(), moderated_by = auth.uid()
        WHERE id = p_message_id AND event_id = p_event_id;
    ELSIF p_action = 'unfeature' THEN
        UPDATE public.messages SET is_featured = FALSE
        WHERE id = p_message_id AND event_id = p_event_id;
    ELSIF p_action = 'delete' THEN
        DELETE FROM public.messages WHERE id = p_message_id AND event_id = p_event_id;
    ELSE
        RAISE EXCEPTION 'Acción inválida.';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 12.10 Permisos explícitos de RPCs Fase 4
REVOKE ALL ON FUNCTION public.ensure_event_memories_rows(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recalculate_event_storage_usage(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_memories_portal_context(TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.initiate_media_upload(TEXT, TEXT, BIGINT, TEXT, TEXT, BOOLEAN, UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.complete_media_upload(UUID, INTEGER, INTEGER, INTEGER, INTEGER, TEXT, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.abort_media_upload(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cleanup_incomplete_media_uploads(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.moderate_media_batch(UUID, UUID[], TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_approved_gallery_media(TEXT, UUID, BOOLEAN, INTEGER, INTEGER) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_guest_message(TEXT, TEXT, TEXT, TEXT, BOOLEAN, UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.moderate_guest_message(UUID, UUID, TEXT) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_memories_portal_context(TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.initiate_media_upload(TEXT, TEXT, BIGINT, TEXT, TEXT, BOOLEAN, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_media_upload(UUID, INTEGER, INTEGER, INTEGER, INTEGER, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.abort_media_upload(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_incomplete_media_uploads(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_media_batch(UUID, UUID[], TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_approved_gallery_media(TEXT, UUID, BOOLEAN, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_guest_message(TEXT, TEXT, TEXT, TEXT, BOOLEAN, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_guest_message(UUID, UUID, TEXT) TO authenticated;

-- 13. Preparación Realtime para galería/libro y futura Fase 6
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'media'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.media;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    END IF;
END $$;
