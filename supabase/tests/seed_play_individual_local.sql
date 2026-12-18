\set ON_ERROR_STOP on
SELECT :'HOST' IN ('127.0.0.1', 'localhost', '::1') AND :'PORT' = '54322' AS play_local_connection \gset
\if :play_local_connection
\else
    DO $$ BEGIN RAISE EXCEPTION 'Connect to local Supabase on port 54322'; END $$;
\endif
BEGIN;

DO $$
DECLARE
    celebration_id uuid;
    owner uuid;
    test_slug constant text := 'play-ensayo';
BEGIN
    SELECT id INTO celebration_id FROM public.events WHERE slug = test_slug AND is_test_data;
    IF celebration_id IS NULL THEN
        SELECT id INTO owner FROM auth.users WHERE email = 'play-local-owner@example.test';
        IF owner IS NULL THEN
            INSERT INTO auth.users (id, email, email_confirmed_at, is_anonymous, raw_user_meta_data)
            VALUES (gen_random_uuid(), 'play-local-owner@example.test', now(), false, '{}'::jsonb)
            RETURNING id INTO owner;
        END IF;
        INSERT INTO public.events
            (owner_id, slug, title, status, published_config, published_version, is_test_data)
        VALUES (owner, test_slug, 'Una noche para recordar', 'published',
            '{"title":"Una noche para recordar","monogram":"AP"}', 1, true)
        RETURNING id INTO celebration_id;
    END IF;

    INSERT INTO public.play_individual_events (event_id, enabled, starts_at, trivia, dilemma, secret_phrase)
    SELECT celebration_id, true, clock_timestamp() - interval '1 minute',
        '[
          {"prompt":"¿Qué ciudad colombiana es conocida como la Ciudad de la Eterna Primavera?","options":["Medellín","Bogotá","Cartagena","Cali"],"correct":1},
          {"prompt":"¿Con qué ingrediente se prepara un pandebono tradicional?","options":["Harina de trigo","Almidón de yuca","Harina de avena","Harina de arroz"],"correct":2},
          {"prompt":"¿En qué ciudad se celebra la Feria de las Flores?","options":["Pereira","Ibagué","Medellín","Santa Marta"],"correct":3},
          {"prompt":"¿Qué instrumento marca el aire del vallenato tradicional?","options":["Trompeta","Flauta traversa","Violín","Acordeón"],"correct":4},
          {"prompt":"¿Cuál es el río que pasa por Honda, Tolima?","options":["Río Magdalena","Río Atrato","Río Sinú","Río Meta"],"correct":1},
          {"prompt":"¿Qué fruta se usa para preparar un jugo de lulo?","options":["Guayaba","Lulo","Maracuyá","Guanábana"],"correct":2},
          {"prompt":"¿De qué color es la franja superior de la bandera colombiana?","options":["Rojo","Azul","Amarillo","Verde"],"correct":3},
          {"prompt":"¿En cuál de estas ciudades se celebra un carnaval reconocido por la Unesco?","options":["Armenia","Villavicencio","Tunja","Barranquilla"],"correct":4},
          {"prompt":"¿Qué bebida acompaña tradicionalmente un desayuno santafereño?","options":["Chocolate caliente","Limonada de coco","Agua de panela fría","Jugo de naranja"],"correct":1},
          {"prompt":"¿Dónde se encuentra el valle de Cocora?","options":["En el Cauca","En el Quindío","En el Huila","En el Magdalena"],"correct":2}
        ]'::jsonb,
        '[
          {"prompt":"Para abrir la pista, ¿qué elegiría la anfitriona?","options":["Una salsa para invitar a bailar a todos","Una balada para cantar con las luces bajas"],"correct":1},
          {"prompt":"Si quedara un solo postre, ¿cuál guardaría para después?","options":["Una porción de torta de chocolate","Una oblea con arequipe"],"correct":2},
          {"prompt":"¿Qué recuerdo escogería de esta noche?","options":["Una foto espontánea con sus amigos","Un retrato posado al lado de la decoración"],"correct":1},
          {"prompt":"¿Qué plan elegiría para el día siguiente?","options":["Un paseo temprano por la montaña","Un desayuno largo sin afán"],"correct":2},
          {"prompt":"¿Con qué despediría la fiesta?","options":["Con una última canción para bailar juntos","Con un brindis tranquilo en la mesa"],"correct":1}
        ]'::jsonb,
        'Gracias por hacer de esta noche un recuerdo inolvidable'
    ON CONFLICT (event_id) DO NOTHING;
END;
$$;

COMMIT;
