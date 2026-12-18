# Aurevia Play individual

## Consolidación funcional — 2026-12-01

Esta sección reemplaza los hitos históricos que aún aparezcan como pendientes en el registro inferior.

- **Fuente oficial:** `play_individual_events` y sus RPC. `events.enabled_modules.games` y `published_config.playV2` son compatibilidad antigua; no deben activar o desactivar Play Individual.
- **Invitación:** consulta `play_individual_invitation_status`; disabled devuelve `null`, y los estados habilitado son `scheduled`, `available` y `finished`. El administrador confirmó visualmente la integración del teaser.
- **Admin:** `PlayAdminSettings` conserva activación, inicio, premiación opcional, premio, permiso del cliente y ensayo. El editor de preguntas se retiró de Studio.
- **Cliente:** `PlayContentEditor` es el editor real de Trivia, Dilema y frase; cuatro momentos usa misiones predeterminadas. El sandbox de demostración antiguo queda aislado.
- **Inicio seguro:** la tarjeta y TV usan lectura/autorización de invitación, sin crear participantes Play. El participante solo crea identidad Play tras aceptar jugar cuando el RPC indica disponible. Live inicia su cliente Play de solo lectura después del inicio.
- **Premiación:** el servidor calcula resultados y persiste un ganador empatado de forma atómica. Solo completados con token individual válido reclaman elegibilidad; una invitación familiar permite una reclamación. Anonimato de navegador no equivale a persona única.
- **Live:** `PlayAutomaticLive` rota bienvenida/QR, media aprobada Social, dedicatorias aprobadas, resumen, ranking, premiación y agradecimiento; lee los módulos existentes.
- **Pruebas conocidas:** builds y pruebas SQL anteriores aprobaron. Se añadió una aserción para evitar cambios de activación/premio/permisos después de iniciar. PostgreSQL local no estuvo disponible esta sesión por falta de contraseña; la migración 027 no se aplicó a remoto.
- **Pendientes:** aplicar 027 en `aurevia-dev` cuando el propietario lo autorice; correr la suite de migración 027 en una base local desechable; verificar ensayo/premiación en entorno físico; actualizar fechas del ensayo si se necesita estado Próximamente. No modificar producción.
- Entrega de acabado visual: [TASK_HANDOFF.md](TASK_HANDOFF.md).

## Auditoría local

- React/Vite contiene Play clásico (`src/features/play`, migraciones 010–012), Play V2 (`src/features/play-v2`, almacenamiento local y control sincronizado) y Play Auto (editor de cliente, configuración de administrador y ensayo visual). El piloto usa las rutas demo y el flujo V2. El ensayo rápido actual simula escenas localmente sin aceptar respuestas.
- Play Auto llama `get_admin_play_auto_setup` y `set_admin_play_auto_setup`, ausentes de las migraciones versionadas. Su existencia remota requiere comprobación. La migración 020 agrega permisos de cliente y RPC de operador sobre un esquema V2 que también aparece en `supabase/local_only`. No aplicar automáticamente ese esquema de referencia.
- Git contiene cambios previos en auth, router, demo, Play V2, Social y tipos, además de archivos sin seguimiento. Se preservan en la rama de trabajo y en respaldo local.
- Social (019) y Photo Live (018) conservan carga, moderación y galería. Antes de integrar fotos se debe comprobar el vínculo entre cada foto, evento y autor, y distinguir aprobación pública de finalización del juego.
- Invitaciones y Studio aportan identidad visual. El nuevo flujo aprovechará sus datos públicos y componentes, manteniendo los contratos de publicación, RSVP y galería.

## Arquitectura y fases

1. Motor PostgreSQL aditivo por evento y usuario de Supabase Auth. RPC de lectura y guardado para Trivia y Dilema, bloqueo secuencial, respuestas privadas y puntuación calculada en servidor. Los resultados quedan ocultos en esta fase. Pruebas en base desechable.
2. Integrar entrada por invitación o QR, identidad Auth y recuperación entre dispositivos. Una identidad recuperable requiere vincular la sesión a un método de acceso o a una invitación validada. Integrar administrador y Mi celebración usando permisos existentes y configuración congelada al inicio. Ensayo en un entorno de participación independiente, reiniciable por el administrador.
3. Completar fotos con referencias verificadas al almacenamiento existente y collage, y resolver la frase con validación de orden. Cuatro juegos de hasta 1.000 puntos, elegibilidad por finalización y sorteo transaccional persistente entre empatados. Definir política de participación desde QR público antes de habilitar premiación.
4. Integrar TV 16:9 con rotación automática y proyecciones autorizadas. Reutilizar tema de invitación y transiciones con movimiento reducido. Sustituir entradas antiguas después de verificar la paridad requerida.

La fase 1 termina al desbloquear Cuatro momentos. La habilitación de juegos, el contenido, el progreso y los resultados nuevos residen en PostgreSQL. La clave de identidad es el usuario autenticado y el evento. Ninguna ruta se cambia hasta disponer de enrolamiento y recuperación probados.
