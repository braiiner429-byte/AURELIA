-- ==============================================================================
-- AUREVIA - MIGRACIÓN 003 (FASE 1): PRIVILEGIOS MÍNIMOS (GRANTS) PARA ROLE AUTHENTICATED
-- ==============================================================================
-- Al aplicar migraciones con el rol temporal de Supabase CLI, las tablas nuevas
-- no heredan automáticamente GRANTS para 'authenticated'. Esta migración otorga
-- exclusivamente los privilegios mínimos necesarios (el control por fila sigue
-- protegido por RLS) y revoca todo acceso directo de 'anon' y 'PUBLIC'.
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;

-- 1. Revocar acceso público/anon directo a tablas y funciones administrativas
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.events FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.event_security_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.event_guest_access FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.event_assets FROM PUBLIC, anon;

-- 2. Otorgar privilegios mínimos al rol 'authenticated' (acotados por políticas RLS)
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.events TO authenticated;
GRANT SELECT, DELETE ON TABLE public.event_guest_access TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.event_assets TO authenticated;

-- 3. Endurecer seed_aurevia_test_events para impedir suplantación de owner_id desde cliente
CREATE OR REPLACE FUNCTION public.seed_aurevia_test_events(p_owner_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_inserted INTEGER := 0;
BEGIN
    IF auth.uid() IS NOT NULL AND p_owner_id <> auth.uid() AND NOT public.is_superadmin() THEN
        RAISE EXCEPTION 'No autorizado para generar eventos de prueba para otro usuario.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_owner_id) THEN
        RAISE EXCEPTION 'El usuario propietario % no existe en auth.users.', p_owner_id;
    END IF;

    INSERT INTO public.events (
        owner_id, slug, title, subtitle, event_type, status,
        event_date, timezone, venue_name, venue_address, maps_url, dress_code,
        theme_config, enabled_modules, is_test_data
    ) VALUES
    (
        p_owner_id,
        'test-boda-valeria-alejandro',
        '[TEST] Boda Valeria & Alejandro',
        'Edición Editorial Marfil & Esmeralda',
        'wedding',
        'published',
        '2026-12-19 22:00:00+00',
        'America/Bogota',
        '[TEST] Hacienda San Gabriel',
        'Km 5 Vía Campestre (Datos de Prueba)',
        'https://maps.google.com',
        'Etiqueta Formal · Blanco y verde esmeralda reservados',
        '{"preset":"aurevia_emerald","primaryColor":"#14261F","accentColor":"#C5A059","backgroundColor":"#FAF7F2","textColor":"#1F2421","fontHeading":"Cormorant Garamond","fontBody":"Montserrat"}'::jsonb,
        '{"rsvp":true,"tables":true,"gallery":true,"guestbook":true,"big_screen":true,"games":true}'::jsonb,
        TRUE
    ),
    (
        p_owner_id,
        'test-xv-valentina-luxury',
        '[TEST] Mis XV Años Valentina',
        'Edición Noche Dorada (Borrador de Prueba)',
        'quinceanera',
        'draft',
        '2027-02-14 01:00:00+00',
        'America/Bogota',
        '[TEST] Palacio Imperial',
        'Salón Principal (Datos de Prueba)',
        'https://maps.google.com',
        'Gala Juvenil Elegante',
        '{"preset":"aurevia_champagne","primaryColor":"#1F2421","accentColor":"#C5A059","backgroundColor":"#FAF7F2","textColor":"#1F2421","fontHeading":"Cinzel","fontBody":"Montserrat"}'::jsonb,
        '{"rsvp":true,"tables":true,"gallery":true,"guestbook":true,"big_screen":false,"games":true}'::jsonb,
        TRUE
    )
    ON CONFLICT (slug) DO NOTHING;

    GET DIAGNOSTICS v_inserted = ROW_COUNT;
    RETURN v_inserted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Privilegios explícitos de ejecución sobre RPCs solo para usuarios autenticados (o anónimos validados)
REVOKE ALL ON FUNCTION public.validate_and_grant_guest_access(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_and_grant_guest_access(TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.duplicate_event(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.duplicate_event(UUID, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.set_event_access_pin(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_event_access_pin(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.seed_aurevia_test_events(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seed_aurevia_test_events(UUID) TO authenticated;
