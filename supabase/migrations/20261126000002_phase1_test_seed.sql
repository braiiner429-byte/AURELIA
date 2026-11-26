-- ==============================================================================
-- AUREVIA - MIGRACIÓN 002 (FASE 1): DATOS DE PRUEBA CLARAMENTE IDENTIFICADOS
-- ==============================================================================
-- NOTA: Todos los registros generados por esta función llevan is_test_data = TRUE
-- y prefijo [TEST] / test-* para distinguirse de eventos reales de producción.
-- No se crean usuarios falsos ni contraseñas hardcodeadas.
-- Uso tras registrar tu usuario en Auth:
--   SELECT public.seed_aurevia_test_events(id) FROM auth.users WHERE email = 'tu-correo@ejemplo.com';
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.seed_aurevia_test_events(p_owner_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_inserted INTEGER := 0;
BEGIN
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
