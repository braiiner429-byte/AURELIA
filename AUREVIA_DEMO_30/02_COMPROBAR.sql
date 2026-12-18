-- Aurevia Demo 30 · comprobación de solo lectura, termina en ROLLBACK.
BEGIN TRANSACTION READ ONLY;

SELECT e.id,e.slug,e.title,e.is_test_data,e.status,e.template_id,
       e.enabled_modules,e.require_guest_pin,
       (SELECT count(*) FROM public.invitation_groups g WHERE g.event_id=e.id AND g.is_test_data) AS grupos,
       (SELECT count(*) FROM public.guests gst WHERE gst.event_id=e.id AND gst.full_name LIKE 'Invitado TEST %') AS invitados,
       (SELECT count(*) FROM public.event_tables t WHERE t.event_id=e.id) AS mesas,
       (SELECT count(*) FROM public.table_assignments a WHERE a.event_id=e.id) AS asignaciones,
       (SELECT p.enabled FROM public.play_individual_events p WHERE p.event_id=e.id) AS play_activo,
       (SELECT jsonb_array_length(p.trivia) FROM public.play_individual_events p WHERE p.event_id=e.id) AS preguntas_trivia,
       (SELECT jsonb_array_length(p.dilemma) FROM public.play_individual_events p WHERE p.event_id=e.id) AS dilemas,
       (SELECT p.content_ready FROM public.play_individual_events p WHERE p.event_id=e.id) AS contenido_play_listo,
       (SELECT count(*) FROM public.play_individual_participants pp WHERE pp.event_id=e.id) AS participantes_play,
       (SELECT count(*) FROM public.play_individual_answers pa WHERE pa.event_id=e.id) AS respuestas_play,
       (SELECT count(*) FROM public.media m WHERE m.event_id=e.id
          AND m.moderation_status='approved' AND m.consent_accepted AND m.allow_big_screen) AS fotos_social_autorizadas,
       (SELECT count(*) FROM public.messages msg WHERE msg.event_id=e.id
          AND msg.moderation_status='approved' AND msg.consent_accepted) AS dedicatorias_autorizadas,
       EXISTS(SELECT 1 FROM public.event_media_settings s WHERE s.event_id=e.id
          AND s.gallery_enabled AND s.guestbook_enabled AND s.moderation_required) AS social_configurado,
       EXISTS(SELECT 1 FROM public.live_timelines l WHERE l.event_id=e.id AND l.mode='automatic') AS live_automatico,
       EXISTS(SELECT 1 FROM public.live_program_state l WHERE l.event_id=e.id
          AND l.automation_config->>'pace'='equilibrado') AS live_configurado
FROM public.events e
WHERE e.slug='valeria-alejandro-demo-30' AND e.is_test_data IS TRUE;

SELECT p.display_name,p.game,public.play_individual_score(p.event_id,p.user_id) AS puntaje_oficial_servidor
FROM public.play_individual_participants p
JOIN public.events e ON e.id=p.event_id
WHERE e.slug='valeria-alejandro-demo-30'
ORDER BY p.display_name;

-- Huérfanos o inconsistencias; cada consulta debe arrojar cero filas.
SELECT 'asignaciones_cruzadas' AS incidencia,a.guest_id
FROM public.table_assignments a
JOIN public.event_tables t ON t.id=a.table_id
WHERE a.event_id<>t.event_id
UNION ALL
SELECT 'invitado_sin_mesa',gst.id
FROM public.guests gst
WHERE gst.event_id=(SELECT id FROM public.events WHERE slug='valeria-alejandro-demo-30')
  AND gst.full_name LIKE 'Invitado TEST %'
  AND NOT EXISTS(SELECT 1 FROM public.table_assignments a WHERE a.guest_id=gst.id);

ROLLBACK;
