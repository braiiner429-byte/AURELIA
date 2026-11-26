-- ==============================================================================
-- AUREVIA — FASE 5: RPCs TRANSACCIONALES DEL GAME ENGINE (AUREVIA PLAY)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SINCRONIZACIÓN DE MESAS (FASE 3) A EQUIPOS DE JUEGO (game_teams)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_game_teams_from_tables(p_event_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_count INTEGER := 0;
    v_palette TEXT[] := ARRAY['#14261F', '#C5A059', '#1F3A30', '#8C6D32', '#2E4F43', '#4A3B22', '#252A34', '#6E5629'];
    v_idx INTEGER := 0;
    v_rec RECORD;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para sincronizar equipos de este evento.';
    END IF;

    FOR v_rec IN
        SELECT id, table_number, table_name
        FROM public.event_tables
        WHERE event_id = p_event_id
        ORDER BY table_number ASC
    LOOP
        v_idx := v_idx + 1;
        INSERT INTO public.game_teams (event_id, table_id, name, color)
        VALUES (
            p_event_id,
            v_rec.id,
            'Mesa ' || v_rec.table_number || ' · ' || v_rec.table_name,
            v_palette[((v_idx - 1) % array_length(v_palette, 1)) + 1]
        )
        ON CONFLICT (event_id, table_id) WHERE table_id IS NOT NULL
        DO UPDATE SET
            name = EXCLUDED.name,
            updated_at = NOW();
        v_count := v_count + 1;
    END LOOP;

    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 2. UNIRSE / RECUPERAR SESIÓN DE PARTICIPANTE EN AUREVIA PLAY
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.join_play_event(
    p_slug TEXT,
    p_display_name TEXT DEFAULT NULL,
    p_guest_token TEXT DEFAULT NULL,
    p_table_number INTEGER DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_event public.events%ROWTYPE;
    v_participant public.activity_participants%ROWTYPE;
    v_group_id UUID := NULL;
    v_team_id UUID := NULL;
    v_token_hash TEXT;
    v_safe_name TEXT;
    v_team JSONB := NULL;
    v_total_points INTEGER := 0;
    v_my_rank INTEGER := NULL;
    v_team_rank INTEGER := NULL;
    v_activities JSONB;
    v_live_state JSONB;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión anónima o autenticada requerida.';
    END IF;

    SELECT * INTO v_event
    FROM public.events
    WHERE slug = trim(p_slug)
      AND status IN ('published', 'live')
    LIMIT 1;

    IF v_event.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Evento no encontrado o no publicado.');
    END IF;

    -- Validar token de invitado si viene en URL para enlazar grupo y mesa asignada
    IF p_guest_token IS NOT NULL AND length(trim(p_guest_token)) > 0 THEN
        v_token_hash := encode(extensions.digest(trim(p_guest_token), 'sha256'), 'hex');
        SELECT it.group_id INTO v_group_id
        FROM public.invitation_tokens it
        WHERE it.event_id = v_event.id
          AND it.token_hash = v_token_hash
          AND it.is_active = TRUE
        LIMIT 1;

        IF v_group_id IS NOT NULL THEN
            SELECT gt.id INTO v_team_id
            FROM public.guests g
            JOIN public.table_assignments ta ON ta.guest_id = g.id
            JOIN public.game_teams gt ON gt.table_id = ta.table_id AND gt.event_id = v_event.id
            WHERE g.group_id = v_group_id
            LIMIT 1;
        END IF;
    END IF;

    -- Si no hay mesa por token pero sí número de mesa por QR, validar contra event_tables -> game_teams
    IF v_team_id IS NULL AND p_table_number IS NOT NULL THEN
        SELECT gt.id INTO v_team_id
        FROM public.event_tables et
        JOIN public.game_teams gt ON gt.table_id = et.id AND gt.event_id = v_event.id
        WHERE et.event_id = v_event.id
          AND et.table_number = p_table_number
        LIMIT 1;
    END IF;

    v_safe_name := NULLIF(regexp_replace(trim(COALESCE(p_display_name, '')), '[<>]', '', 'g'), '');

    SELECT * INTO v_participant
    FROM public.activity_participants
    WHERE event_id = v_event.id AND user_id = v_uid
    LIMIT 1;

    IF v_participant.id IS NULL THEN
        IF v_safe_name IS NULL OR char_length(v_safe_name) < 2 THEN
            IF v_group_id IS NOT NULL THEN
                SELECT group_name INTO v_safe_name FROM public.invitation_groups WHERE id = v_group_id;
            END IF;
        END IF;

        IF v_safe_name IS NOT NULL AND char_length(v_safe_name) >= 2 THEN
            INSERT INTO public.activity_participants (
                event_id, user_id, invitation_group_id, team_id, display_name
            ) VALUES (
                v_event.id, v_uid, v_group_id, v_team_id, left(v_safe_name, 80)
            )
            RETURNING * INTO v_participant;
        END IF;
    ELSE
        UPDATE public.activity_participants
        SET
            display_name = COALESCE(left(v_safe_name, 80), display_name),
            invitation_group_id = COALESCE(invitation_group_id, v_group_id),
            team_id = COALESCE(team_id, v_team_id),
            last_seen_at = NOW()
        WHERE id = v_participant.id
        RETURNING * INTO v_participant;
    END IF;

    IF v_participant.id IS NOT NULL THEN
        SELECT COALESCE(SUM(st.points), 0)::INTEGER INTO v_total_points
        FROM public.score_transactions st
        WHERE st.event_id = v_event.id
          AND st.participant_id = v_participant.id;

        IF v_participant.team_id IS NOT NULL THEN
            SELECT jsonb_build_object(
                'id', gt.id,
                'name', gt.name,
                'color', gt.color
            ) INTO v_team
            FROM public.game_teams gt
            WHERE gt.id = v_participant.team_id;
        END IF;

        -- Posición individual
        WITH totals AS (
            SELECT
                ap.id,
                COALESCE(SUM(st.points), 0) AS pts
            FROM public.activity_participants ap
            LEFT JOIN public.score_transactions st ON st.participant_id = ap.id AND st.event_id = v_event.id
            WHERE ap.event_id = v_event.id AND ap.is_active = TRUE
            GROUP BY ap.id
        ),
        ranked AS (
            SELECT id, ROW_NUMBER() OVER (ORDER BY pts DESC, id ASC) AS pos
            FROM totals
        )
        SELECT pos::INTEGER INTO v_my_rank FROM ranked WHERE id = v_participant.id;

        -- Posición de mesa
        IF v_participant.team_id IS NOT NULL THEN
            WITH ttotals AS (
                SELECT
                    gt.id,
                    COALESCE(SUM(st.points), 0) AS pts
                FROM public.game_teams gt
                LEFT JOIN public.score_transactions st ON st.team_id = gt.id AND st.event_id = v_event.id
                WHERE gt.event_id = v_event.id AND gt.is_active = TRUE
                GROUP BY gt.id
            ),
            tranked AS (
                SELECT id, ROW_NUMBER() OVER (ORDER BY pts DESC, id ASC) AS pos
                FROM ttotals
            )
            SELECT pos::INTEGER INTO v_team_rank FROM tranked WHERE id = v_participant.team_id;
        END IF;
    END IF;

    SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.created_at ASC), '[]'::jsonb)
    INTO v_activities
    FROM public.activities a
    WHERE a.event_id = v_event.id
      AND a.is_enabled = TRUE
      AND a.status IN ('ready', 'active', 'paused', 'closed');

    SELECT to_jsonb(ls) INTO v_live_state
    FROM public.activity_live_state ls
    WHERE ls.event_id = v_event.id;

    RETURN jsonb_build_object(
        'event', jsonb_build_object(
            'id', v_event.id,
            'slug', v_event.slug,
            'title', v_event.title,
            'subtitle', v_event.subtitle,
            'template_id', v_event.template_id,
            'published_config', v_event.published_config,
            'enabled_modules', v_event.enabled_modules
        ),
        'participant', CASE WHEN v_participant.id IS NOT NULL THEN to_jsonb(v_participant) ELSE NULL END,
        'team', v_team,
        'total_points', v_total_points,
        'individual_rank', v_my_rank,
        'team_rank', v_team_rank,
        'activities', v_activities,
        'live_state', v_live_state,
        'server_now', NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 3. TRANSICIONES DE ESTADO Y RONDAS EN EL SERVIDOR
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.transition_activity_status(
    p_activity_id UUID,
    p_next_status TEXT
)
RETURNS public.activities AS $$
DECLARE
    v_act public.activities%ROWTYPE;
    v_valid BOOLEAN := FALSE;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id FOR UPDATE;
    IF v_act.id IS NULL THEN
        RAISE EXCEPTION 'Actividad no encontrada.';
    END IF;

    IF NOT public.is_event_owner(v_act.event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    IF p_next_status = v_act.status THEN
        RETURN v_act;
    END IF;

    v_valid := CASE v_act.status
        WHEN 'draft' THEN p_next_status IN ('ready', 'cancelled')
        WHEN 'ready' THEN p_next_status IN ('active', 'draft', 'cancelled')
        WHEN 'active' THEN p_next_status IN ('paused', 'closed', 'cancelled')
        WHEN 'paused' THEN p_next_status IN ('active', 'closed', 'cancelled')
        WHEN 'closed' THEN p_next_status IN ('ready', 'cancelled')
        WHEN 'cancelled' THEN p_next_status IN ('draft')
        ELSE FALSE
    END;

    IF NOT v_valid THEN
        RAISE EXCEPTION 'Transición de estado inválida: % -> %', v_act.status, p_next_status;
    END IF;

    UPDATE public.activities
    SET status = p_next_status, updated_at = NOW()
    WHERE id = p_activity_id
    RETURNING * INTO v_act;

    INSERT INTO public.activity_live_state (event_id, active_activity_id, status, updated_at)
    VALUES (
        v_act.event_id,
        CASE WHEN p_next_status IN ('active', 'paused') THEN v_act.id ELSE NULL END,
        p_next_status,
        NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        active_activity_id = CASE
            WHEN p_next_status IN ('active', 'paused') THEN v_act.id
            WHEN activity_live_state.active_activity_id = v_act.id THEN NULL
            ELSE activity_live_state.active_activity_id
        END,
        status = CASE
            WHEN p_next_status IN ('active', 'paused') THEN p_next_status
            WHEN activity_live_state.active_activity_id = v_act.id THEN 'idle'
            ELSE activity_live_state.status
        END,
        updated_at = NOW();

    RETURN v_act;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.start_activity_round(
    p_activity_id UUID,
    p_round_number INTEGER,
    p_title TEXT DEFAULT '',
    p_duration_seconds INTEGER DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS public.activity_rounds AS $$
DECLARE
    v_act public.activities%ROWTYPE;
    v_round public.activity_rounds%ROWTYPE;
    v_dur INTEGER;
    v_ends TIMESTAMPTZ;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id FOR UPDATE;
    IF v_act.id IS NULL OR NOT public.is_event_owner(v_act.event_id) THEN
        RAISE EXCEPTION 'No autorizado o actividad inexistente.';
    END IF;

    v_dur := COALESCE(p_duration_seconds, v_act.duration_seconds, 30);
    v_ends := NOW() + make_interval(secs => v_dur);

    -- Cerrar rondas activas previas de esta actividad
    UPDATE public.activity_rounds
    SET status = 'closed', closed_at = NOW()
    WHERE activity_id = p_activity_id AND status IN ('active', 'paused');

    INSERT INTO public.activity_rounds (
        event_id, activity_id, round_number, title, status, duration_seconds, started_at, ends_at, metadata_json
    ) VALUES (
        v_act.event_id, p_activity_id, p_round_number, COALESCE(p_title, 'Ronda ' || p_round_number),
        'active', v_dur, NOW(), v_ends, COALESCE(p_metadata, '{}'::jsonb)
    )
    ON CONFLICT (activity_id, round_number) DO UPDATE SET
        title = EXCLUDED.title,
        status = 'active',
        duration_seconds = EXCLUDED.duration_seconds,
        started_at = NOW(),
        ends_at = v_ends,
        closed_at = NULL,
        metadata_json = EXCLUDED.metadata_json
    RETURNING * INTO v_round;

    UPDATE public.activities
    SET status = 'active', current_round_number = p_round_number, updated_at = NOW()
    WHERE id = p_activity_id;

    INSERT INTO public.activity_live_state (
        event_id, active_activity_id, active_round_id, status, round_ends_at, payload_json, updated_at
    ) VALUES (
        v_act.event_id, p_activity_id, v_round.id, 'active', v_ends,
        jsonb_build_object('round_number', p_round_number, 'round_title', v_round.title, 'metadata', v_round.metadata_json),
        NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        active_activity_id = p_activity_id,
        active_round_id = v_round.id,
        status = 'active',
        round_ends_at = v_ends,
        payload_json = COALESCE(activity_live_state.payload_json, '{}'::jsonb) ||
            jsonb_build_object('round_number', p_round_number, 'round_title', v_round.title, 'metadata', v_round.metadata_json, 'revealed_correct_option_id', NULL),
        updated_at = NOW();

    RETURN v_round;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.close_activity_round(p_round_id UUID)
RETURNS public.activity_rounds AS $$
DECLARE
    v_round public.activity_rounds%ROWTYPE;
    v_question_id UUID;
    v_correct_option_id UUID;
BEGIN
    SELECT * INTO v_round FROM public.activity_rounds WHERE id = p_round_id FOR UPDATE;
    IF v_round.id IS NULL OR NOT public.is_event_owner(v_round.event_id) THEN
        RAISE EXCEPTION 'No autorizado o ronda inexistente.';
    END IF;

    UPDATE public.activity_rounds
    SET status = 'closed', closed_at = NOW()
    WHERE id = p_round_id
    RETURNING * INTO v_round;

    v_question_id := NULLIF(v_round.metadata_json->>'question_id', '')::UUID;
    IF v_question_id IS NOT NULL THEN
        SELECT id INTO v_correct_option_id
        FROM public.activity_options
        WHERE question_id = v_question_id AND is_correct = TRUE
        LIMIT 1;
    END IF;

    UPDATE public.activity_live_state
    SET
        status = 'round_closed',
        payload_json = COALESCE(payload_json, '{}'::jsonb) ||
            jsonb_build_object('revealed_correct_option_id', v_correct_option_id),
        updated_at = NOW()
    WHERE event_id = v_round.event_id AND active_round_id = p_round_id;

    RETURN v_round;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 4. AJUSTE MANUAL AUDITADO Y RANKINGS UNIVERSALES
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_adjust_score(
    p_event_id UUID,
    p_participant_id UUID,
    p_team_id UUID,
    p_activity_id UUID,
    p_points INTEGER,
    p_reason TEXT
)
RETURNS public.score_transactions AS $$
DECLARE
    v_tx public.score_transactions%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    IF p_participant_id IS NULL AND p_team_id IS NULL THEN
        RAISE EXCEPTION 'Debe indicar participante o equipo.';
    END IF;

    INSERT INTO public.score_transactions (
        event_id, participant_id, team_id, activity_id, points, reason,
        source_reference, idempotency_key, created_by
    ) VALUES (
        p_event_id, p_participant_id, p_team_id, p_activity_id, p_points, trim(p_reason),
        'admin_adjustment', 'adj-' || gen_random_uuid()::text, auth.uid()
    )
    RETURNING * INTO v_tx;

    RETURN v_tx;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_event_rankings(
    p_slug TEXT,
    p_activity_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_event_id UUID;
    v_scoring_mode TEXT := 'total';
    v_individual JSONB;
    v_teams JSONB;
    v_stats JSONB;
BEGIN
    SELECT id INTO v_event_id
    FROM public.events
    WHERE slug = trim(p_slug) AND status IN ('published', 'live')
    LIMIT 1;

    IF v_event_id IS NULL THEN
        RETURN jsonb_build_object('error', 'Evento no encontrado.');
    END IF;

    IF p_activity_id IS NOT NULL THEN
        SELECT scoring_mode INTO v_scoring_mode
        FROM public.activities
        WHERE id = p_activity_id AND event_id = v_event_id;
    END IF;

    -- Ranking individual (sin exponer datos personales innecesarios, solo display_name y mesa)
    WITH ind AS (
        SELECT
            ap.id AS participant_id,
            ap.display_name,
            gt.name AS team_name,
            gt.color AS team_color,
            COALESCE(SUM(st.points), 0)::INTEGER AS total_points,
            COUNT(st.id)::INTEGER AS movements_count,
            MIN(st.created_at) AS first_score_at
        FROM public.activity_participants ap
        LEFT JOIN public.game_teams gt ON gt.id = ap.team_id
        LEFT JOIN public.score_transactions st
            ON st.participant_id = ap.id
           AND st.event_id = v_event_id
           AND (p_activity_id IS NULL OR st.activity_id = p_activity_id)
        WHERE ap.event_id = v_event_id AND ap.is_active = TRUE
        GROUP BY ap.id, ap.display_name, gt.name, gt.color
        ORDER BY total_points DESC, first_score_at ASC NULLS LAST, ap.display_name ASC
        LIMIT 100
    )
    SELECT COALESCE(jsonb_agg(to_jsonb(ind)), '[]'::jsonb) INTO v_individual FROM ind;

    -- Ranking por mesas (soporta total y average_eligible)
    WITH team_stats AS (
        SELECT
            gt.id AS team_id,
            gt.name AS team_name,
            gt.color AS team_color,
            COUNT(DISTINCT ap.id)::INTEGER AS active_members,
            COALESCE(SUM(st.points), 0)::INTEGER AS total_points,
            CASE
                WHEN COUNT(DISTINCT ap.id) > 0 THEN ROUND((COALESCE(SUM(st.points), 0)::numeric / COUNT(DISTINCT ap.id)::numeric), 1)
                ELSE 0
            END AS avg_points
        FROM public.game_teams gt
        LEFT JOIN public.activity_participants ap ON ap.team_id = gt.id AND ap.is_active = TRUE
        LEFT JOIN public.score_transactions st
            ON st.team_id = gt.id
           AND st.event_id = v_event_id
           AND (p_activity_id IS NULL OR st.activity_id = p_activity_id)
        WHERE gt.event_id = v_event_id AND gt.is_active = TRUE
        GROUP BY gt.id, gt.name, gt.color
    )
    SELECT COALESCE(
        jsonb_agg(
            to_jsonb(ts)
            ORDER BY
                CASE WHEN v_scoring_mode = 'average_eligible' THEN ts.avg_points ELSE ts.total_points::numeric END DESC,
                ts.active_members DESC,
                ts.team_name ASC
        ),
        '[]'::jsonb
    )
    INTO v_teams
    FROM team_stats ts;

    SELECT jsonb_build_object(
        'participants_count', (SELECT COUNT(*) FROM public.activity_participants WHERE event_id = v_event_id AND is_active = TRUE),
        'teams_count', (SELECT COUNT(*) FROM public.game_teams WHERE event_id = v_event_id AND is_active = TRUE),
        'transactions_count', (SELECT COUNT(*) FROM public.score_transactions WHERE event_id = v_event_id),
        'scoring_mode', COALESCE(v_scoring_mode, 'total')
    ) INTO v_stats;

    RETURN jsonb_build_object(
        'individual', v_individual,
        'teams', v_teams,
        'stats', v_stats
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 5. TRIVIA LIVE (CONSULTA SEGURA Y ENVÍO DE RESPUESTA)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_trivia_round_view(
    p_activity_id UUID,
    p_round_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_round public.activity_rounds%ROWTYPE;
    v_question public.activity_questions%ROWTYPE;
    v_options JSONB;
    v_my_response JSONB := NULL;
    v_reveal_correct BOOLEAN := FALSE;
    v_participant_id UUID;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Actividad no encontrada.');
    END IF;

    IF p_round_id IS NOT NULL THEN
        SELECT * INTO v_round FROM public.activity_rounds WHERE id = p_round_id AND activity_id = p_activity_id;
    ELSE
        SELECT * INTO v_round FROM public.activity_rounds
        WHERE activity_id = p_activity_id
        ORDER BY round_number DESC LIMIT 1;
    END IF;

    IF v_round.id IS NULL THEN
        RETURN jsonb_build_object('round', NULL, 'question', NULL, 'options', '[]'::jsonb, 'server_now', NOW());
    END IF;

    v_reveal_correct := (v_round.status = 'closed' OR (v_round.ends_at IS NOT NULL AND NOW() > v_round.ends_at));

    SELECT * INTO v_question
    FROM public.activity_questions
    WHERE id = NULLIF(v_round.metadata_json->>'question_id', '')::UUID
    LIMIT 1;

    IF v_question.id IS NOT NULL THEN
        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', o.id,
                    'option_text', o.option_text,
                    'sort_order', o.sort_order,
                    'is_correct', CASE WHEN v_reveal_correct THEN o.is_correct ELSE NULL END
                ) ORDER BY o.sort_order ASC
            ),
            '[]'::jsonb
        ) INTO v_options
        FROM public.activity_options o
        WHERE o.question_id = v_question.id;

        IF v_uid IS NOT NULL THEN
            SELECT id INTO v_participant_id
            FROM public.activity_participants
            WHERE event_id = v_act.event_id AND user_id = v_uid
            LIMIT 1;

            IF v_participant_id IS NOT NULL THEN
                SELECT to_jsonb(r) INTO v_my_response
                FROM public.activity_responses r
                WHERE r.round_id = v_round.id
                  AND r.question_id = v_question.id
                  AND r.participant_id = v_participant_id
                LIMIT 1;
            END IF;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'round', to_jsonb(v_round),
        'question', CASE WHEN v_question.id IS NOT NULL THEN to_jsonb(v_question) ELSE NULL END,
        'options', COALESCE(v_options, '[]'::jsonb),
        'my_response', v_my_response,
        'reveal_correct', v_reveal_correct,
        'server_now', NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.submit_trivia_answer(
    p_round_id UUID,
    p_question_id UUID,
    p_option_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_round public.activity_rounds%ROWTYPE;
    v_act public.activities%ROWTYPE;
    v_question public.activity_questions%ROWTYPE;
    v_option public.activity_options%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_elapsed_ms INTEGER;
    v_total_ms INTEGER;
    v_bonus INTEGER := 0;
    v_points INTEGER := 0;
    v_resp public.activity_responses%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    SELECT * INTO v_round FROM public.activity_rounds WHERE id = p_round_id;
    IF v_round.id IS NULL OR v_round.status <> 'active' THEN
        RAISE EXCEPTION 'La ronda no está activa.';
    END IF;

    IF v_round.ends_at IS NOT NULL AND NOW() > v_round.ends_at THEN
        RAISE EXCEPTION 'El tiempo de esta pregunta ha finalizado.';
    END IF;

    SELECT * INTO v_act FROM public.activities WHERE id = v_round.activity_id;
    IF v_act.status <> 'active' THEN
        RAISE EXCEPTION 'La actividad se encuentra pausada o cerrada.';
    END IF;

    SELECT * INTO v_part FROM public.activity_participants
    WHERE event_id = v_act.event_id AND user_id = v_uid LIMIT 1;
    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY antes de responder.';
    END IF;

    SELECT * INTO v_question FROM public.activity_questions
    WHERE id = p_question_id AND activity_id = v_act.id;
    IF v_question.id IS NULL THEN
        RAISE EXCEPTION 'Pregunta no válida.';
    END IF;

    SELECT * INTO v_option FROM public.activity_options
    WHERE id = p_option_id AND question_id = v_question.id;
    IF v_option.id IS NULL THEN
        RAISE EXCEPTION 'Opción no válida.';
    END IF;

    v_elapsed_ms := GREATEST(0, (EXTRACT(EPOCH FROM (NOW() - v_round.started_at)) * 1000)::INTEGER);
    v_total_ms := GREATEST(1000, v_round.duration_seconds * 1000);

    IF v_option.is_correct THEN
        v_bonus := GREATEST(0, ROUND(v_question.speed_bonus_max * (1.0 - (v_elapsed_ms::numeric / v_total_ms::numeric)))::INTEGER);
        v_points := v_question.points + v_bonus;
    END IF;

    INSERT INTO public.activity_responses (
        event_id, activity_id, round_id, question_id, participant_id, option_id,
        is_correct, response_ms, points_awarded
    ) VALUES (
        v_act.event_id, v_act.id, v_round.id, v_question.id, v_part.id, v_option.id,
        v_option.is_correct, v_elapsed_ms, v_points
    )
    RETURNING * INTO v_resp;

    IF v_points > 0 THEN
        INSERT INTO public.score_transactions (
            event_id, participant_id, team_id, activity_id, round_id, points,
            reason, source_reference, idempotency_key, created_by
        ) VALUES (
            v_act.event_id, v_part.id, v_part.team_id, v_act.id, v_round.id, v_points,
            'Trivia Live · Respuesta correcta', 'trivia:' || v_resp.id::text,
            'trivia:' || v_round.id::text || ':' || v_question.id::text || ':' || v_part.id::text,
            v_uid
        )
        ON CONFLICT (idempotency_key) DO NOTHING;
    END IF;

    -- Devolvemos confirmación sin revelar la respuesta correcta de otras opciones hasta cierre
    RETURN jsonb_build_object(
        'submitted', TRUE,
        'response_id', v_resp.id,
        'response_ms', v_elapsed_ms
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 6. RULETA VIP (SORTEO ALEATORIO EN SERVIDOR)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.draw_raffle_winner(
    p_activity_id UUID,
    p_prize_id UUID,
    p_mode TEXT DEFAULT 'individual',
    p_exclude_previous BOOLEAN DEFAULT TRUE
)
RETURNS public.raffle_results AS $$
DECLARE
    v_act public.activities%ROWTYPE;
    v_prize public.raffle_prizes%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_team public.game_teams%ROWTYPE;
    v_result public.raffle_results%ROWTYPE;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL OR NOT public.is_event_owner(v_act.event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    SELECT * INTO v_prize FROM public.raffle_prizes WHERE id = p_prize_id AND activity_id = p_activity_id;
    IF v_prize.id IS NULL THEN
        RAISE EXCEPTION 'Premio no encontrado.';
    END IF;

    IF p_mode = 'team' THEN
        SELECT * INTO v_team
        FROM public.game_teams gt
        WHERE gt.event_id = v_act.event_id
          AND gt.is_active = TRUE
          AND (
              NOT p_exclude_previous
              OR NOT EXISTS (
                  SELECT 1 FROM public.raffle_results rr
                  WHERE rr.activity_id = p_activity_id AND rr.team_id = gt.id
              )
          )
        ORDER BY gen_random_uuid()
        LIMIT 1;

        IF v_team.id IS NULL THEN
            RAISE EXCEPTION 'No hay mesas elegibles disponibles para el sorteo.';
        END IF;

        INSERT INTO public.raffle_results (
            event_id, activity_id, prize_id, team_id, winner_label, drawn_by
        ) VALUES (
            v_act.event_id, p_activity_id, p_prize_id, v_team.id, v_team.name, auth.uid()
        )
        RETURNING * INTO v_result;
    ELSE
        SELECT * INTO v_part
        FROM public.activity_participants ap
        WHERE ap.event_id = v_act.event_id
          AND ap.is_active = TRUE
          AND (
              NOT p_exclude_previous
              OR NOT EXISTS (
                  SELECT 1 FROM public.raffle_results rr
                  WHERE rr.activity_id = p_activity_id AND rr.participant_id = ap.id
              )
          )
        ORDER BY gen_random_uuid()
        LIMIT 1;

        IF v_part.id IS NULL THEN
            RAISE EXCEPTION 'No hay participantes elegibles disponibles para el sorteo.';
        END IF;

        INSERT INTO public.raffle_results (
            event_id, activity_id, prize_id, participant_id, team_id, winner_label, drawn_by
        ) VALUES (
            v_act.event_id, p_activity_id, p_prize_id, v_part.id, v_part.team_id, v_part.display_name, auth.uid()
        )
        RETURNING * INTO v_result;
    END IF;

    INSERT INTO public.activity_live_state (
        event_id, active_activity_id, status, payload_json, updated_at
    ) VALUES (
        v_act.event_id, p_activity_id, 'active',
        jsonb_build_object(
            'last_raffle_result', jsonb_build_object(
                'id', v_result.id,
                'prize_title', v_prize.title,
                'winner_label', v_result.winner_label,
                'drawn_at', v_result.drawn_at
            )
        ),
        NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        active_activity_id = p_activity_id,
        status = 'active',
        payload_json = COALESCE(activity_live_state.payload_json, '{}'::jsonb) ||
            jsonb_build_object(
                'last_raffle_result', jsonb_build_object(
                    'id', v_result.id,
                    'prize_title', v_prize.title,
                    'winner_label', v_result.winner_label,
                    'drawn_at', v_result.drawn_at
                )
            ),
        updated_at = NOW();

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 7. BINGO FOTOGRÁFICO (ENVÍO Y MODERACIÓN CON DETECCIÓN DE LÍNEAS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_bingo_photo(
    p_activity_id UUID,
    p_challenge_id UUID,
    p_media_id UUID
)
RETURNS public.challenge_submissions AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_sub public.challenge_submissions%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL OR v_act.status <> 'active' THEN
        RAISE EXCEPTION 'El Bingo Fotográfico no está activo.';
    END IF;

    SELECT * INTO v_part FROM public.activity_participants
    WHERE event_id = v_act.event_id AND user_id = v_uid LIMIT 1;
    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY primero.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.media m
        WHERE m.id = p_media_id AND m.event_id = v_act.event_id AND m.uploader_user_id = v_uid
    ) THEN
        RAISE EXCEPTION 'La fotografía seleccionada no pertenece a tu sesión en este evento.';
    END IF;

    INSERT INTO public.challenge_submissions (
        event_id, activity_id, challenge_id, participant_id, team_id, media_id, status
    ) VALUES (
        v_act.event_id, p_activity_id, p_challenge_id, v_part.id, v_part.team_id, p_media_id, 'submitted'
    )
    RETURNING * INTO v_sub;

    RETURN v_sub;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.review_bingo_submission(
    p_submission_id UUID,
    p_decision TEXT,
    p_note TEXT DEFAULT ''
)
RETURNS JSONB AS $$
DECLARE
    v_sub public.challenge_submissions%ROWTYPE;
    v_chal public.photo_challenges%ROWTYPE;
    v_approved_indices INTEGER[];
    v_lines INTEGER[][] := ARRAY[
        ARRAY[0,1,2], ARRAY[3,4,5], ARRAY[6,7,8], -- horizontales
        ARRAY[0,3,6], ARRAY[1,4,7], ARRAY[2,5,8], -- verticales
        ARRAY[0,4,8], ARRAY[2,4,6]                -- diagonales
    ];
    v_line_idx INTEGER;
    v_lines_completed INTEGER := 0;
    v_full_board BOOLEAN := FALSE;
BEGIN
    SELECT * INTO v_sub FROM public.challenge_submissions WHERE id = p_submission_id FOR UPDATE;
    IF v_sub.id IS NULL OR NOT public.is_event_owner(v_sub.event_id) THEN
        RAISE EXCEPTION 'No autorizado o envío inexistente.';
    END IF;

    IF p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Decisión inválida.';
    END IF;

    UPDATE public.challenge_submissions
    SET status = p_decision, reviewer_note = COALESCE(p_note, ''), reviewed_by = auth.uid(), reviewed_at = NOW()
    WHERE id = p_submission_id
    RETURNING * INTO v_sub;

    IF p_decision = 'approved' THEN
        SELECT * INTO v_chal FROM public.photo_challenges WHERE id = v_sub.challenge_id;

        -- Puntos de la casilla
        INSERT INTO public.score_transactions (
            event_id, participant_id, team_id, activity_id, points,
            reason, source_reference, idempotency_key, created_by
        ) VALUES (
            v_sub.event_id, v_sub.participant_id, v_sub.team_id, v_sub.activity_id, v_chal.points,
            'Bingo Fotográfico · ' || v_chal.title, 'bingo_cell:' || v_sub.id::text,
            'bingo_cell:' || v_sub.activity_id::text || ':' || v_sub.challenge_id::text || ':' || v_sub.participant_id::text,
            auth.uid()
        )
        ON CONFLICT (idempotency_key) DO NOTHING;

        -- Detectar líneas y tablero completo
        SELECT COALESCE(array_agg(pc.position_index), ARRAY[]::INTEGER[])
        INTO v_approved_indices
        FROM public.challenge_submissions cs
        JOIN public.photo_challenges pc ON pc.id = cs.challenge_id
        WHERE cs.activity_id = v_sub.activity_id
          AND cs.participant_id = v_sub.participant_id
          AND cs.status = 'approved';

        FOR v_line_idx IN 1..8 LOOP
            IF v_lines[v_line_idx][1] = ANY(v_approved_indices)
               AND v_lines[v_line_idx][2] = ANY(v_approved_indices)
               AND v_lines[v_line_idx][3] = ANY(v_approved_indices) THEN
                v_lines_completed := v_lines_completed + 1;
                INSERT INTO public.score_transactions (
                    event_id, participant_id, team_id, activity_id, points,
                    reason, source_reference, idempotency_key, created_by
                ) VALUES (
                    v_sub.event_id, v_sub.participant_id, v_sub.team_id, v_sub.activity_id, 150,
                    'Bingo Fotográfico · Línea #' || v_line_idx, 'bingo_line:' || v_line_idx,
                    'bingo_line:' || v_sub.activity_id::text || ':' || v_sub.participant_id::text || ':' || v_line_idx::text,
                    auth.uid()
                )
                ON CONFLICT (idempotency_key) DO NOTHING;
            END IF;
        END LOOP;

        IF array_length(v_approved_indices, 1) >= 9 THEN
            v_full_board := TRUE;
            INSERT INTO public.score_transactions (
                event_id, participant_id, team_id, activity_id, points,
                reason, source_reference, idempotency_key, created_by
            ) VALUES (
                v_sub.event_id, v_sub.participant_id, v_sub.team_id, v_sub.activity_id, 500,
                'Bingo Fotográfico · ¡Tablero Completo!', 'bingo_full',
                'bingo_full:' || v_sub.activity_id::text || ':' || v_sub.participant_id::text,
                auth.uid()
            )
            ON CONFLICT (idempotency_key) DO NOTHING;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'submission', to_jsonb(v_sub),
        'lines_completed', v_lines_completed,
        'full_board', v_full_board
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 8. CABINA DJ INTERACTIVA (SOLICITUDES Y VOTOS CON LÍMITES)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_song_request(
    p_activity_id UUID,
    p_title TEXT,
    p_artist TEXT,
    p_note TEXT DEFAULT ''
)
RETURNS public.song_requests AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_req_count INTEGER;
    v_req public.song_requests%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL OR v_act.status <> 'active' THEN
        RAISE EXCEPTION 'La Cabina DJ no está recibiendo solicitudes ahora.';
    END IF;

    SELECT * INTO v_part FROM public.activity_participants
    WHERE event_id = v_act.event_id AND user_id = v_uid LIMIT 1;
    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY primero.';
    END IF;

    SELECT COUNT(*) INTO v_req_count
    FROM public.song_requests
    WHERE activity_id = p_activity_id
      AND participant_id = v_part.id
      AND status IN ('pending', 'approved');

    IF v_req_count >= 3 THEN
        RAISE EXCEPTION 'Alcanzaste el límite de 3 solicitudes activas por invitado.';
    END IF;

    INSERT INTO public.song_requests (
        event_id, activity_id, participant_id, title, artist, note, votes_count
    ) VALUES (
        v_act.event_id, p_activity_id, v_part.id,
        regexp_replace(trim(p_title), '[<>]', '', 'g'),
        regexp_replace(trim(p_artist), '[<>]', '', 'g'),
        regexp_replace(trim(COALESCE(p_note, '')), '[<>]', '', 'g'),
        1
    )
    RETURNING * INTO v_req;

    INSERT INTO public.song_votes (event_id, song_request_id, participant_id)
    VALUES (v_act.event_id, v_req.id, v_part.id)
    ON CONFLICT DO NOTHING;

    RETURN v_req;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.toggle_song_vote(p_song_request_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_req public.song_requests%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_voted BOOLEAN := FALSE;
    v_total_votes_by_user INTEGER;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    SELECT * INTO v_req FROM public.song_requests WHERE id = p_song_request_id FOR UPDATE;
    IF v_req.id IS NULL OR v_req.status NOT IN ('pending', 'approved') THEN
        RAISE EXCEPTION 'Esta canción no admite votos actualmente.';
    END IF;

    SELECT * INTO v_part FROM public.activity_participants
    WHERE event_id = v_req.event_id AND user_id = v_uid LIMIT 1;
    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY primero.';
    END IF;

    IF EXISTS (SELECT 1 FROM public.song_votes WHERE song_request_id = p_song_request_id AND participant_id = v_part.id) THEN
        DELETE FROM public.song_votes WHERE song_request_id = p_song_request_id AND participant_id = v_part.id;
        UPDATE public.song_requests SET votes_count = GREATEST(0, votes_count - 1) WHERE id = p_song_request_id RETURNING * INTO v_req;
        v_voted := FALSE;
    ELSE
        SELECT COUNT(*) INTO v_total_votes_by_user
        FROM public.song_votes sv
        JOIN public.song_requests sr ON sr.id = sv.song_request_id
        WHERE sr.activity_id = v_req.activity_id AND sv.participant_id = v_part.id;

        IF v_total_votes_by_user >= 10 THEN
            RAISE EXCEPTION 'Alcanzaste el límite de 10 votos en la Cabina DJ.';
        END IF;

        INSERT INTO public.song_votes (event_id, song_request_id, participant_id)
        VALUES (v_req.event_id, p_song_request_id, v_part.id);
        UPDATE public.song_requests SET votes_count = votes_count + 1 WHERE id = p_song_request_id RETURNING * INTO v_req;
        v_voted := TRUE;
    END IF;

    RETURN jsonb_build_object('voted', v_voted, 'votes_count', v_req.votes_count);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 9. LIVE BUZZER (PULSACIÓN EN SERVIDOR Y RESOLUCIÓN ADMIN)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.press_live_buzzer(p_round_id UUID)
RETURNS public.buzzer_entries AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_round public.activity_rounds%ROWTYPE;
    v_act public.activities%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_entry public.buzzer_entries%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    SELECT * INTO v_round FROM public.activity_rounds WHERE id = p_round_id;
    IF v_round.id IS NULL OR v_round.status <> 'active' THEN
        RAISE EXCEPTION 'El pulsador no está abierto en esta ronda.';
    END IF;

    SELECT * INTO v_act FROM public.activities WHERE id = v_round.activity_id;
    IF v_act.status <> 'active' THEN
        RAISE EXCEPTION 'La actividad no está activa.';
    END IF;

    SELECT * INTO v_part FROM public.activity_participants
    WHERE event_id = v_act.event_id AND user_id = v_uid LIMIT 1;
    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY primero.';
    END IF;

    INSERT INTO public.buzzer_entries (
        event_id, activity_id, round_id, participant_id, team_id
    ) VALUES (
        v_act.event_id, v_act.id, v_round.id, v_part.id, v_part.team_id
    )
    RETURNING * INTO v_entry;

    RETURN v_entry;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.admin_resolve_buzzer(
    p_entry_id UUID,
    p_decision TEXT,
    p_points INTEGER DEFAULT 0
)
RETURNS public.buzzer_entries AS $$
DECLARE
    v_entry public.buzzer_entries%ROWTYPE;
BEGIN
    SELECT * INTO v_entry FROM public.buzzer_entries WHERE id = p_entry_id FOR UPDATE;
    IF v_entry.id IS NULL OR NOT public.is_event_owner(v_entry.event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    UPDATE public.buzzer_entries
    SET status = p_decision, points_awarded = GREATEST(0, COALESCE(p_points, 0))
    WHERE id = p_entry_id
    RETURNING * INTO v_entry;

    IF p_decision = 'selected' AND p_points > 0 THEN
        INSERT INTO public.score_transactions (
            event_id, participant_id, team_id, activity_id, round_id, points,
            reason, source_reference, idempotency_key, created_by
        ) VALUES (
            v_entry.event_id, v_entry.participant_id, v_entry.team_id, v_entry.activity_id, v_entry.round_id, p_points,
            'Live Buzzer · Turno validado', 'buzzer:' || v_entry.id::text,
            'buzzer:' || v_entry.round_id::text || ':' || v_entry.participant_id::text,
            auth.uid()
        )
        ON CONFLICT (idempotency_key) DO NOTHING;
    END IF;

    RETURN v_entry;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 10. QR HUNTER (RECLAMO DE ESTACIÓN CON TOKEN OPACO)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_qr_station(
    p_activity_id UUID,
    p_station_token TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_part public.activity_participants%ROWTYPE;
    v_station public.qr_stations%ROWTYPE;
    v_claim public.qr_station_claims%ROWTYPE;
    v_is_sequential BOOLEAN := FALSE;
    v_prev_claimed BOOLEAN := TRUE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL OR v_act.status <> 'active' THEN
        RAISE EXCEPTION 'QR Hunter no está activo en este momento.';
    END IF;

    SELECT * INTO v_part FROM public.activity_participants
    WHERE event_id = v_act.event_id AND user_id = v_uid LIMIT 1;
    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY primero.';
    END IF;

    SELECT * INTO v_station
    FROM public.qr_stations
    WHERE activity_id = p_activity_id
      AND event_id = v_act.event_id
      AND station_token = trim(p_station_token)
      AND is_active = TRUE
    LIMIT 1;

    IF v_station.id IS NULL THEN
        RAISE EXCEPTION 'Código QR de estación inválido o inactivo para este evento.';
    END IF;

    v_is_sequential := COALESCE((v_act.config_json->>'sequential')::BOOLEAN, FALSE);
    IF v_is_sequential AND v_station.station_order > 1 THEN
        SELECT EXISTS (
            SELECT 1
            FROM public.qr_station_claims qsc
            JOIN public.qr_stations qs ON qs.id = qsc.station_id
            WHERE qsc.activity_id = p_activity_id
              AND qsc.participant_id = v_part.id
              AND qs.station_order = v_station.station_order - 1
        ) INTO v_prev_claimed;

        IF NOT v_prev_claimed THEN
            RAISE EXCEPTION 'Esta búsqueda es secuencial: debes completar la estación #% primero.', v_station.station_order - 1;
        END IF;
    END IF;

    INSERT INTO public.qr_station_claims (
        event_id, activity_id, station_id, participant_id, team_id, points_awarded
    ) VALUES (
        v_act.event_id, p_activity_id, v_station.id, v_part.id, v_part.team_id, v_station.points
    )
    RETURNING * INTO v_claim;

    INSERT INTO public.score_transactions (
        event_id, participant_id, team_id, activity_id, points,
        reason, source_reference, idempotency_key, created_by
    ) VALUES (
        v_act.event_id, v_part.id, v_part.team_id, p_activity_id, v_station.points,
        'QR Hunter · ' || v_station.title, 'qr_station:' || v_station.id::text,
        'qr_claim:' || v_station.id::text || ':' || v_part.id::text,
        v_uid
    )
    ON CONFLICT (idempotency_key) DO NOTHING;

    RETURN jsonb_build_object(
        'claimed', TRUE,
        'station_title', v_station.title,
        'points_awarded', v_station.points,
        'claimed_at', v_claim.claimed_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 11. REACCIONES LIVE (AGREGADAS CON RATE LIMIT DE 1 SEGUNDO)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.send_live_reaction(
    p_slug TEXT,
    p_reaction_type TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_event_id UUID;
    v_part public.activity_participants%ROWTYPE;
    v_current JSONB;
    v_new_count INTEGER;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión requerida.';
    END IF;

    IF p_reaction_type NOT IN ('heart', 'clap', 'party', 'star') THEN
        RAISE EXCEPTION 'Tipo de reacción no válido.';
    END IF;

    SELECT id INTO v_event_id
    FROM public.events
    WHERE slug = trim(p_slug) AND status IN ('published', 'live')
    LIMIT 1;

    IF v_event_id IS NULL THEN
        RAISE EXCEPTION 'Evento no disponible.';
    END IF;

    SELECT * INTO v_part
    FROM public.activity_participants
    WHERE event_id = v_event_id AND user_id = v_uid
    FOR UPDATE;

    IF v_part.id IS NULL THEN
        RAISE EXCEPTION 'Debes unirte a AUREVIA PLAY para enviar reacciones.';
    END IF;

    IF v_part.last_reaction_at IS NOT NULL AND (NOW() - v_part.last_reaction_at) < INTERVAL '1 second' THEN
        RAISE EXCEPTION 'Espera un momento antes de enviar otra reacción.';
    END IF;

    UPDATE public.activity_participants
    SET last_reaction_at = NOW()
    WHERE id = v_part.id;

    INSERT INTO public.activity_live_state (event_id, payload_json, updated_at)
    VALUES (
        v_event_id,
        jsonb_build_object('reactions', jsonb_build_object(p_reaction_type, 1)),
        NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        payload_json = jsonb_set(
            COALESCE(activity_live_state.payload_json, '{}'::jsonb),
            ARRAY['reactions', p_reaction_type],
            to_jsonb(
                COALESCE((activity_live_state.payload_json->'reactions'->>p_reaction_type)::INTEGER, 0) + 1
            ),
            TRUE
        ),
        updated_at = NOW()
    RETURNING payload_json->'reactions' INTO v_current;

    v_new_count := COALESCE((v_current->>p_reaction_type)::INTEGER, 1);

    RETURN jsonb_build_object('reaction', p_reaction_type, 'count', v_new_count, 'reactions', v_current);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
