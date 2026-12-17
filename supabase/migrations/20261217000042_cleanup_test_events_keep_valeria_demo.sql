-- Limpieza total de eventos de prueba en Supabase:
-- 1) Elimina todos los eventos anteriores de prueba (asd, el cachon, MARIA JOSE, [TEST], etc.)
--    conservando únicamente la demo oficial editable `boda-valeria-alejandro`.
-- 2) Si `boda-valeria-alejandro` aún no existe en `public.events`, la crea publicada y lista para editar desde `/admin`.

DELETE FROM public.events
WHERE slug <> 'boda-valeria-alejandro';

DO $$
DECLARE
  v_owner_id uuid;
BEGIN
  SELECT id
  INTO v_owner_id
  FROM public.profiles
  WHERE role = 'admin'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_owner_id IS NULL THEN
    SELECT id INTO v_owner_id FROM auth.users ORDER BY created_at ASC LIMIT 1;
  END IF;

  IF v_owner_id IS NOT NULL THEN
    INSERT INTO public.events (
      owner_id,
      slug,
      title,
      subtitle,
      event_type,
      status,
      event_date,
      timezone,
      venue_name,
      venue_address,
      dress_code,
      is_test_data,
      enabled_modules
    )
    VALUES (
      v_owner_id,
      'boda-valeria-alejandro',
      'Valeria & Alejandro',
      'Nuestra Boda',
      'wedding',
      'published',
      (now() + interval '45 days'),
      'America/Bogota',
      'Hacienda San Gabriel',
      'Km 5 Vía Campestre, Medellín',
      'Etiqueta Formal',
      false,
      jsonb_build_object(
        'rsvp', true,
        'tables', true,
        'gallery', true,
        'guestbook', true,
        'big_screen', true,
        'games', true
      )
    )
    ON CONFLICT (slug) DO UPDATE
    SET
      is_test_data = false,
      status = 'published',
      updated_at = now();
  END IF;
END $$;
