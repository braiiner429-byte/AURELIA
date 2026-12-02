-- Aurevia Demo 30 · instalación de datos TEST sin borrar/actualizar eventos.
-- Destino previsto EXCLUSIVO: aurevia-dev · qyjiqluwzhkyiwvfwepe.
-- Abra SQL Editor dentro de ese proyecto y ejecute primero 00_VALIDAR.sql.
-- No crea participantes, respuestas, puntuaciones, fotos aprobadas ni tokens.
-- Invitados: filas derivadas del fixture supabase/fixtures/valeria_alejandro_30_invitados.csv.
-- Si cualquier guardia falla, la transacción debe cerrarse con ROLLBACK; no reintentar
-- sobre otro proyecto. Ejecución idempotente para el slug reservado de este demo.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

DO $guard$
DECLARE
  v_superadmins integer;
BEGIN
  IF to_regclass('public.events') IS NULL OR to_regclass('public.profiles') IS NULL
     OR to_regclass('public.invitation_groups') IS NULL OR to_regclass('public.guests') IS NULL
     OR to_regclass('public.event_tables') IS NULL OR to_regclass('public.table_assignments') IS NULL
     OR to_regclass('public.event_media_settings') IS NULL OR to_regclass('public.play_individual_events') IS NULL
     OR to_regclass('public.live_program_state') IS NULL OR to_regclass('public.live_timelines') IS NULL THEN
    RAISE EXCEPTION 'Faltan tablas requeridas. Revise 00_VALIDAR.sql; no se escribió ningún dato.';
  END IF;
  IF to_regclass('supabase_migrations.schema_migrations') IS NULL THEN
    RAISE EXCEPTION 'No existe el historial estándar de migraciones. Detenido para evitar escritura parcial.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name='live_program_state' AND column_name='automation_config')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name='media' AND column_name='allow_big_screen') THEN
    RAISE EXCEPTION 'Live/Fotografías requieren migraciones 030–032 instaladas. No se escribió ningún dato.';
  END IF;
  IF to_regprocedure('public.play_individual_configure(text,boolean,timestamp with time zone,timestamp with time zone,text,boolean)') IS NULL
     OR to_regprocedure('public.play_individual_save_settings(text,jsonb,jsonb,text,bigint)') IS NULL
     OR to_regprocedure('public.play_individual_save_answer(uuid,integer,integer,integer)') IS NULL
     OR to_regprocedure('public.play_individual_finalize(uuid,boolean)') IS NULL
     OR to_regprocedure('public.get_big_screen_state(text,text)') IS NULL
     OR to_regprocedure('public.list_approved_gallery_media(text,uuid,boolean,integer,integer)') IS NULL THEN
    RAISE EXCEPTION 'Faltan RPC oficiales de Play o Live. No se escribió ningún dato.';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public'
        AND c.relname IN ('events','invitation_groups','guests','event_tables',
          'event_media_settings','media','messages','play_individual_events',
          'play_individual_participants','play_individual_answers','play_individual_moments',
          'play_individual_awards','live_program_state')
        AND c.relrowsecurity IS NOT TRUE) THEN
    RAISE EXCEPTION 'RLS no está activa en todas las tablas sensibles; no se escribió ningún dato.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.events WHERE slug='valeria-alejandro-demo-30' AND is_test_data IS NOT TRUE) THEN
    RAISE EXCEPTION 'El slug reservado ya pertenece a un evento no TEST. No se modificó.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.events WHERE id='d30a0000-2026-4a30-8e30-000000000030'::uuid
      AND slug<>'valeria-alejandro-demo-30') THEN
    RAISE EXCEPTION 'El UUID reservado ya pertenece a otra celebración. No se modificó.';
  END IF;
  SELECT count(*) INTO v_superadmins FROM public.profiles p
    JOIN auth.users u ON u.id=p.id
    WHERE p.role='superadmin' AND u.is_anonymous IS NOT TRUE;
  IF v_superadmins <> 1 THEN
    RAISE EXCEPTION 'Se requiere exactamente una cuenta superadmin para asignar propiedad; encontradas: %.',v_superadmins;
  END IF;
END;
$guard$;

DO $create$
DECLARE
  v_owner uuid;
  v_event uuid;
  v_config jsonb;
BEGIN
  SELECT p.id INTO STRICT v_owner FROM public.profiles p
    JOIN auth.users u ON u.id=p.id
    WHERE p.role='superadmin' AND u.is_anonymous IS NOT TRUE;

  v_config := jsonb_build_object(
    'templateId','royal_emerald','honorees','Valeria & Alejandro',
    'title','Valeria & Alejandro','subtitle','Una celebración para recordar',
    'description','Boda de demostración Aurevia · 30 invitados · datos TEST',
    'eventType','wedding','eventDate',to_char(clock_timestamp(),'YYYY-MM-DD"T"HH24:MI:SSOF'),
    'timezone','America/Bogota','monogram','V&A',
    'heroPhotoPath','/images/editorial/demo-wedding-cover.jpg','logoPath',NULL,
    'theme',jsonb_build_object('primaryColor','#14261F','secondaryColor','#FAF7F2',
      'accentColor','#C5A059','backgroundColor','#FAF7F2','surfaceColor','#FFFFFF',
      'textColor','#1F2421','fontHeading','Cormorant Garamond','fontBody','Montserrat'),
    'location',jsonb_build_object('venueName','Hacienda de demostración Aurevia',
      'address','Bogotá · ubicación de prueba','googleMapsUrl','','wazeUrl',''),
    'dressCode',jsonb_build_object('title','Etiqueta formal','description','Demostración TEST','paletteNotes',''),
    'giftInfo',jsonb_build_object('title','Mesa de regalos','description','','note',''),
    'schedule',jsonb_build_array(
      jsonb_build_object('id','demo-1','time','17:00','title','Recepción','description','Bienvenida'),
      jsonb_build_object('id','demo-2','time','18:00','title','Ceremonia','description','Inicio de la celebración'),
      jsonb_build_object('id','demo-3','time','20:00','title','Cena y celebración','description',''),
      jsonb_build_object('id','demo-4','time','22:00','title','Cierre y agradecimiento','description','')),
    'customMessages',jsonb_build_object('welcomeTitle','Valeria & Alejandro',
      'welcomeBody','Gracias por acompañarnos en esta celebración de prueba.',
      'footerNote','Con cariño, Valeria & Alejandro'),
    'galleryPhotos','[]'::jsonb,'animationStyle','subtle_fade',
    'sections',jsonb_build_array(
      jsonb_build_object('id','cover','enabled',true),jsonb_build_object('id','countdown','enabled',true),
      jsonb_build_object('id','message','enabled',true),jsonb_build_object('id','location','enabled',true),
      jsonb_build_object('id','schedule','enabled',true),jsonb_build_object('id','dress_code','enabled',true),
      jsonb_build_object('id','gift_info','enabled',true),jsonb_build_object('id','gallery','enabled',true),
      jsonb_build_object('id','rsvp','enabled',true),jsonb_build_object('id','footer','enabled',true)),
    'stylePresetId','royal_emerald','identity',jsonb_build_object(),
    'motion',jsonb_build_object(),'audio',jsonb_build_object(),
    'sectionOverrides',jsonb_build_object(),'linkSettings',jsonb_build_object());

  INSERT INTO public.events(id,owner_id,slug,title,subtitle,event_type,status,event_date,timezone,
      venue_name,venue_address,dress_code,template_id,theme_config,enabled_modules,
      require_guest_pin,is_test_data,draft_config)
  VALUES('d30a0000-2026-4a30-8e30-000000000030'::uuid,v_owner,'valeria-alejandro-demo-30','Valeria & Alejandro',
      'Una celebración para recordar · DEMOSTRACIÓN TEST','wedding','draft',
      clock_timestamp(),'America/Bogota','Hacienda de demostración Aurevia',
      'Bogotá · ubicación de prueba','Etiqueta formal · evento de demostración',
      'royal_emerald',v_config->'theme',
      '{"rsvp":true,"tables":true,"gallery":true,"guestbook":true,"big_screen":true,"games":true}'::jsonb,
      false,true,v_config)
  ON CONFLICT(slug) DO NOTHING;

  SELECT id,owner_id INTO STRICT v_event,v_owner FROM public.events
    WHERE slug='valeria-alejandro-demo-30' AND is_test_data IS TRUE
      AND title='Valeria & Alejandro' FOR UPDATE;
  IF v_owner <> (SELECT p.id FROM public.profiles p JOIN auth.users u ON u.id=p.id
                 WHERE p.role='superadmin' AND u.is_anonymous IS NOT TRUE) THEN
    RAISE EXCEPTION 'El evento TEST existente pertenece a otro propietario; no se modificó.';
  END IF;

  -- Cinco mesas y 30 grupos individuales: corresponde al CSV existente.
  INSERT INTO public.event_tables(event_id,table_number,table_name,capacity,notes)
  SELECT v_event,n,'Mesa '||n,6,'[TEST] Seis invitados sintéticos'
  FROM generate_series(1,5) AS gs(n)
  ON CONFLICT(event_id,table_number) DO NOTHING;

  INSERT INTO public.invitation_groups(event_id,group_name,group_type,category_label,
      authorized_quota,is_test_data)
  SELECT v_event,'[TEST] Mesa '||((n-1)/6+1)||' · Invitado '||lpad(n::text,2,'0'),
      'individual','[TEST] Mesa '||((n-1)/6+1),1,true
  FROM generate_series(1,30) AS gs(n)
  WHERE NOT EXISTS (SELECT 1 FROM public.invitation_groups g WHERE g.event_id=v_event
    AND g.group_name='[TEST] Mesa '||((n-1)/6+1)||' · Invitado '||lpad(n::text,2,'0'));

  INSERT INTO public.guests(event_id,group_id,full_name,normalized_name,role_in_group,attendance_status)
  SELECT v_event,g.id,'Invitado TEST '||lpad(n::text,2,'0'),
      lower('invitado test '||lpad(n::text,2,'0')),'primary','pending'
  FROM generate_series(1,30) AS gs(n)
  JOIN public.invitation_groups g ON g.event_id=v_event
    AND g.group_name='[TEST] Mesa '||((n-1)/6+1)||' · Invitado '||lpad(n::text,2,'0')
  ON CONFLICT(event_id,group_id,normalized_name) DO NOTHING;

  INSERT INTO public.table_assignments(event_id,table_id,guest_id)
  SELECT v_event,t.id,gst.id
  FROM public.guests gst
  JOIN public.invitation_groups grp ON grp.id=gst.group_id
  JOIN public.event_tables t ON t.event_id=v_event
    AND t.table_number=((substring(grp.category_label from '[0-9]+'))::integer)
  WHERE gst.event_id=v_event AND gst.full_name LIKE 'Invitado TEST %'
  ON CONFLICT(guest_id) DO NOTHING;

  INSERT INTO public.event_media_settings(event_id,gallery_enabled,guestbook_enabled,
      moderation_required,max_photos_per_participant,qr_mode)
  VALUES(v_event,true,true,true,15,'general')
  ON CONFLICT(event_id) DO NOTHING;

  -- Configuración de prueba validada por el trigger oficial de opciones; no crea
  -- sesiones, participantes, puntuaciones, autorización de premio ni medios.
  INSERT INTO public.play_individual_events(event_id,enabled,starts_at,closes_at,
      secret_phrase,prize,client_editing,content_ready,trivia,dilemma)
  VALUES(v_event,true,clock_timestamp()-interval '1 minute',clock_timestamp()+interval '5 hours',
      'Gracias por celebrar con nosotros','[TEST] Obsequio simbólico de demostración',true,true,
      (SELECT jsonb_agg(jsonb_build_object('prompt',q.prompt,'options',q.options,'correct',q.correct) ORDER BY q.n)
       FROM (VALUES
        (1,'¿Cuál es nuestro plan ideal para un domingo?',jsonb_build_array('Desayuno en familia','Maratón de películas','Paseo al aire libre','Cocinar juntos'),1),
        (2,'¿Qué postre compartiríamos felices?',jsonb_build_array('Torta de chocolate','Helado','Flan','Fruta fresca'),1),
        (3,'¿Qué destino nos gustaría conocer?',jsonb_build_array('Cartagena','París','Tokio','Salento'),1),
        (4,'¿Qué canción nos pone a bailar?',jsonb_build_array('Una salsa clásica','Pop latino','Vallenato','Un bolero'),2),
        (5,'¿Cómo preferimos celebrar una fecha especial?',jsonb_build_array('Una cena tranquila','Un viaje corto','Una reunión con amigos','Una tarde en casa'),3),
        (6,'¿Qué palabra describe mejor nuestra relación?',jsonb_build_array('Compañerismo','Aventura','Paciencia','Risas'),1),
        (7,'¿Qué bebida elegiríamos para brindar?',jsonb_build_array('Limonada','Café','Chocolate','Jugo natural'),1),
        (8,'¿Qué actividad disfrutamos juntos?',jsonb_build_array('Caminar','Cocinar','Ver una película','Conversar'),4),
        (9,'¿Qué recuerdo nos hace sonreír?',jsonb_build_array('Nuestro primer viaje','Una cena especial','Una tarde lluviosa','Una sorpresa'),1),
        (10,'¿Qué deseo nos acompaña hoy?',jsonb_build_array('Seguir creciendo juntos','Viajar más','Reír cada día','Compartir con quienes queremos'),4)
       ) q(n,prompt,options,correct)),
      (SELECT jsonb_agg(jsonb_build_object('prompt',q.prompt,'options',q.options,'correct',q.correct) ORDER BY q.n)
       FROM (VALUES
        (1,'¿Plan perfecto para celebrar?',jsonb_build_array('Una cena íntima','Una fiesta con todos'),2),
        (2,'¿Qué elegiríamos para viajar?',jsonb_build_array('Montaña y naturaleza','Playa y atardecer'),1),
        (3,'¿Cómo empezar el día libre?',jsonb_build_array('Desayuno largo','Salir de aventura'),1),
        (4,'¿Qué recuerdo guardaríamos?',jsonb_build_array('Una foto espontánea','Una carta escrita a mano'),2),
        (5,'¿Cómo cerrar esta celebración?',jsonb_build_array('Bailando hasta tarde','Un brindis con la familia'),1)
       ) q(n,prompt,options,correct)))
  ON CONFLICT(event_id) DO NOTHING;

  INSERT INTO public.live_timelines(event_id,mode,status)
  VALUES(v_event,'automatic','idle')
  ON CONFLICT(event_id) DO NOTHING;
  INSERT INTO public.live_program_state(event_id,is_rehearsal_mode,is_black_screen,
      audio_muted,automation_config)
  VALUES(v_event,false,false,true,
    '{"startsAt":null,"endsAt":null,"pace":"equilibrado","content":{"photos":true,"dedications":true,"qr":true,"playResults":true}}'::jsonb)
  ON CONFLICT(event_id) DO NOTHING;

  RAISE NOTICE 'Demo TEST preparado. Event ID: %, slug: valeria-alejandro-demo-30. No se crearon tokens, sesiones Play, fotos ni resultados.',v_event;
END;
$create$;

COMMIT;
