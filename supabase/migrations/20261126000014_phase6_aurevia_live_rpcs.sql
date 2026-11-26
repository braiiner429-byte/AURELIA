-- ==============================================================================
-- AUREVIA — FASE 6: RPCs TRANSACCIONALES DE AUREVIA LIVE
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. INICIALIZACIÓN DE BIBLIOTECA DE ESCENAS Y ESTADO LIVE POR EVENTO
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_live_defaults(p_event_id UUID)
RETURNS VOID AS $$
DECLARE
    v_welcome_id UUID;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.live_scenes WHERE event_id = p_event_id) THEN
        INSERT INTO public.live_scenes (event_id, scene_type, title, transition, sort_order, config_json)
        VALUES
            (p_event_id, 'welcome', 'Bienvenida Principal', 'fade', 1, '{"headline":"Bienvenidos a Nuestra Celebración","subtext":"Escanea los códigos QR en tu mesa para compartir fotos y jugar en vivo."}'::jsonb),
            (p_event_id, 'photo_slideshow', 'Presentación de Fotos', 'fade', 2, '{"intervalSeconds":6,"featuredOnly":false}'::jsonb),
            (p_event_id, 'photo_mosaic', 'Mosaico Fotográfico', 'zoom', 3, '{"columns":4}'::jsonb),
            (p_event_id, 'guest_messages', 'Libro de Dedicatorias', 'slide', 4, '{"intervalSeconds":8,"showSignatures":true}'::jsonb),
            (p_event_id, 'trivia', 'Trivia Live en Pantalla', 'fade', 5, '{}'::jsonb),
            (p_event_id, 'leaderboard', 'Ranking y Batalla de Mesas', 'slide', 6, '{"mode":"both"}'::jsonb),
            (p_event_id, 'raffle', 'Ruleta VIP & Ganadores', 'zoom', 7, '{}'::jsonb),
            (p_event_id, 'dj_poll', 'Cabina DJ · Votaciones', 'fade', 8, '{}'::jsonb),
            (p_event_id, 'countdown', 'Hora Loca · Cuenta Regresiva', 'zoom', 9, '{"headline":"¡Prepárense para la Hora Loca!","durationSeconds":180}'::jsonb),
            (p_event_id, 'qr_display', 'QR AUREVIA Memories & PLAY', 'fade', 10, '{"qrTarget":"memories","instruction":"Apunta tu cámara para subir fotos o unirte al juego"}'::jsonb),
            (p_event_id, 'announcement', 'Anuncio Personalizado', 'fade', 11, '{"headline":"¡Atención Invitados!","body":"En unos momentos iniciamos el brindis principal."}'::jsonb),
            (p_event_id, 'closing', 'Despedida & Agradecimiento', 'fade', 12, '{"headline":"¡Gracias por acompañarnos!","subtext":"Los recuerdos de esta noche vivirán por siempre."}'::jsonb),
            (p_event_id, 'black_screen', 'Pantalla Negra (Standby)', 'none', 13, '{}'::jsonb);
    END IF;

    SELECT id INTO v_welcome_id
    FROM public.live_scenes
    WHERE event_id = p_event_id AND scene_type = 'welcome'
    ORDER BY sort_order ASC
    LIMIT 1;

    INSERT INTO public.live_program_state (event_id, preview_scene_id, program_scene_id)
    VALUES (p_event_id, v_welcome_id, v_welcome_id)
    ON CONFLICT (event_id) DO NOTHING;

    INSERT INTO public.live_timelines (event_id)
    VALUES (p_event_id)
    ON CONFLICT (event_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 2. VINCULACIÓN SEGURA DE PANTALLAS (PAIRING CODES)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_display_pairing_code()
RETURNS JSONB AS $$
DECLARE
    v_code TEXT;
    v_secret TEXT;
    v_secret_hash TEXT;
BEGIN
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    v_secret := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    v_secret_hash := encode(extensions.digest(v_secret, 'sha256'), 'hex');

    INSERT INTO public.display_pairing_tokens (
        pairing_code, device_secret_hash, status, expires_at
    ) VALUES (
        v_code, v_secret_hash, 'pending', NOW() + INTERVAL '10 minutes'
    );

    RETURN jsonb_build_object(
        'pairing_code', v_code,
        'device_secret', v_secret,
        'expires_in_seconds', 600
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.authorize_display_pairing(
    p_event_id UUID,
    p_pairing_code TEXT,
    p_device_name TEXT DEFAULT 'Pantalla Salón'
)
RETURNS public.display_devices AS $$
DECLARE
    v_tok public.display_pairing_tokens%ROWTYPE;
    v_dev public.display_devices%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    SELECT * INTO v_tok
    FROM public.display_pairing_tokens
    WHERE pairing_code = upper(trim(p_pairing_code))
    FOR UPDATE;

    IF v_tok.id IS NULL THEN
        RAISE EXCEPTION 'Código de vinculación no encontrado.';
    END IF;

    IF v_tok.status <> 'pending' OR v_tok.expires_at < NOW() THEN
        UPDATE public.display_pairing_tokens SET status = 'expired' WHERE id = v_tok.id AND status = 'pending';
        RAISE EXCEPTION 'El código ha expirado o ya fue utilizado.';
    END IF;

    IF v_tok.attempts_count >= 5 THEN
        RAISE EXCEPTION 'Se superó el límite de intentos para este código.';
    END IF;

    INSERT INTO public.display_devices (
        event_id, device_name, device_token_hash, status
    ) VALUES (
        p_event_id, left(trim(COALESCE(p_device_name, 'Pantalla')), 80), v_tok.device_secret_hash, 'paired'
    )
    RETURNING * INTO v_dev;

    UPDATE public.display_pairing_tokens
    SET status = 'paired', event_id = p_event_id, display_device_id = v_dev.id
    WHERE id = v_tok.id;

    INSERT INTO public.live_audit_logs (event_id, action, details_json, performed_by)
    VALUES (p_event_id, 'pair_display', jsonb_build_object('device_id', v_dev.id, 'device_name', v_dev.device_name), auth.uid());

    RETURN v_dev;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.poll_display_pairing_status(
    p_pairing_code TEXT,
    p_device_secret TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_secret_hash TEXT;
    v_tok public.display_pairing_tokens%ROWTYPE;
    v_slug TEXT;
BEGIN
    v_secret_hash := encode(extensions.digest(trim(p_device_secret), 'sha256'), 'hex');

    SELECT * INTO v_tok
    FROM public.display_pairing_tokens
    WHERE pairing_code = upper(trim(p_pairing_code))
      AND device_secret_hash = v_secret_hash
    LIMIT 1;

    IF v_tok.id IS NULL THEN
        RETURN jsonb_build_object('status', 'invalid');
    END IF;

    IF v_tok.status = 'pending' AND v_tok.expires_at < NOW() THEN
        UPDATE public.display_pairing_tokens SET status = 'expired' WHERE id = v_tok.id;
        RETURN jsonb_build_object('status', 'expired');
    END IF;

    IF v_tok.status = 'paired' AND v_tok.event_id IS NOT NULL THEN
        SELECT slug INTO v_slug FROM public.events WHERE id = v_tok.event_id;
        RETURN jsonb_build_object(
            'status', 'paired',
            'event_id', v_tok.event_id,
            'slug', v_slug,
            'device_id', v_tok.display_device_id
        );
    END IF;

    RETURN jsonb_build_object('status', v_tok.status);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.revoke_display_device(
    p_event_id UUID,
    p_device_id UUID
)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    UPDATE public.display_devices
    SET status = 'revoked'
    WHERE id = p_device_id AND event_id = p_event_id;

    INSERT INTO public.live_audit_logs (event_id, action, details_json, performed_by)
    VALUES (p_event_id, 'revoke_display', jsonb_build_object('device_id', p_device_id), auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 3. CONTROL CENTER: PREVIEW, PROGRAM, EMERGENCIA Y TEMPORIZADORES
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_live_preview(
    p_event_id UUID,
    p_scene_id UUID,
    p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS public.live_program_state AS $$
DECLARE
    v_state public.live_program_state%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    INSERT INTO public.live_program_state (
        event_id, preview_scene_id, preview_payload, updated_by, updated_at
    ) VALUES (
        p_event_id, p_scene_id, COALESCE(p_payload, '{}'::jsonb), auth.uid(), NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        preview_scene_id = p_scene_id,
        preview_payload = COALESCE(p_payload, '{}'::jsonb),
        updated_by = auth.uid(),
        updated_at = NOW()
    RETURNING * INTO v_state;

    RETURN v_state;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.publish_live_program(
    p_event_id UUID,
    p_scene_id UUID,
    p_payload JSONB DEFAULT '{}'::jsonb,
    p_expected_revision BIGINT DEFAULT NULL
)
RETURNS public.live_program_state AS $$
DECLARE
    v_state public.live_program_state%ROWTYPE;
    v_scene public.live_scenes%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    SELECT * INTO v_scene FROM public.live_scenes WHERE id = p_scene_id AND event_id = p_event_id;
    IF v_scene.id IS NULL THEN
        RAISE EXCEPTION 'Escena no pertenece a este evento.';
    END IF;

    SELECT * INTO v_state FROM public.live_program_state WHERE event_id = p_event_id FOR UPDATE;
    IF v_state.event_id IS NOT NULL AND p_expected_revision IS NOT NULL AND v_state.revision <> p_expected_revision THEN
        RAISE EXCEPTION 'Conflicto de concurrencia: otro operador actualizó la programación (rev % vs %).', v_state.revision, p_expected_revision;
    END IF;

    INSERT INTO public.live_program_state (
        event_id, revision, program_scene_id, program_payload, is_black_screen, updated_by, updated_at
    ) VALUES (
        p_event_id, 1, p_scene_id, COALESCE(p_payload, '{}'::jsonb), (v_scene.scene_type = 'black_screen'), auth.uid(), NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        revision = live_program_state.revision + 1,
        program_scene_id = p_scene_id,
        program_payload = COALESCE(p_payload, '{}'::jsonb),
        is_black_screen = (v_scene.scene_type = 'black_screen'),
        updated_by = auth.uid(),
        updated_at = NOW()
    RETURNING * INTO v_state;

    INSERT INTO public.live_audit_logs (event_id, action, details_json, performed_by)
    VALUES (
        p_event_id,
        'publish_scene',
        jsonb_build_object('scene_id', p_scene_id, 'scene_type', v_scene.scene_type, 'title', v_scene.title, 'revision', v_state.revision),
        auth.uid()
    );

    RETURN v_state;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.toggle_live_black_screen(
    p_event_id UUID,
    p_active BOOLEAN
)
RETURNS public.live_program_state AS $$
DECLARE
    v_state public.live_program_state%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    UPDATE public.live_program_state
    SET
        revision = revision + 1,
        is_black_screen = p_active,
        updated_by = auth.uid(),
        updated_at = NOW()
    WHERE event_id = p_event_id
    RETURNING * INTO v_state;

    INSERT INTO public.live_audit_logs (event_id, action, details_json, performed_by)
    VALUES (p_event_id, 'black_screen', jsonb_build_object('active', p_active), auth.uid());

    RETURN v_state;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.control_live_timer(
    p_event_id UUID,
    p_action TEXT,
    p_duration_seconds INTEGER DEFAULT 180,
    p_label TEXT DEFAULT 'Momento Especial'
)
RETURNS public.live_program_state AS $$
DECLARE
    v_state public.live_program_state%ROWTYPE;
    v_rem INTEGER;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    SELECT * INTO v_state FROM public.live_program_state WHERE event_id = p_event_id FOR UPDATE;

    IF p_action = 'start' THEN
        UPDATE public.live_program_state SET
            revision = revision + 1,
            active_timer_ends_at = NOW() + make_interval(secs => GREATEST(5, COALESCE(p_duration_seconds, 180))),
            active_timer_paused_remaining = NULL,
            active_timer_label = COALESCE(p_label, 'Momento Especial'),
            active_timer_status = 'running',
            updated_at = NOW()
        WHERE event_id = p_event_id RETURNING * INTO v_state;
    ELSIF p_action = 'pause' THEN
        v_rem := GREATEST(0, CEIL(EXTRACT(EPOCH FROM (v_state.active_timer_ends_at - NOW())))::INTEGER);
        UPDATE public.live_program_state SET
            revision = revision + 1,
            active_timer_paused_remaining = v_rem,
            active_timer_status = 'paused',
            updated_at = NOW()
        WHERE event_id = p_event_id RETURNING * INTO v_state;
    ELSIF p_action = 'resume' THEN
        v_rem := GREATEST(1, COALESCE(v_state.active_timer_paused_remaining, 60));
        UPDATE public.live_program_state SET
            revision = revision + 1,
            active_timer_ends_at = NOW() + make_interval(secs => v_rem),
            active_timer_paused_remaining = NULL,
            active_timer_status = 'running',
            updated_at = NOW()
        WHERE event_id = p_event_id RETURNING * INTO v_state;
    ELSIF p_action IN ('cancel', 'reset') THEN
        UPDATE public.live_program_state SET
            revision = revision + 1,
            active_timer_ends_at = NULL,
            active_timer_paused_remaining = NULL,
            active_timer_status = CASE WHEN p_action = 'cancel' THEN 'cancelled' ELSE 'idle' END,
            updated_at = NOW()
        WHERE event_id = p_event_id RETURNING * INTO v_state;
    END IF;

    RETURN v_state;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 4. LECTURA SEGURA PARA PANTALLA GIGANTE (get_big_screen_state)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_big_screen_state(
    p_slug TEXT,
    p_device_secret TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_state public.live_program_state%ROWTYPE;
    v_scene public.live_scenes%ROWTYPE;
    v_photos JSONB;
    v_messages JSONB;
    v_play_live JSONB;
    v_secret_hash TEXT;
    v_device public.display_devices%ROWTYPE;
BEGIN
    SELECT * INTO v_event
    FROM public.events
    WHERE slug = trim(p_slug)
      AND status IN ('published', 'live')
    LIMIT 1;

    IF v_event.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Evento no encontrado o no publicado.');
    END IF;

    IF p_device_secret IS NOT NULL AND length(trim(p_device_secret)) > 0 THEN
        v_secret_hash := encode(extensions.digest(trim(p_device_secret), 'sha256'), 'hex');
        SELECT * INTO v_device
        FROM public.display_devices
        WHERE event_id = v_event.id AND device_token_hash = v_secret_hash
        LIMIT 1;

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

    -- Solo fotografías aprobadas (máx 30 para evitar descargar el álbum completo)
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', m.id,
                'original_path', m.original_path,
                'thumb_path', m.thumb_path,
                'participant_name', m.participant_name,
                'caption', m.caption,
                'is_featured', m.is_featured
            ) ORDER BY m.is_featured DESC, m.created_at DESC
        ),
        '[]'::jsonb
    ) INTO v_photos
    FROM (
        SELECT * FROM public.media
        WHERE event_id = v_event.id AND moderation_status = 'approved'
        ORDER BY is_featured DESC, created_at DESC
        LIMIT 30
    ) m;

    -- Solo dedicatorias aprobadas (máx 20, sin datos personales privados)
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', msg.id,
                'author_name', msg.author_name,
                'message_text', msg.message_text,
                'signature_data_url', msg.signature_data_url,
                'is_featured', msg.is_featured
            ) ORDER BY msg.is_featured DESC, msg.created_at DESC
        ),
        '[]'::jsonb
    ) INTO v_messages
    FROM (
        SELECT * FROM public.messages
        WHERE event_id = v_event.id AND moderation_status = 'approved'
        ORDER BY is_featured DESC, created_at DESC
        LIMIT 20
    ) msg;

    SELECT to_jsonb(als) INTO v_play_live
    FROM public.activity_live_state als
    WHERE als.event_id = v_event.id;

    RETURN jsonb_build_object(
        'event', jsonb_build_object(
            'id', v_event.id,
            'slug', v_event.slug,
            'title', v_event.title,
            'subtitle', v_event.subtitle,
            'template_id', v_event.template_id,
            'published_config', v_event.published_config
        ),
        'program_state', CASE WHEN v_state.event_id IS NOT NULL THEN to_jsonb(v_state) ELSE NULL END,
        'scene', CASE WHEN v_scene.id IS NOT NULL THEN to_jsonb(v_scene) ELSE NULL END,
        'approved_photos', v_photos,
        'approved_messages', v_messages,
        'play_live_state', v_play_live,
        'device', CASE WHEN v_device.id IS NOT NULL THEN jsonb_build_object('id', v_device.id, 'device_name', v_device.device_name) ELSE NULL END,
        'server_now', NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- ------------------------------------------------------------------------------
-- 5. PANEL AUXILIAR DJ / ANIMADOR -> COMANDOS AL DIRECTOR
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.send_dj_command(
    p_slug TEXT,
    p_command_type TEXT,
    p_sender_label TEXT DEFAULT 'Cabina DJ',
    p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS public.live_commands AS $$
DECLARE
    v_event_id UUID;
    v_cmd public.live_commands%ROWTYPE;
BEGIN
    SELECT id INTO v_event_id
    FROM public.events
    WHERE slug = trim(p_slug) AND status IN ('published', 'live')
    LIMIT 1;

    IF v_event_id IS NULL THEN
        RAISE EXCEPTION 'Evento no disponible.';
    END IF;

    INSERT INTO public.live_commands (
        event_id, command_type, sender_role, sender_label, payload_json, created_by
    ) VALUES (
        v_event_id, p_command_type, 'dj', left(trim(COALESCE(p_sender_label, 'Cabina DJ')), 60),
        COALESCE(p_payload, '{}'::jsonb), auth.uid()
    )
    RETURNING * INTO v_cmd;

    RETURN v_cmd;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
