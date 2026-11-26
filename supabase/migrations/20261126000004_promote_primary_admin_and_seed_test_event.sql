-- ==============================================================================
-- AUREVIA - MIGRACIÓN 004 (FASE 1): PROMOCIÓN DE ADMIN PRINCIPAL Y EVENTO TEST
-- ==============================================================================
-- Idempotente y segura: si el usuario braiiner429@gmail.com existe en auth.users,
-- garantiza su perfil superadmin y crea el evento de prueba test-boda-valeria-alejandro
-- sin duplicar registros existentes.
-- ==============================================================================

DO $$
DECLARE
    v_admin_id UUID;
BEGIN
    SELECT id INTO v_admin_id
    FROM auth.users
    WHERE email = 'braiiner429@gmail.com'
    LIMIT 1;

    IF v_admin_id IS NOT NULL THEN
        INSERT INTO public.profiles (id, email, full_name, role, is_anonymous)
        VALUES (v_admin_id, 'braiiner429@gmail.com', 'Administrador AUREVIA', 'superadmin', FALSE)
        ON CONFLICT (id) DO UPDATE SET
            email = EXCLUDED.email,
            role = 'superadmin',
            is_anonymous = FALSE,
            updated_at = NOW();

        PERFORM public.seed_aurevia_test_events(v_admin_id);
    END IF;
END $$;
