-- ==============================================================================
-- AUREVIA - MIGRACIÓN 006 (FASE 2): MOTOR DE PLANTILLAS, VERSIONADO Y PUBLICACIÓN
-- ==============================================================================
-- Conserva todas las tablas y datos existentes de Fase 1.
-- Añade:
-- 1. Separación estricta entre borrador (draft_config) y versión publicada (published_config).
-- 2. Tabla de historial event_config_versions protegida con RLS por owner.
-- 3. RPCs seguras: save_event_draft, publish_event, unpublish_event, get_event_preview_for_owner.
-- 4. Ampliación de asset_kind en event_assets para fotografías de galería de invitación.
-- ==============================================================================

-- 1. Ampliar tabla events sin perder registros existentes
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS template_id TEXT NOT NULL DEFAULT 'luxury_classic'
    CHECK (template_id IN ('luxury_classic', 'royal_emerald', 'golden_night')),
ADD COLUMN IF NOT EXISTS draft_config JSONB NOT NULL DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS published_config JSONB,
ADD COLUMN IF NOT EXISTS published_version INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Ampliar asset_kind para incluir gallery_image en la invitación
ALTER TABLE public.event_assets
DROP CONSTRAINT IF EXISTS event_assets_asset_kind_check;

ALTER TABLE public.event_assets
ADD CONSTRAINT event_assets_asset_kind_check
CHECK (asset_kind IN ('hero_cover', 'couple_portrait', 'brand_logo', 'invitation_pdf', 'gallery_image'));

-- 2. Tabla de historial y versionado por evento
CREATE TABLE IF NOT EXISTS public.event_config_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('draft_save', 'publish', 'unpublish')),
    config_snapshot JSONB NOT NULL,
    created_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_event_config_versions_event
ON public.event_config_versions(event_id, version_number DESC);

ALTER TABLE public.event_config_versions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_config_versions FROM PUBLIC, anon;
GRANT SELECT, INSERT ON TABLE public.event_config_versions TO authenticated;

CREATE POLICY "event_versions_select_owner"
ON public.event_config_versions FOR SELECT
USING (public.is_event_owner(event_id));

CREATE POLICY "event_versions_insert_owner"
ON public.event_config_versions FOR INSERT
WITH CHECK (public.is_event_owner(event_id) AND created_by = auth.uid());

-- 3. RPC: Guardar borrador sin alterar la versión publicada en vivo
CREATE OR REPLACE FUNCTION public.save_event_draft(
    p_event_id UUID,
    p_metadata JSONB,
    p_draft_config JSONB,
    p_record_version BOOLEAN DEFAULT FALSE
)
RETURNS public.events AS $$
DECLARE
    v_updated public.events%ROWTYPE;
    v_next_ver INTEGER;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para editar este evento.';
    END IF;

    UPDATE public.events
    SET
        title = COALESCE(NULLIF(trim(p_metadata->>'title'), ''), title),
        subtitle = COALESCE(p_metadata->>'subtitle', subtitle),
        slug = COALESCE(NULLIF(lower(trim(p_metadata->>'slug')), ''), slug),
        event_type = COALESCE(NULLIF(p_metadata->>'event_type', ''), event_type),
        event_date = CASE
            WHEN p_metadata ? 'event_date' THEN NULLIF(p_metadata->>'event_date', '')::timestamptz
            ELSE event_date
        END,
        timezone = COALESCE(NULLIF(p_metadata->>'timezone', ''), timezone),
        venue_name = COALESCE(p_metadata->>'venue_name', venue_name),
        venue_address = COALESCE(p_metadata->>'venue_address', venue_address),
        maps_url = COALESCE(p_metadata->>'maps_url', maps_url),
        dress_code = COALESCE(p_metadata->>'dress_code', dress_code),
        template_id = COALESCE(NULLIF(p_metadata->>'template_id', ''), template_id),
        theme_config = COALESCE(p_metadata->'theme_config', theme_config),
        enabled_modules = COALESCE(p_metadata->'enabled_modules', enabled_modules),
        is_test_data = COALESCE((p_metadata->>'is_test_data')::boolean, is_test_data),
        draft_config = p_draft_config
    WHERE id = p_event_id
    RETURNING * INTO v_updated;

    IF p_record_version THEN
        SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_ver
        FROM public.event_config_versions
        WHERE event_id = p_event_id;

        INSERT INTO public.event_config_versions (event_id, version_number, action, config_snapshot, created_by)
        VALUES (p_event_id, v_next_ver, 'draft_save', p_draft_config, auth.uid());
    END IF;

    RETURN v_updated;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. RPC: Publicar invitación (congela snapshot draft_config -> published_config)
CREATE OR REPLACE FUNCTION public.publish_event(p_event_id UUID)
RETURNS public.events AS $$
DECLARE
    v_updated public.events%ROWTYPE;
    v_next_ver INTEGER;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para publicar este evento.';
    END IF;

    UPDATE public.events
    SET
        published_config = draft_config,
        published_version = published_version + 1,
        published_at = NOW(),
        status = CASE WHEN status = 'live' THEN 'live' ELSE 'published' END
    WHERE id = p_event_id
    RETURNING * INTO v_updated;

    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_ver
    FROM public.event_config_versions
    WHERE event_id = p_event_id;

    INSERT INTO public.event_config_versions (event_id, version_number, action, config_snapshot, created_by)
    VALUES (p_event_id, v_next_ver, 'publish', v_updated.published_config, auth.uid());

    RETURN v_updated;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. RPC: Despublicar invitación (pasa a draft sin borrar configuraciones)
CREATE OR REPLACE FUNCTION public.unpublish_event(p_event_id UUID)
RETURNS public.events AS $$
DECLARE
    v_updated public.events%ROWTYPE;
    v_next_ver INTEGER;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para despublicar este evento.';
    END IF;

    UPDATE public.events
    SET status = 'draft'
    WHERE id = p_event_id
    RETURNING * INTO v_updated;

    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_ver
    FROM public.event_config_versions
    WHERE event_id = p_event_id;

    INSERT INTO public.event_config_versions (event_id, version_number, action, config_snapshot, created_by)
    VALUES (p_event_id, v_next_ver, 'unpublish', v_updated.draft_config, auth.uid());

    RETURN v_updated;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 6. Actualizar duplicate_event para copiar también template_id y draft_config
CREATE OR REPLACE FUNCTION public.duplicate_event(
    p_source_event_id UUID,
    p_new_slug TEXT,
    p_new_title TEXT DEFAULT NULL
)
RETURNS public.events AS $$
DECLARE
    v_src public.events%ROWTYPE;
    v_clean_slug TEXT;
    v_new_event public.events%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_source_event_id) THEN
        RAISE EXCEPTION 'No tienes permisos para duplicar este evento.';
    END IF;

    v_clean_slug := lower(trim(p_new_slug));
    IF v_clean_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' OR length(v_clean_slug) < 3 THEN
        RAISE EXCEPTION 'El slug debe usar solo minúsculas, números y guiones (mínimo 3 caracteres).';
    END IF;

    IF EXISTS (SELECT 1 FROM public.events WHERE slug = v_clean_slug) THEN
        RAISE EXCEPTION 'El slug "%" ya se encuentra en uso por otro evento.', v_clean_slug;
    END IF;

    SELECT * INTO v_src FROM public.events WHERE id = p_source_event_id;

    INSERT INTO public.events (
        owner_id, slug, title, subtitle, event_type, status,
        event_date, timezone, venue_name, venue_address, maps_url,
        dress_code, template_id, theme_config, enabled_modules,
        draft_config, published_config, published_version, published_at,
        require_guest_pin, is_test_data
    ) VALUES (
        auth.uid(),
        v_clean_slug,
        COALESCE(NULLIF(trim(p_new_title), ''), v_src.title || ' (Copia)'),
        v_src.subtitle,
        v_src.event_type,
        'draft',
        v_src.event_date,
        v_src.timezone,
        v_src.venue_name,
        v_src.venue_address,
        v_src.maps_url,
        v_src.dress_code,
        v_src.template_id,
        v_src.theme_config,
        v_src.enabled_modules,
        v_src.draft_config,
        NULL,
        0,
        NULL,
        FALSE,
        v_src.is_test_data
    )
    RETURNING * INTO v_new_event;

    RETURN v_new_event;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 7. Actualizar validate_and_grant_guest_access (reemplazando firma para devolver published_config)
DROP FUNCTION IF EXISTS public.validate_and_grant_guest_access(TEXT, TEXT);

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
    template_id TEXT,
    theme_config JSONB,
    enabled_modules JSONB,
    published_config JSONB,
    published_version INTEGER,
    require_guest_pin BOOLEAN,
    access_granted BOOLEAN
) AS $$
#variable_conflict use_column
DECLARE
    v_event public.events%ROWTYPE;
    v_pin_hash TEXT;
    v_input_hash TEXT;
    v_effective_config JSONB;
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
                    v_event.template_id, v_event.theme_config, '{}'::jsonb,
                    NULL::jsonb, v_event.published_version, TRUE, FALSE;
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

    v_effective_config := COALESCE(v_event.published_config, v_event.draft_config);

    RETURN QUERY SELECT
        v_event.id, v_event.slug, v_event.title, v_event.subtitle,
        v_event.event_type, v_event.status, v_event.event_date, v_event.timezone,
        v_event.venue_name, v_event.venue_address, v_event.maps_url, v_event.dress_code,
        v_event.template_id, v_event.theme_config, v_event.enabled_modules,
        v_effective_config, v_event.published_version, v_event.require_guest_pin, TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- 8. RPC de Vista Previa Privada exclusiva para el propietario (lee draft_config incluso en estado draft)
CREATE OR REPLACE FUNCTION public.get_event_preview_for_owner(p_event_id UUID)
RETURNS public.events AS $$
DECLARE
    v_event public.events%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para acceder a la vista previa privada de este evento.';
    END IF;

    SELECT * INTO v_event FROM public.events WHERE id = p_event_id;
    RETURN v_event;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 9. Privilegios mínimos sobre nuevas funciones
REVOKE ALL ON FUNCTION public.save_event_draft(UUID, JSONB, JSONB, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_event_draft(UUID, JSONB, JSONB, BOOLEAN) TO authenticated;

REVOKE ALL ON FUNCTION public.publish_event(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_event(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.unpublish_event(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unpublish_event(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.validate_and_grant_guest_access(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_and_grant_guest_access(TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.get_event_preview_for_owner(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_event_preview_for_owner(UUID) TO authenticated;
