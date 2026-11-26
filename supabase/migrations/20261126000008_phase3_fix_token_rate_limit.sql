-- ==============================================================================
-- AUREVIA — Fase 3 Hotfix: Persistencia real de rate limit en intentos fallidos
-- Motivo: En PostgreSQL RAISE EXCEPTION revierte INSERTs previos en la misma RPC.
-- Solución: Registrar intento fallido y retornar JSONB {'ok': false} para preservar
-- el contador en guest_token_attempts; bloquear con RAISE EXCEPTION al superar el límite.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_guest_invitation_by_token(
    p_slug TEXT,
    p_token TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_tok public.invitation_tokens%ROWTYPE;
    v_group public.invitation_groups%ROWTYPE;
    v_rsvp public.rsvp_responses%ROWTYPE;
    v_recent_fails INTEGER;
    v_hash TEXT;
    v_members JSONB;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Se requiere sesión anónima o autenticada para validar la invitación.';
    END IF;

    SELECT * INTO v_event
    FROM public.events e
    WHERE e.slug = lower(trim(p_slug))
      AND e.status IN ('published', 'live');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Este evento no se encuentra publicado actualmente.';
    END IF;

    -- Rate limit: máximo 15 intentos fallidos cada 5 minutos por usuario y evento
    SELECT COUNT(*) INTO v_recent_fails
    FROM public.guest_token_attempts gta
    WHERE gta.user_id = auth.uid()
      AND gta.event_id = v_event.id
      AND gta.attempted_at > NOW() - INTERVAL '5 minutes';

    IF v_recent_fails >= 15 THEN
        RAISE EXCEPTION 'Demasiados intentos inválidos. Intenta nuevamente en unos minutos.';
    END IF;

    IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
        INSERT INTO public.guest_token_attempts (user_id, event_id) VALUES (auth.uid(), v_event.id);
        RETURN jsonb_build_object(
            'ok', FALSE,
            'error', 'El enlace de invitación es inválido o incompleto.'
        );
    END IF;

    v_hash := encode(extensions.digest(trim(p_token), 'sha256'), 'hex');

    SELECT * INTO v_tok
    FROM public.invitation_tokens it
    WHERE it.token_hash = v_hash
      AND it.event_id = v_event.id
      AND it.is_active = TRUE;

    IF NOT FOUND THEN
        INSERT INTO public.guest_token_attempts (user_id, event_id) VALUES (auth.uid(), v_event.id);
        RETURN jsonb_build_object(
            'ok', FALSE,
            'error', 'Este enlace de invitación fue revocado o no es válido.'
        );
    END IF;

    UPDATE public.invitation_tokens SET last_used_at = NOW() WHERE id = v_tok.id;

    INSERT INTO public.event_guest_access (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    SELECT * INTO v_group FROM public.invitation_groups WHERE id = v_tok.group_id;
    SELECT * INTO v_rsvp FROM public.rsvp_responses WHERE group_id = v_tok.group_id;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', g.id,
        'full_name', g.full_name,
        'role_in_group', g.role_in_group,
        'is_minor', g.is_minor,
        'dietary_notes', CASE WHEN g.is_minor THEN '' ELSE g.dietary_notes END,
        'attendance_status', g.attendance_status,
        'table_number', et.table_number,
        'table_name', et.table_name,
        'seat_note', COALESCE(ta.seat_note, '')
    ) ORDER BY CASE WHEN g.role_in_group = 'primary' THEN 0 ELSE 1 END, g.created_at), '[]'::jsonb)
    INTO v_members
    FROM public.guests g
    LEFT JOIN public.table_assignments ta ON ta.guest_id = g.id
    LEFT JOIN public.event_tables et ON et.id = ta.table_id
    WHERE g.group_id = v_group.id AND g.event_id = v_event.id;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'event_id', v_event.id,
        'rsvp_deadline', v_event.rsvp_deadline,
        'deadline_passed', (v_event.rsvp_deadline IS NOT NULL AND NOW() > v_event.rsvp_deadline),
        'table_welcome_note', v_event.table_welcome_note,
        'group', jsonb_build_object(
            'id', v_group.id,
            'group_name', v_group.group_name,
            'group_type', v_group.group_type,
            'category_label', v_group.category_label,
            'authorized_quota', v_group.authorized_quota
        ),
        'members', v_members,
        'rsvp', CASE WHEN v_rsvp.id IS NULL THEN NULL ELSE jsonb_build_object(
            'overall_status', v_rsvp.overall_status,
            'confirmed_count', v_rsvp.confirmed_count,
            'dietary_summary', v_rsvp.dietary_summary,
            'guest_message', v_rsvp.guest_message,
            'data_consent_accepted', v_rsvp.data_consent_accepted,
            'updated_at', v_rsvp.updated_at
        ) END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

REVOKE ALL ON FUNCTION public.get_guest_invitation_by_token(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_guest_invitation_by_token(TEXT, TEXT) TO authenticated;
