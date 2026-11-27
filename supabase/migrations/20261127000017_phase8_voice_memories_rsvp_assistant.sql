-- ==============================================================================
-- AUREVIA — FASE 8: VOICE MEMORIES, RSVP AVANZADO PROTEGIDO Y MURAL AUDIOVISUAL
-- ==============================================================================
-- 1. Ampliar event_media_settings y event_storage_usage para mensajes de voz
-- 2. Crear tabla voice_messages (sin Base64 en DB, rutas en aurevia-private)
-- 3. Crear RPCs seguras para Voice Memories y saludo de anfitriones
-- 4. Ampliar rsvp_responses con campos opcionales protegidos por mínimo privilegio
-- 5. Ampliar live_scenes (audiovisual_mural) y live_program_state (audio bajo control operador)
-- ==============================================================================

ALTER TABLE public.event_media_settings
ADD COLUMN IF NOT EXISTS voice_enabled BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS voice_max_duration_seconds INTEGER NOT NULL DEFAULT 60 CHECK (voice_max_duration_seconds BETWEEN 10 AND 300),
ADD COLUMN IF NOT EXISTS voice_moderation_required BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS host_welcome_audio_path TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS host_welcome_audio_mime TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS host_welcome_audio_duration INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.event_storage_usage
ADD COLUMN IF NOT EXISTS voice_bytes BIGINT NOT NULL DEFAULT 0 CHECK (voice_bytes >= 0),
ADD COLUMN IF NOT EXISTS voice_count INTEGER NOT NULL DEFAULT 0 CHECK (voice_count >= 0);

-- Tabla de mensajes de voz (aislada por event_id)
CREATE TABLE IF NOT EXISTS public.voice_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invitation_group_id UUID REFERENCES public.invitation_groups(id) ON DELETE SET NULL,
    table_id UUID REFERENCES public.event_tables(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 2 AND 80),
    storage_path TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav')),
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds BETWEEN 1 AND 300),
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
    consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    moderated_at TIMESTAMPTZ,
    moderated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_messages_event_status ON public.voice_messages(event_id, moderation_status, created_at DESC);

ALTER TABLE public.voice_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS voice_messages_owner_all ON public.voice_messages;
CREATE POLICY voice_messages_owner_all ON public.voice_messages
FOR ALL USING (public.is_event_owner(event_id))
WITH CHECK (public.is_event_owner(event_id));

DROP POLICY IF EXISTS voice_messages_public_approved_read ON public.voice_messages;
CREATE POLICY voice_messages_public_approved_read ON public.voice_messages
FOR SELECT USING (
    moderation_status = 'approved'
    AND EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = voice_messages.event_id AND e.status = 'published'
    )
);

-- RPC: Registrar mensaje de voz tras subir a Supabase Storage privado (aurevia-private)
CREATE OR REPLACE FUNCTION public.create_voice_message(
    p_slug TEXT,
    p_author_name TEXT,
    p_storage_path TEXT,
    p_mime_type TEXT,
    p_duration_seconds INTEGER,
    p_file_size_bytes BIGINT,
    p_consent_accepted BOOLEAN,
    p_table_number INTEGER DEFAULT NULL
)
RETURNS public.voice_messages AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_settings public.event_media_settings%ROWTYPE;
    v_usage public.event_storage_usage%ROWTYPE;
    v_table_id UUID;
    v_status TEXT;
    v_inserted public.voice_messages%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Debes iniciar sesión de invitado para enviar un mensaje de voz.';
    END IF;

    IF NOT COALESCE(p_consent_accepted, FALSE) THEN
        RAISE EXCEPTION 'Debes autorizar el uso de tu grabación para el libro de recuerdos del evento.';
    END IF;

    SELECT * INTO v_event FROM public.events WHERE slug = p_slug AND status = 'published';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El evento no está disponible.';
    END IF;

    -- Validar aislamiento de ruta
    IF p_storage_path NOT LIKE ('events/' || v_event.id::text || '/voice/%') THEN
        RAISE EXCEPTION 'Ruta de almacenamiento inválida para este evento.';
    END IF;

    SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_event.id;
    IF NOT FOUND THEN
        INSERT INTO public.event_media_settings (event_id) VALUES (v_event.id)
        RETURNING * INTO v_settings;
    END IF;

    IF NOT v_settings.voice_enabled THEN
        RAISE EXCEPTION 'Los mensajes de voz están deshabilitados para este evento.';
    END IF;

    IF p_duration_seconds > v_settings.voice_max_duration_seconds THEN
        RAISE EXCEPTION 'La duración máxima permitida es de % segundos.', v_settings.voice_max_duration_seconds;
    END IF;

    INSERT INTO public.event_storage_usage (event_id) VALUES (v_event.id) ON CONFLICT (event_id) DO NOTHING;
    SELECT * INTO v_usage FROM public.event_storage_usage WHERE event_id = v_event.id FOR UPDATE;

    IF v_usage.used_bytes + p_file_size_bytes > v_settings.storage_quota_bytes THEN
        RAISE EXCEPTION 'Se alcanzó la cuota de almacenamiento del evento.';
    END IF;

    IF p_table_number IS NOT NULL THEN
        SELECT id INTO v_table_id FROM public.event_tables
        WHERE event_id = v_event.id AND table_number = p_table_number
        LIMIT 1;
    END IF;

    v_status := CASE WHEN v_settings.voice_moderation_required THEN 'pending' ELSE 'approved' END;

    INSERT INTO public.voice_messages (
        event_id, author_user_id, table_id, author_name, storage_path,
        mime_type, duration_seconds, file_size_bytes, consent_accepted, moderation_status
    ) VALUES (
        v_event.id, auth.uid(), v_table_id, left(trim(p_author_name), 80), p_storage_path,
        p_mime_type, GREATEST(1, LEAST(p_duration_seconds, 300)), p_file_size_bytes, TRUE, v_status
    )
    RETURNING * INTO v_inserted;

    UPDATE public.event_storage_usage
    SET used_bytes = used_bytes + p_file_size_bytes,
        voice_bytes = voice_bytes + p_file_size_bytes,
        voice_count = voice_count + 1,
        updated_at = NOW()
    WHERE event_id = v_event.id;

    RETURN v_inserted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RPC: Listar mensajes de voz aprobados y saludo de bienvenida
CREATE OR REPLACE FUNCTION public.list_public_voice_messages(p_slug TEXT)
RETURNS JSONB AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_settings public.event_media_settings%ROWTYPE;
    v_items JSONB;
BEGIN
    SELECT * INTO v_event FROM public.events WHERE slug = p_slug AND status = 'published';
    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'items', '[]'::jsonb);
    END IF;

    SELECT * INTO v_settings FROM public.event_media_settings WHERE event_id = v_event.id;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', vm.id,
            'author_name', vm.author_name,
            'storage_path', vm.storage_path,
            'mime_type', vm.mime_type,
            'duration_seconds', vm.duration_seconds,
            'is_featured', vm.is_featured,
            'created_at', vm.created_at
        ) ORDER BY vm.is_featured DESC, vm.created_at DESC
    ), '[]'::jsonb) INTO v_items
    FROM public.voice_messages vm
    WHERE vm.event_id = v_event.id AND vm.moderation_status = 'approved';

    RETURN jsonb_build_object(
        'ok', true,
        'voice_enabled', COALESCE(v_settings.voice_enabled, true),
        'max_duration_seconds', COALESCE(v_settings.voice_max_duration_seconds, 60),
        'moderation_required', COALESCE(v_settings.voice_moderation_required, true),
        'host_welcome', CASE
            WHEN COALESCE(v_settings.host_welcome_audio_path, '') <> '' THEN
                jsonb_build_object(
                    'storage_path', v_settings.host_welcome_audio_path,
                    'mime_type', v_settings.host_welcome_audio_mime,
                    'duration_seconds', v_settings.host_welcome_audio_duration
                )
            ELSE NULL
        END,
        'items', v_items
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RPC: Moderar mensaje de voz (dueño del evento)
CREATE OR REPLACE FUNCTION public.moderate_voice_message(
    p_event_id UUID,
    p_message_id UUID,
    p_action TEXT
)
RETURNS VOID AS $$
DECLARE
    v_msg public.voice_messages%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    SELECT * INTO v_msg FROM public.voice_messages WHERE id = p_message_id AND event_id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Mensaje de voz no encontrado.';
    END IF;

    IF p_action = 'approve' THEN
        UPDATE public.voice_messages SET moderation_status = 'approved', moderated_at = NOW(), moderated_by = auth.uid() WHERE id = p_message_id;
    ELSIF p_action = 'reject' THEN
        UPDATE public.voice_messages SET moderation_status = 'rejected', moderated_at = NOW(), moderated_by = auth.uid() WHERE id = p_message_id;
    ELSIF p_action = 'feature' THEN
        UPDATE public.voice_messages SET is_featured = TRUE WHERE id = p_message_id;
    ELSIF p_action = 'unfeature' THEN
        UPDATE public.voice_messages SET is_featured = FALSE WHERE id = p_message_id;
    ELSIF p_action = 'delete' THEN
        DELETE FROM public.voice_messages WHERE id = p_message_id;
        UPDATE public.event_storage_usage
        SET used_bytes = GREATEST(0, used_bytes - v_msg.file_size_bytes),
            voice_bytes = GREATEST(0, voice_bytes - v_msg.file_size_bytes),
            voice_count = GREATEST(0, voice_count - 1),
            updated_at = NOW()
        WHERE event_id = p_event_id;
    ELSE
        RAISE EXCEPTION 'Acción de moderación no válida.';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RPC: Configurar audio de bienvenida de anfitriones
CREATE OR REPLACE FUNCTION public.set_host_welcome_audio(
    p_event_id UUID,
    p_storage_path TEXT,
    p_mime_type TEXT,
    p_duration_seconds INTEGER
)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    INSERT INTO public.event_media_settings (event_id) VALUES (p_event_id) ON CONFLICT (event_id) DO NOTHING;

    UPDATE public.event_media_settings
    SET host_welcome_audio_path = COALESCE(p_storage_path, ''),
        host_welcome_audio_mime = COALESCE(p_mime_type, ''),
        host_welcome_audio_duration = GREATEST(0, COALESCE(p_duration_seconds, 0)),
        updated_at = NOW()
    WHERE event_id = p_event_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.create_voice_message(TEXT, TEXT, TEXT, TEXT, INTEGER, BIGINT, BOOLEAN, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_voice_messages(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_voice_message(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_host_welcome_audio(UUID, TEXT, TEXT, INTEGER) TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. RSVP AVANZADO CON MÍNIMO PRIVILEGIO
-- ------------------------------------------------------------------------------
ALTER TABLE public.rsvp_responses
ADD COLUMN IF NOT EXISTS allergies TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS dietary_restrictions TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS special_menu TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS accessibility_needs TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS observations TEXT NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.submit_guest_rsvp_details(
    p_slug TEXT,
    p_token TEXT,
    p_allergies TEXT DEFAULT '',
    p_dietary_restrictions TEXT DEFAULT '',
    p_special_menu TEXT DEFAULT '',
    p_accessibility_needs TEXT DEFAULT '',
    p_observations TEXT DEFAULT ''
)
RETURNS VOID AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_tok public.invitation_tokens%ROWTYPE;
BEGIN
    SELECT * INTO v_event FROM public.events WHERE slug = p_slug AND status = 'published';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Evento no disponible.';
    END IF;

    SELECT * INTO v_tok FROM public.invitation_tokens
    WHERE event_id = v_event.id AND token_value = p_token AND is_active = TRUE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Token de invitación inválido.';
    END IF;

    UPDATE public.rsvp_responses
    SET allergies = left(trim(COALESCE(p_allergies, '')), 300),
        dietary_restrictions = left(trim(COALESCE(p_dietary_restrictions, '')), 300),
        special_menu = left(trim(COALESCE(p_special_menu, '')), 200),
        accessibility_needs = left(trim(COALESCE(p_accessibility_needs, '')), 300),
        observations = left(trim(COALESCE(p_observations, '')), 500),
        updated_at = NOW()
    WHERE event_id = v_event.id AND group_id = v_tok.group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.submit_guest_rsvp_details(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 5. AUREVIA LIVE: MURAL AUDIOVISUAL COMBINADO Y VOZ BAJO CONTROL OPERADOR
-- ------------------------------------------------------------------------------
ALTER TABLE public.live_scenes DROP CONSTRAINT IF EXISTS live_scenes_scene_type_check;
ALTER TABLE public.live_scenes
ADD CONSTRAINT live_scenes_scene_type_check CHECK (
    scene_type IN (
        'welcome',
        'photo_slideshow',
        'photo_mosaic',
        'audiovisual_mural',
        'trivia',
        'leaderboard',
        'raffle',
        'winner',
        'countdown',
        'guest_messages',
        'dj_poll',
        'qr_display',
        'announcement',
        'media',
        'black_screen',
        'closing'
    )
);

ALTER TABLE public.live_program_state
ADD COLUMN IF NOT EXISTS active_voice_message_id UUID REFERENCES public.voice_messages(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS active_voice_status TEXT NOT NULL DEFAULT 'idle' CHECK (active_voice_status IN ('idle', 'playing', 'stopped'));
