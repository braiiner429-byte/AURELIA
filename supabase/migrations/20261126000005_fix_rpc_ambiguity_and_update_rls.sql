-- ==============================================================================
-- AUREVIA - MIGRACIÓN 005 (FASE 1): CORRECCIÓN DE AMBIGÜEDAD EN RPC Y POLÍTICA UPDATE
-- ==============================================================================

-- 1. Corregir ambigüedad de variable PL/pgSQL 'event_id' en validate_and_grant_guest_access
CREATE OR REPLACE FUNCTION public.validate_and_grant_guest_access(
    p_slug TEXT,
    p_pin TEXT DEFAULT NULL
)
RETURNS TABLE (
    event_id UUID,
    slug TEXT,
    title TEXT,
    subtitle TEXT,
    event_type TEXT,
    status TEXT,
    event_date TIMESTAMPTZ,
    timezone TEXT,
    venue_name TEXT,
    venue_address TEXT,
    maps_url TEXT,
    dress_code TEXT,
    theme_config JSONB,
    enabled_modules JSONB,
    require_guest_pin BOOLEAN,
    access_granted BOOLEAN
) AS $$
#variable_conflict use_column
DECLARE
    v_event public.events%ROWTYPE;
    v_pin_hash TEXT;
    v_input_hash TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Se requiere una sesión autenticada (o anónima) para validar acceso al evento.';
    END IF;

    SELECT * INTO v_event
    FROM public.events e
    WHERE e.slug = lower(trim(p_slug))
      AND e.status IN ('published', 'live');

    IF NOT FOUND THEN
        RETURN;
    END IF;

    IF v_event.require_guest_pin THEN
        SELECT ess.access_pin_hash INTO v_pin_hash
        FROM public.event_security_settings ess
        WHERE ess.event_id = v_event.id;

        IF v_pin_hash IS NOT NULL THEN
            IF p_pin IS NULL OR length(trim(p_pin)) = 0 THEN
                RETURN QUERY SELECT
                    v_event.id, v_event.slug, v_event.title, v_event.subtitle,
                    v_event.event_type, v_event.status, v_event.event_date, v_event.timezone,
                    ''::TEXT, ''::TEXT, ''::TEXT, ''::TEXT,
                    v_event.theme_config, '{}'::jsonb, TRUE, FALSE;
                RETURN;
            END IF;

            v_input_hash := encode(extensions.digest(trim(p_pin), 'sha256'), 'hex');
            IF v_input_hash <> v_pin_hash THEN
                RAISE EXCEPTION 'PIN de acceso incorrecto.';
            END IF;
        END IF;
    END IF;

    INSERT INTO public.event_guest_access AS ega (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    RETURN QUERY SELECT
        v_event.id, v_event.slug, v_event.title, v_event.subtitle,
        v_event.event_type, v_event.status, v_event.event_date, v_event.timezone,
        v_event.venue_name, v_event.venue_address, v_event.maps_url, v_event.dress_code,
        v_event.theme_config, v_event.enabled_modules, v_event.require_guest_pin, TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

REVOKE ALL ON FUNCTION public.validate_and_grant_guest_access(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_and_grant_guest_access(TEXT, TEXT) TO authenticated;

-- 2. Reemplazar subconsulta de owner_id en UPDATE RLS por trigger explícito seguro
CREATE OR REPLACE FUNCTION public.prevent_event_owner_change()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id AND NOT public.is_superadmin() AND auth.role() <> 'service_role' THEN
        RAISE EXCEPTION 'No está permitido transferir la propiedad de un evento desde esta operación.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_event_owner_change ON public.events;
CREATE TRIGGER trg_prevent_event_owner_change
BEFORE UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.prevent_event_owner_change();

DROP POLICY IF EXISTS "events_update_owner_only" ON public.events;
CREATE POLICY "events_update_owner_only"
ON public.events FOR UPDATE
USING (public.is_event_owner(id))
WITH CHECK (public.is_event_owner(id));
