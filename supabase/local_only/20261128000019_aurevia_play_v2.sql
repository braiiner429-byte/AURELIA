-- ==============================================================================
-- AUREVIA PLAY V2 — ESQUEMA LOCAL DE REFERENCIA (NO APLICAR A PRODUCCIÓN TODAVÍA)
-- ==============================================================================
-- Principios de arquitectura y seguridad:
-- 1. Aislamiento estricto por event_id y verificación de dueño (is_event_owner).
-- 2. Reutilización de events, invitation_groups, event_tables y event_media.
-- 3. Sin imágenes base64 en PostgreSQL: solo storage_path hacia Storage privado.
-- 4. Respuestas correctas y frase secreta protegidas hasta la revelación (RPC).
-- 5. Selección de desempate criptográfica en servidor (gen_random_bytes) persistida 1 sola vez.
-- 6. Puntuación transaccional e idempotente por (participant_id, game_key, round_key).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.play_v2_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused', 'closed')),
    unlock_interval_minutes INTEGER NOT NULL DEFAULT 45 CHECK (unlock_interval_minutes BETWEEN 1 AND 180),
    started_at TIMESTAMPTZ,
    paused_at TIMESTAMPTZ,
    total_paused_ms BIGINT NOT NULL DEFAULT 0 CHECK (total_paused_ms >= 0),
    hora_loca_active BOOLEAN NOT NULL DEFAULT FALSE,
    hora_loca_started_at TIMESTAMPTZ,
    podium_frozen_at TIMESTAMPTZ,
    config_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.play_v2_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invitation_group_id UUID REFERENCES public.invitation_groups(id) ON DELETE SET NULL,
    device_number INTEGER NOT NULL CHECK (device_number >= 1),
    device_code TEXT NOT NULL,
    display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 80),
    table_number INTEGER,
    total_points INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0),
    trivia_streak INTEGER NOT NULL DEFAULT 0 CHECK (trivia_streak >= 0),
    eligible_for_podium BOOLEAN NOT NULL DEFAULT FALSE,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, user_id),
    UNIQUE (event_id, device_number)
);

CREATE TABLE IF NOT EXISTS public.play_v2_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.play_v2_participants(id) ON DELETE CASCADE,
    game_key TEXT NOT NULL CHECK (game_key IN ('trivia', 'dilemma', 'four_moments', 'secret_message')),
    round_key TEXT NOT NULL,
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_valid_completion BOOLEAN NOT NULL DEFAULT TRUE,
    points_awarded INTEGER NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, participant_id, game_key, round_key)
);

CREATE TABLE IF NOT EXISTS public.play_v2_photo_missions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.play_v2_participants(id) ON DELETE CASCADE,
    mission_key TEXT NOT NULL CHECK (mission_key IN ('protagonist', 'my_people', 'new_connection', 'hora_loca')),
    storage_path TEXT NOT NULL CHECK (storage_path NOT LIKE 'data:%'),
    thumb_path TEXT NOT NULL CHECK (thumb_path NOT LIKE 'data:%'),
    validation_status TEXT NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending', 'approved', 'rejected')),
    validated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    validated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, participant_id, mission_key)
);

CREATE TABLE IF NOT EXISTS public.play_v2_tiebreaks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    podium_rank INTEGER NOT NULL CHECK (podium_rank BETWEEN 1 AND 3),
    tied_points INTEGER NOT NULL CHECK (tied_points >= 0),
    candidate_participant_ids UUID[] NOT NULL,
    winner_participant_id UUID NOT NULL REFERENCES public.play_v2_participants(id) ON DELETE CASCADE,
    resolved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, podium_rank)
);

ALTER TABLE public.play_v2_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_v2_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_v2_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_v2_photo_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_v2_tiebreaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manage play_v2_sessions"
    ON public.play_v2_sessions FOR ALL TO authenticated
    USING (public.is_event_owner(event_id))
    WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "Owner manage play_v2_participants"
    ON public.play_v2_participants FOR ALL TO authenticated
    USING (public.is_event_owner(event_id))
    WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "Owner manage play_v2_photo_missions"
    ON public.play_v2_photo_missions FOR ALL TO authenticated
    USING (public.is_event_owner(event_id))
    WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "Owner manage play_v2_tiebreaks"
    ON public.play_v2_tiebreaks FOR ALL TO authenticated
    USING (public.is_event_owner(event_id))
    WITH CHECK (public.is_event_owner(event_id));

-- Nota de producción pendiente:
-- 1. Implementar RPC SECURITY DEFINER `play_v2_resolve_tiebreak(p_event_id UUID, p_rank INT)`
--    usando `get_byte(gen_random_bytes(4), 0) % cardinality(v_candidates)` para desempate atómico.
-- 2. Implementar Supabase Edge Function + pg_cron o worker programado para desbloqueos
--    automáticos independientes del navegador del organizador.
