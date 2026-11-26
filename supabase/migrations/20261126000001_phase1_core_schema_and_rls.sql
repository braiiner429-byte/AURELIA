-- ==============================================================================
-- AUREVIA - MIGRACIÓN 001 (FASE 1): ESQUEMA CORE MULTI-EVENTO, RLS Y STORAGE PRIVADO
-- ==============================================================================
-- Principios de seguridad aplicados desde la primera migración:
-- 1. Aislamiento estricto por evento (event_id) y propietario (owner_id).
-- 2. RLS habilitado en el 100% de las tablas sin excepciones.
-- 3. Autenticación anónima validada mediante RPC server-side (event_guest_access).
-- 4. Almacenamiento privado (public = false) servido mediante URLs firmadas.
-- 5. Secretos (PIN de acceso) aislados en tabla privada solo accesible por el dueño.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. UTILIDADES GENERALES
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 2. TABLA: profiles (Perfiles de Organizadores, Superadmins e Invitados Anónimos)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'organizer' CHECK (role IN ('superadmin', 'organizer', 'guest')),
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger automático al crearse un usuario en Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    v_is_anon BOOLEAN;
BEGIN
    v_is_anon := COALESCE(NEW.is_anonymous, FALSE);
    INSERT INTO public.profiles (id, email, full_name, role, is_anonymous)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        CASE WHEN v_is_anon THEN 'guest' ELSE 'organizer' END,
        v_is_anon
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Evitar que un usuario escale su propio rol desde el cliente
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role AND auth.role() <> 'service_role' THEN
        RAISE EXCEPTION 'No está permitido modificar el rol directamente desde el cliente.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_role_escalation
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ------------------------------------------------------------------------------
-- 3. TABLA: events (Núcleo Multi-Evento con UUID, Slug, Estado, Propietario, Tema)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE CHECK (
        slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND length(slug) BETWEEN 3 AND 80
    ),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 140),
    subtitle TEXT NOT NULL DEFAULT '',
    event_type TEXT NOT NULL DEFAULT 'wedding' CHECK (
        event_type IN ('wedding', 'quinceanera', 'birthday_vip', 'corporate', 'other')
    ),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (
        status IN ('draft', 'published', 'live', 'archived')
    ),
    event_date TIMESTAMPTZ,
    timezone TEXT NOT NULL DEFAULT 'America/Bogota',
    venue_name TEXT NOT NULL DEFAULT '',
    venue_address TEXT NOT NULL DEFAULT '',
    maps_url TEXT NOT NULL DEFAULT '',
    dress_code TEXT NOT NULL DEFAULT '',
    theme_config JSONB NOT NULL DEFAULT '{
        "preset": "aurevia_emerald",
        "primaryColor": "#14261F",
        "accentColor": "#C5A059",
        "backgroundColor": "#FAF7F2",
        "textColor": "#1F2421",
        "fontHeading": "Cormorant Garamond",
        "fontBody": "Montserrat"
    }'::jsonb,
    enabled_modules JSONB NOT NULL DEFAULT '{
        "rsvp": true,
        "tables": true,
        "gallery": true,
        "guestbook": true,
        "big_screen": false,
        "games": false
    }'::jsonb,
    require_guest_pin BOOLEAN NOT NULL DEFAULT FALSE,
    is_test_data BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_owner_id ON public.events(owner_id);
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events(slug);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);

CREATE TRIGGER trg_events_updated_at
BEFORE UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. TABLA: event_security_settings (PIN opcional aislado solo para propietarios)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_security_settings (
    event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    access_pin_hash TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_event_security_updated_at
BEFORE UPDATE ON public.event_security_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 5. TABLA: event_guest_access (Sesiones Anónimas Validadas por Evento)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_guest_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_guest_access_event_user ON public.event_guest_access(event_id, user_id);

-- ------------------------------------------------------------------------------
-- 6. TABLA: event_assets (Metadatos de Archivos Privados del Evento en Storage)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL UNIQUE,
    asset_kind TEXT NOT NULL CHECK (
        asset_kind IN ('hero_cover', 'couple_portrait', 'brand_logo', 'invitation_pdf')
    ),
    mime_type TEXT NOT NULL CHECK (
        mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
    ),
    file_size BIGINT NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_assets_event ON public.event_assets(event_id);

-- ------------------------------------------------------------------------------
-- 7. FUNCIONES DE SEGURIDAD Y VALIDACIÓN SERVER-SIDE (RLS HELPERS & RPCS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'superadmin' AND is_anonymous = FALSE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_organizer()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND role IN ('organizer', 'superadmin')
          AND is_anonymous = FALSE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_event_owner(p_event_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN public.is_superadmin() OR EXISTS (
        SELECT 1 FROM public.events
        WHERE id = p_event_id AND owner_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.has_event_guest_access(p_event_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN EXISTS (
        SELECT 1
        FROM public.event_guest_access ega
        JOIN public.events e ON e.id = ega.event_id
        WHERE ega.event_id = p_event_id
          AND ega.user_id = auth.uid()
          AND e.status IN ('published', 'live')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- RPC: Configurar o limpiar PIN de acceso desde el administrador (hash SHA-256 en servidor)
CREATE OR REPLACE FUNCTION public.set_event_access_pin(p_event_id UUID, p_plain_pin TEXT DEFAULT NULL)
RETURNS VOID AS $$
DECLARE
    v_clean_pin TEXT;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para configurar la seguridad de este evento.';
    END IF;

    v_clean_pin := NULLIF(trim(COALESCE(p_plain_pin, '')), '');
    IF v_clean_pin IS NULL THEN
        UPDATE public.events SET require_guest_pin = FALSE WHERE id = p_event_id;
        DELETE FROM public.event_security_settings WHERE event_id = p_event_id;
    ELSE
        IF length(v_clean_pin) < 4 OR length(v_clean_pin) > 12 THEN
            RAISE EXCEPTION 'El PIN de acceso debe tener entre 4 y 12 caracteres.';
        END IF;
        UPDATE public.events SET require_guest_pin = TRUE WHERE id = p_event_id;
        INSERT INTO public.event_security_settings (event_id, access_pin_hash)
        VALUES (p_event_id, encode(extensions.digest(v_clean_pin, 'sha256'), 'hex'))
        ON CONFLICT (event_id) DO UPDATE SET
            access_pin_hash = EXCLUDED.access_pin_hash,
            updated_at = NOW();
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- RPC: Validar acceso de invitado (incluye usuarios anónimos de Supabase Auth)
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
DECLARE
    v_event public.events%ROWTYPE;
    v_pin_hash TEXT;
    v_input_hash TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Se requiere una sesión autenticada (o anónima) para validar acceso al evento.';
    END IF;

    SELECT * INTO v_event
    FROM public.events
    WHERE events.slug = lower(trim(p_slug))
      AND events.status IN ('published', 'live');

    IF NOT FOUND THEN
        RETURN;
    END IF;

    IF v_event.require_guest_pin THEN
        SELECT ess.access_pin_hash INTO v_pin_hash
        FROM public.event_security_settings ess
        WHERE ess.event_id = v_event.id;

        IF v_pin_hash IS NOT NULL THEN
            IF p_pin IS NULL OR length(trim(p_pin)) = 0 THEN
                -- Devolver metadatos básicos indicando que falta PIN (sin otorgar acceso)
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

    INSERT INTO public.event_guest_access (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    RETURN QUERY SELECT
        v_event.id, v_event.slug, v_event.title, v_event.subtitle,
        v_event.event_type, v_event.status, v_event.event_date, v_event.timezone,
        v_event.venue_name, v_event.venue_address, v_event.maps_url, v_event.dress_code,
        v_event.theme_config, v_event.enabled_modules, v_event.require_guest_pin, TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- RPC: Duplicación segura de eventos en servidor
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
        dress_code, theme_config, enabled_modules, require_guest_pin, is_test_data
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
        v_src.theme_config,
        v_src.enabled_modules,
        FALSE,
        v_src.is_test_data
    )
    RETURNING * INTO v_new_event;

    RETURN v_new_event;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 8. HABILITACIÓN DE ROW LEVEL SECURITY (RLS) Y POLÍTICAS POR TABLA
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_security_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_guest_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_assets ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS: profiles
CREATE POLICY "profiles_select_own_or_superadmin"
ON public.profiles FOR SELECT
USING (id = auth.uid() OR public.is_superadmin());

CREATE POLICY "profiles_update_own"
ON public.profiles FOR UPDATE
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- POLÍTICAS: events (Aislamiento estricto por propietario y acceso validado)
CREATE POLICY "events_select_owner_or_validated_guest"
ON public.events FOR SELECT
USING (
    public.is_event_owner(id) OR
    public.has_event_guest_access(id)
);

CREATE POLICY "events_insert_organizer_only"
ON public.events FOR INSERT
WITH CHECK (
    public.is_organizer() AND
    owner_id = auth.uid()
);

CREATE POLICY "events_update_owner_only"
ON public.events FOR UPDATE
USING (public.is_event_owner(id))
WITH CHECK (
    public.is_event_owner(id) AND
    owner_id = (SELECT e.owner_id FROM public.events e WHERE e.id = id)
);

CREATE POLICY "events_delete_owner_only"
ON public.events FOR DELETE
USING (public.is_event_owner(id));

-- POLÍTICAS: event_security_settings (Solo propietario)
CREATE POLICY "security_settings_owner_all"
ON public.event_security_settings FOR ALL
USING (public.is_event_owner(event_id))
WITH CHECK (public.is_event_owner(event_id));

-- POLÍTICAS: event_guest_access (Inserción controlada exclusivamente por RPC SECURITY DEFINER)
CREATE POLICY "guest_access_select_own_or_owner"
ON public.event_guest_access FOR SELECT
USING (user_id = auth.uid() OR public.is_event_owner(event_id));

CREATE POLICY "guest_access_delete_owner"
ON public.event_guest_access FOR DELETE
USING (public.is_event_owner(event_id));

-- POLÍTICAS: event_assets
CREATE POLICY "event_assets_select_owner_or_guest"
ON public.event_assets FOR SELECT
USING (
    public.is_event_owner(event_id) OR
    public.has_event_guest_access(event_id)
);

CREATE POLICY "event_assets_insert_owner_only"
ON public.event_assets FOR INSERT
WITH CHECK (
    public.is_event_owner(event_id) AND
    uploaded_by = auth.uid()
);

CREATE POLICY "event_assets_delete_owner_only"
ON public.event_assets FOR DELETE
USING (public.is_event_owner(event_id));

-- ------------------------------------------------------------------------------
-- 9. STORAGE PRIVADO: BUCKET 'aurevia-private' Y POLÍTICAS POR EVENTO
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'aurevia-private',
    'aurevia-private',
    FALSE,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE SET
    public = FALSE,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[];

-- Helper seguro para extraer UUID del prefijo <event_id>/...
CREATE OR REPLACE FUNCTION public.storage_event_id_from_path(p_name TEXT)
RETURNS UUID AS $$
DECLARE
    v_prefix TEXT;
BEGIN
    v_prefix := split_part(p_name, '/', 1);
    IF v_prefix ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
        RETURN v_prefix::uuid;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE POLICY "storage_aurevia_select_signed_owner_or_guest"
ON storage.objects FOR SELECT
USING (
    bucket_id = 'aurevia-private' AND
    (
        public.is_event_owner(public.storage_event_id_from_path(name)) OR
        public.has_event_guest_access(public.storage_event_id_from_path(name))
    )
);

CREATE POLICY "storage_aurevia_insert_owner_only"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'aurevia-private' AND
    public.is_event_owner(public.storage_event_id_from_path(name))
);

CREATE POLICY "storage_aurevia_update_owner_only"
ON storage.objects FOR UPDATE
USING (
    bucket_id = 'aurevia-private' AND
    public.is_event_owner(public.storage_event_id_from_path(name))
);

CREATE POLICY "storage_aurevia_delete_owner_only"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'aurevia-private' AND
    public.is_event_owner(public.storage_event_id_from_path(name))
);
