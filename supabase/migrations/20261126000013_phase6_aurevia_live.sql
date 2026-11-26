-- ==============================================================================
-- AUREVIA — FASE 6: AUREVIA LIVE (Director Digital, Control Center,
-- Pantalla Gigante Sincronizada, Vinculación Segura y Programador)
-- ==============================================================================

-- 1. BIBLIOTECA DE ESCENAS POR EVENTO (live_scenes)
CREATE TABLE IF NOT EXISTS public.live_scenes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    scene_type TEXT NOT NULL CHECK (
        scene_type IN (
            'welcome',
            'photo_slideshow',
            'photo_mosaic',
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
    ),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
    transition TEXT NOT NULL DEFAULT 'fade' CHECK (transition IN ('fade', 'slide', 'zoom', 'none')),
    duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds BETWEEN 3 AND 7200),
    sort_order INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('draft', 'ready', 'archived')),
    config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_live_scenes_event ON public.live_scenes(event_id, sort_order);

CREATE TRIGGER trg_live_scenes_updated_at
BEFORE UPDATE ON public.live_scenes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. ESTADO MAESTRO PREVIEW / PROGRAM POR EVENTO (live_program_state)
CREATE TABLE IF NOT EXISTS public.live_program_state (
    event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    revision BIGINT NOT NULL DEFAULT 1,
    preview_scene_id UUID REFERENCES public.live_scenes(id) ON DELETE SET NULL,
    preview_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    program_scene_id UUID REFERENCES public.live_scenes(id) ON DELETE SET NULL,
    program_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_rehearsal_mode BOOLEAN NOT NULL DEFAULT FALSE,
    is_black_screen BOOLEAN NOT NULL DEFAULT FALSE,
    active_timer_ends_at TIMESTAMPTZ,
    active_timer_paused_remaining INTEGER,
    active_timer_label TEXT NOT NULL DEFAULT '',
    active_timer_status TEXT NOT NULL DEFAULT 'idle' CHECK (active_timer_status IN ('idle', 'running', 'paused', 'cancelled')),
    audio_muted BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PANTALLAS VINCULADAS (display_devices)
CREATE TABLE IF NOT EXISTS public.display_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL DEFAULT 'Pantalla Principal' CHECK (char_length(trim(device_name)) BETWEEN 2 AND 80),
    device_token_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'paired' CHECK (status IN ('paired', 'revoked')),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_display_devices_event ON public.display_devices(event_id, status);

-- 4. CÓDIGOS TEMPORALES DE VINCULACIÓN DE PANTALLAS (display_pairing_tokens)
CREATE TABLE IF NOT EXISTS public.display_pairing_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pairing_code TEXT NOT NULL UNIQUE,
    device_secret_hash TEXT NOT NULL,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    display_device_id UUID REFERENCES public.display_devices(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paired', 'expired', 'revoked')),
    attempts_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '10 minutes'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_display_pairing_code ON public.display_pairing_tokens(pairing_code, status);

-- 5. PROGRAMADOR / LÍNEA DE TIEMPO DEL EVENTO (live_timelines, live_timeline_items)
CREATE TABLE IF NOT EXISTS public.live_timelines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
    mode TEXT NOT NULL DEFAULT 'manual' CHECK (mode IN ('manual', 'automatic')),
    status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused')),
    current_item_id UUID,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.live_timeline_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    timeline_id UUID NOT NULL REFERENCES public.live_timelines(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    scheduled_time TEXT NOT NULL DEFAULT '',
    duration_seconds INTEGER NOT NULL DEFAULT 300 CHECK (duration_seconds BETWEEN 5 AND 14400),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
    scene_id UUID REFERENCES public.live_scenes(id) ON DELETE SET NULL,
    activity_id UUID REFERENCES public.activities(id) ON DELETE SET NULL,
    internal_notes TEXT NOT NULL DEFAULT '',
    activation_mode TEXT NOT NULL DEFAULT 'manual' CHECK (activation_mode IN ('manual', 'auto')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'skipped')),
    started_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_live_timeline_items_tl ON public.live_timeline_items(timeline_id, sort_order);

-- 6. COMANDOS AUXILIARES (DJ / ANIMADOR -> DIRECTOR) Y AUDITORÍA
CREATE TABLE IF NOT EXISTS public.live_commands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    command_type TEXT NOT NULL CHECK (command_type IN ('request_scene', 'dj_alert', 'cue_ready')),
    sender_role TEXT NOT NULL DEFAULT 'dj' CHECK (sender_role IN ('dj', 'animator', 'operator')),
    sender_label TEXT NOT NULL DEFAULT 'Cabina DJ',
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'dismissed')),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_live_commands_event ON public.live_commands(event_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.live_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_live_audit_logs_event ON public.live_audit_logs(event_id, created_at DESC);

-- 7. ROW LEVEL SECURITY (RLS) ESTRICTO
ALTER TABLE public.live_scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_program_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.display_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.display_pairing_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_timelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_timeline_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_commands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "live_scenes_owner_all" ON public.live_scenes FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "live_program_state_owner_all" ON public.live_program_state FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "display_devices_owner_all" ON public.display_devices FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "display_pairing_tokens_owner_select" ON public.display_pairing_tokens FOR SELECT USING (event_id IS NOT NULL AND public.is_event_owner(event_id));
CREATE POLICY "live_timelines_owner_all" ON public.live_timelines FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "live_timeline_items_owner_all" ON public.live_timeline_items FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "live_commands_owner_all" ON public.live_commands FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "live_audit_logs_owner_select" ON public.live_audit_logs FOR SELECT USING (public.is_event_owner(event_id));

-- Lectura Realtime limitada de live_program_state para pantallas y clientes autenticados del evento publicado
CREATE POLICY "live_program_state_display_select" ON public.live_program_state
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_id AND e.status IN ('published', 'live')
        )
    );

-- Realtime en live_program_state y live_commands
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'live_program_state'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.live_program_state;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'live_commands'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.live_commands;
    END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_scenes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_program_state TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.display_devices TO authenticated;
GRANT SELECT ON public.display_pairing_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_timelines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_timeline_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_commands TO authenticated;
GRANT SELECT ON public.live_audit_logs TO authenticated;
