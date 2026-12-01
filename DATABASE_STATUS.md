# Estado de base de datos

## Revisión migración 027 · 2026-12-01

- `20261201000027_play_configuration_lock.sql` continúa pendiente exclusivamente en local. No se ejecutó en ningún proyecto remoto.
- No hay `psql`/`pg_isready` disponible ni instancia PostgreSQL local expuesta; no fue posible validar la migración en una base aislada ni ejecutar `supabase/tests/play_individual_awards.sql` en esta sesión.
- Script exacto para revisión/aplicación manual únicamente en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`): [20261201000027_play_configuration_lock.sql](supabase/migrations/20261201000027_play_configuration_lock.sql). Aplicarlo solo después de validar el destino y versión de esquema; no enviar a `aurevia-platform`.
- La compilación de frontend no sustituye la prueba SQL. No se afirma que la migración 027 esté validada o aplicada.

## Estado vigente — 2026-12-01

- Proyecto confirmado por RPC: `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`). Acceso libre en el ensayo. La configuración del motor está activa, con horario de cierre ya vencido al momento de la consulta.
- La invitación publicada tiene `enabled_modules.games=false` y no contiene `published_config.playV2`; ambos son campos heredados. El RPC de Play Individual devuelve el estado oficial habilitado. No modificar esos campos manualmente como sustituto del motor.
- La migración `20261201000026_play_invitation_schedule.sql` está aplicada solo en `aurevia-dev` según el registro anterior.
- Nueva migración local pendiente: `20261201000027_play_configuration_lock.sql`. Bloquea en servidor todos los cambios competitivos/contenido después del inicio, incluyendo activar/desactivar y premio. Prueba añadida a `supabase/tests/play_individual_awards.sql`.
- No se aplicó la 027 ni se escribieron cambios de configuración remotos en esta fase. La suite SQL 027 no corrió: PostgreSQL local requiere contraseña que no está disponible para esta sesión. Nunca usar `aurevia-platform`.

## Invitación de ensayo — verificación actual

- RPC público en destino explícito `qyjiqluwzhkyiwvfwepe`: `require_guest_pin=false`, `status=published`, plantilla `luxury_classic`.
- `enabled_modules.games=false` y `published_config.playV2` ausente, pero `play_individual_invitation_status` devuelve `enabled=true`. No se modificó la base ni se aplicaron migraciones en esta verificación.
- El horario del motor tiene inicio `2026-12-01 07:18 UTC` y cierre `2026-12-01 11:18 UTC`; al consultarlo estaba cerrado. No ajusté la programación.
- La lectura no llamó `play_individual_join`; no creó progreso Play ni puntajes. El RPC de invitación empleado por el acceso libre sí usa la sesión anónima normal de invitados.

## Invitación de ensayo — 2026-12-01

- El administrador desactivó manualmente el PIN de la invitación de ensayo en aurevia-dev; su apertura libre quedó confirmada visualmente. El ajuste usa events.require_guest_pin y el RPC propietario existente; no se cambiaron RLS ni Storage.
- Sin otra escritura remota en esta fase. La migración 027 queda solo local y pendiente de aplicación autorizada.
- Se conservan las fotos privadas. El estado del RPC de disponibilidad fue verificado en aurevia-dev; el administrador comprobó visualmente la invitación.

## Play en invitación · migración 026

- Local: `supabase/migrations/20261201000026_play_invitation_schedule.sql` agrega una proyección pública de programación, condicionada al acceso vigente a la invitación, y bloquea `play_individual_join` antes de `starts_at` y desde `closes_at`.
- Remoto: la 026 se aplicó posteriormente solo a aurevia-dev (qyjiqluwzhkyiwvfwepe). La 027 no se ha aplicado. Nunca ejecutar sobre producción.

## 2026-12-01 · Identidad administrativa de desarrollo

- Confirmado por API oficial el destino `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`, `us-east-1`). La cuenta Auth `braiiner429@gmail.com` está presente y su perfil `public.profiles.role` es `superadmin`. No se modificaron otras cuentas ni políticas RLS.
- Se solicitó la recuperación por el flujo oficial con retorno permitido a `http://localhost:5174/admin/login?recovery=1`. La contraseña se establece mediante sesión autenticada y no se generó ni almacenó en archivos. Pendiente que el usuario abra el enlace.
- Como `anon`, la lectura de `profiles` y `events` respondió HTTP 401. No se ejecutaron migraciones ni se modificó `aurevia-platform`.
- Verificación puntual posterior: Auth mantiene `email_confirmed_at`, proveedor `email` y perfil `superadmin`; `password_changed_at` y `last_sign_in_at` están vacíos. URI permitida `http://localhost:5174/**` cubre el callback. Un nuevo `recover` recibió HTTP 429 (`over_email_send_rate_limit`), límite actual documentado por Supabase de dos correos por hora con SMTP integrado. Usar el enlace previo o esperar a que se libere la cuota; no se cambió SMTP ni se solicitó servicio externo.
- Diagnóstico y recuperación local: el enlace del buzón redirigió `error_code=otp_expired`. Se agregó el callback exacto `http://localhost:5174/admin/login?recovery=1` a Auth de desarrollo y se generó un link por `auth/v1/admin/generate_link`, validando host y redirect sin imprimir el token. Se consumió mediante puente efímero en loopback, sin guardar credenciales. Chrome abrió `/admin` con el perfil autorizado. Falta que el usuario fije la contraseña y verificar después el inicio por contraseña.
- Se corrigió el cuerpo REST de `generate_link`: `redirect_to` va en la raíz, no anidado bajo `options`. Host y callback exactos se validaron antes de usar el link. No se alteraron contraseñas ni hashes desde SQL.

## Play Individual · Migraciones 024 y 025

- Aplicadas con destino explícito y plan verificado en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`). Agregan configuración y revisión de contenido, inscripción por invitación, resultado de premiación y ensayos con PIN. La configuración competitiva se bloquea al inicio.
- Una invitación activa admite una inscripción por grupo y celebración. Cualquier invitado puede jugar con su nombre. Solo las partidas con los cuatro juegos y una invitación válida entran al sorteo. El desempate usa aleatoriedad del servidor y persiste una fila por evento. No se usa el tiempo de finalización.
- `pg_cron` ejecuta el cierre cada minuto, aunque Live esté apagado. La consulta de resultados también finaliza un cierre vencido. Se comprobó una ejecución exitosa del trabajo. `supabase/tests/play_individual_awards.sql` prueba datos sintéticos y revierte su transacción.

## Play Individual · Migraciones 022 y 023

- Aplicadas únicamente a `aurevia-dev` con referencia explícita y verificación previa del plan. La 022 registra participantes por nombre, enlaza fotos con el almacenamiento existente y valida la frase en servidor. La 023 usa identificadores opacos para las palabras y guarda referencias que permiten descargar fotos originales para el collage.
- Ensayo sintético principal `play-ensayo`. La puntuación interna comprobada fue 4.000 al completar los cuatro juegos y 2.000 para el participante que completó los cuestionarios. Las pruebas rechazaron fotos ajenas, reuso de una foto en otro reto, respuestas sin registro y acceso a fotos privadas de otro participante.
- Una sesión anónima y la clave por evento previenen duplicados dentro de la misma partida. El nombre y el navegador no acreditan una persona única. No hay premiación activa. La elegibilidad para futuros premios debe requerir una invitación individual verificada y una participación única por esa invitación.

## Registro anterior

- Migraciones locales 001–020. Play clásico usa 010–012, Photo Live se amplía en 018, Social entra en 019 y 020 contiene cambios previos locales de cliente y operador.
- `supabase/local_only/20261128000019_aurevia_play_v2.sql` es una referencia del diseño sincronizado. Comparte el sufijo 019 con Social y define `play_v2_sessions`, también presente en 020.
- `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`, Free, `us-east-1`) tiene las 21 migraciones versionadas aplicadas y registradas. El CLI apuntó explícitamente a esa referencia. Los buckets `aurevia-private` y `aurevia-memories` se verificaron como privados. La celebración sintética es `play-individual-local`.
- La 021 incorpora la disponibilidad de Play y reutiliza `has_event_guest_access`. Leer progreso o guardar respuestas exige acceso al evento y un usuario Auth con correo confirmado. La sesión anónima permite descubrir Play desde la invitación. En desarrollo se configuraron Auth por correo y anónimo, y las redirecciones para PC y LAN.
- Las 21 migraciones ejecutaron en PostgreSQL 19 desechable con contratos mínimos de Auth, Storage y Realtime. Las pruebas del motor y de acceso con el RPC de invitación real pasaron. El motor recuperó una respuesta desde una segunda conexión. El CLI de Supabase local quedó bloqueado por falta de Docker o Podman. Auth por correo, PostgREST y Storage de Supabase siguen pendientes de validación integral.
- En producción quedan por verificar de forma autorizada el historial, la 020 y los RPC de Play Auto ausentes de las migraciones versionadas. Esta fase trabajó remotamente solo en desarrollo.
- El proveedor de correo incluido en Free limita los envíos a miembros del equipo y no admite personalizar plantillas. Play usa el enlace estándar con PKCE y acepta códigos cuando la plantilla los incluye. Se probaron dos cuentas sintéticas mediante OTP generado por la API de administración, sin envío por correo. Faltan permisos de edición, ensayo reiniciable por evento, fotos, mensaje y premiación.
