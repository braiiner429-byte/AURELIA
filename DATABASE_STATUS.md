# Estado de base de datos

## Actualización de lanzamiento en producción · 2026-12-02

- **Respaldo previo verificado (`aurevia-platform` · `xaqlpbtobdnqpooostfd`):** `%LOCALAPPDATA%\Aurevia\Respaldos\20261202-postgresql-prod\` (`aurevia-platform.dump`, `aurevia-platform-schema.sql`, `inventario-restauracion.txt`, `SHA256.txt` verificado; Storage en `20261202-storage\xaqlpbtobdnqpooostfd` con 73 objetos).
- **Prueba de restauración aislada y conciliación:** `aurevia-platform.dump` se restauró en PostgreSQL 19 local aislado (`10` eventos, `8` invitados) y se validó la aplicación limpia de todas las migraciones `020–036` sin pérdida de datos.
- **Aplicación oficial en `aurevia-platform` (`xaqlpbtobdnqpooostfd`):** ejecutado `npx supabase db push --remote --yes` con éxito (`001–036` completas y registradas). `commercial_packages` verificado vía REST en `50000` (`essential`), `80000` (`memories`), `130000` (`experience`).

## Comparación de lanzamiento · 2026-12-02

Consultas de solo lectura con referencias explícitas. El vínculo local de la CLI apunta a `aurevia-platform`.

| Comprobación | aurevia-dev `qyjiqluwzhkyiwvfwepe` | aurevia-platform `xaqlpbtobdnqpooostfd` |
| --- | --- | --- |
| Historial registrado | 001–026 | 001–019 |
| Play Individual | RPC presentes, incluido el pase de ensayo | RPC ausentes |
| RSVP sencillo | RPC de envío presente y RLS activa en identidades | RPC y tabla de identidades ausentes |
| Live automático | `automation_config` presente | `automation_config` ausente |
| Cotizador | $49.900 / $119.900 / $199.900 | $49.900 / $119.900 / $199.900 |
| Storage | `aurevia-private` y `aurevia-memories` privados | Los mismos dos buckets privados |
| RLS en tablas revisadas | Activa en eventos, invitados, RSVP, medios y marcos | Activa en las mismas tablas |

Los RPC `get_big_screen_state`, `list_approved_gallery_media` y `get_client_celebration_portal` existen en ambos destinos con cuerpos y grants distintos. Los objetos de 027–033 detectados en desarrollo requieren conciliación contra sus definiciones locales. En producción, la presencia del RPC del portal con un historial hasta 019 exige revisar el esquema y las políticas de 020 antes de decidir qué aplicar. Pasar una prueba con PostgreSQL vacío no valida ese historial.

En desarrollo se confirmó el privilegio `INSERT` de `authenticated` sobre `photo_frames`. Ese resultado aislado no verifica el conjunto de derechos y políticas de 035. El único recorrido con escrituras alojadas fue el ensayo sintético de Play sobre `play-ensayo` en desarrollo. Aprobó cuatro juegos y cinco cargas, después de copiar los objetos preexistentes de Storage.

La 036 prepara el ajuste de los precios oficiales. Supabase reportó lista vacía de respaldos físicos y PITR deshabilitado en ambos proyectos. La lectura del catálogo y los metadatos de los buckets no constituye respaldo de datos.

## Revisión migración 027 · 2026-12-01

- `20261201000027_play_configuration_lock.sql` continúa pendiente exclusivamente en local. No se ejecutó en ningún proyecto remoto.
- No hay `psql`/`pg_isready` disponible ni instancia PostgreSQL local expuesta; no fue posible validar la migración en una base aislada ni ejecutar `supabase/tests/play_individual_awards.sql` en esta sesión.
- Script exacto para revisión/aplicación manual únicamente en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`): [20261201000027_play_configuration_lock.sql](supabase/migrations/20261201000027_play_configuration_lock.sql). Aplicarlo solo después de validar el destino y versión de esquema; no enviar a `aurevia-platform`.
- La compilación de frontend no sustituye la prueba SQL. No se afirma que la migración 027 esté validada o aplicada.

## Bloqueo de carga inicial en eventos TEST · migración 028

- Causa reproducible en el SQL de 024: `play_individual_save_settings` solo actualiza cuando `starts_at > clock_timestamp()`. Un TEST no preparado con inicio vencido afecta cero filas y lanza SQLSTATE `55000`, mensaje `La partida inició o alguien guardó otra versión`. La respuesta HTTP original de la instancia no se pudo capturar en esta sesión; el servidor local de Vite está detenido y el puente CUA no está disponible.
- `20261201000028_play_test_content_seed.sql` permite únicamente al superadmin completar una sola vez el contenido de un evento `is_test_data`, con horario vencido, todavía no preparado y sin participantes, respuestas, fotos ni premio. No cambia inicio, activación, premio ni permisos; instala/actualiza el trigger de bloqueo para conservar la misma excepción estrecha si 027 aún no está aplicada.
- Para ejecutar manualmente solo en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`), validar primero el encabezado del SQL Editor y ejecutar el contenido completo de la migración 028. Después ejecutar `supabase/tests/play_test_content_seed.sql`: debe retornar `OK: guardado inicial de TEST vencido, 10/5 contenidos y ensayo inmediato; todo se revierte.` La prueba usa un perfil superadmin y termina en `ROLLBACK`.
- Ningún SQL remoto se ejecutó. La migración 027 sigue pendiente y debe validarse/aplicarse antes que 028 mediante el procedimiento aprobado; 028 es la corrección para guardar contenido inicial aunque el horario de prueba ya pasó.

## Acceso sin PIN duplicado y pases de ensayo · migración 029

- `20261201000029_play_rehearsal_and_guest_access.sql` conserva la validación del PIN y hace que `validate_and_grant_guest_access` reutilice únicamente una fila `event_guest_access` ya concedida al mismo usuario.
- Añade handoff aleatorio de 256 bits, de un solo uso y cinco minutos, emitido solo después de que el usuario haga clic en «Comenzar mi experiencia» con acceso ya validado y Play disponible. RLS está habilitada y la tabla no admite acceso directo. El cliente Play canjea el pase para su propia sesión aislada.
- El pase `play_pass` usa los tokens revocables existentes de invitación y solo se acepta para un ensayo `is_test_data` activo, publicado y dentro de sus cuatro horas. No sustituye PIN en eventos reales. Studio deja de mostrar el PIN; el pase se agrega también al enlace de pantalla/QR de ensayo.
- La prueba `supabase/tests/play_rehearsal_access.sql` (rollback) comprueba PIN validado una vez, handoff único, token temporal de TEST y guardado de la primera respuesta en el evento de ensayo, sin tocar la celebración origen.
- Orden de aplicación manual en el SQL Editor confirmado para `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`): validar/aplicar 027, luego 028 y 029; correr pruebas 027, `play_test_content_seed.sql` y `play_rehearsal_access.sql`. Ninguna se ejecutó remotamente en esta sesión.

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

## 2026-12-01 · Migración local pendiente para Live

- `20261201000030_live_screen_photo_consent.sql`: actualiza el RPC existente `public.list_approved_gallery_media` con `moderation_status`, `consent_accepted` y `allow_big_screen` en cada item. Mantiene firma, retorno JSONB, `SECURITY DEFINER`, autenticación requerida y grants anteriores. Valida las tablas `media`, `events`, `event_media_settings`, `event_tables` y columnas previas a reemplazar función.
- Dependencia funcional: el cliente filtra y firma solo las filas aprobadas, consentidas y autorizadas para exhibición. Si la migración no está instalada, el cliente no proyecta fotos de Social (fail closed).
- Estado: versionada localmente; aplicación en `aurevia-dev` pendiente. No se aplicó en remoto ni se tocó producción.

## Migraciones locales de Aurevia Live

- `20261201000030_live_screen_photo_consent.sql`: extiende el RPC lector de galería con indicadores de consentimiento y autorización; la documentación previa la marca pendiente en `aurevia-dev`.
- `20261201000031_live_legacy_screen_module_gate.sql`: local, pendiente. Reemplaza `get_big_screen_state` para bloquear Live apagado y respetar los toggles de Social, consentimiento y autorización en pantalla. Valida dependencias y usa `CREATE OR REPLACE` para conservar grants.
- No se consultó ni modificó producción; no se ejecutaron migraciones remotas en esta fase.

- `20261201000032_live_automatic_configuration.sql`: local, pendiente. Agrega `automation_config JSONB` a `live_program_state`, reutilizando la fila existente y sus políticas owner-only; no crea tablas ni cambia grants/RLS. Dependencias: migración 013 (tabla) y columnas existentes de eventos. La RPC existente serializa el estado, por lo que el campo queda disponible al instalarla.

## Paquete de demo TEST · 2026-12-01

No se aplicó SQL remoto. `AUREVIA_DEMO_30/00_VALIDAR.sql` consulta versiones y estructuras; `01_CREAR_DEMO.sql` aborta antes de escribir si faltan columnas/RPC de Social y Live Auto o si RLS no está activa. Requiere `media.allow_big_screen`, `live_program_state.automation_config`, `get_big_screen_state` y `list_approved_gallery_media`; revisar con 00 en aurevia-dev antes de usar 01. Migraciones 030–032 siguen documentadas localmente como pendientes de verificación/aplicación en el proyecto.
## Scripts manuales Live 030–032 · 2026-12-01

La carpeta `AUREVIA_DEMO_30` ahora contiene verificador estructural independiente del ledger, validación transaccional con ROLLBACK e instalación atómica en orden 030, 031, 032. La 030 reemplaza el RPC existente `list_approved_gallery_media(text, uuid, boolean, integer, integer)`; la 031 reemplaza `get_big_screen_state(text, text)`; la 032 añade `live_program_state.automation_config JSONB NOT NULL` con default. El instalador no escribe a mano en `supabase_migrations.schema_migrations`. Ningún SQL remoto fue ejecutado; la referencia objetivo sigue siendo aurevia-dev (`qyjiqluwzhkyiwvfwepe`).

## Migración local pendiente · Aurevia Guest Simple 033

- Archivo: `supabase/migrations/20261201000033_guest_simple_rsvp.sql`.
- Reutiliza `invitation_groups`, `guests` y `rsvp_responses`; añade `simple_rsvp_identities` (RLS activa, lectura directa revocada) y RPCs `get_simple_guest_rsvp`, `submit_simple_guest_rsvp`, `admin_correct_simple_guest_rsvp`.
- Envío exige Auth, `has_event_guest_access`, evento publicado, RSVP activo, modo simple publicado, consentimiento, fecha válida, límite de acompañantes y cupo configurado. Idempotencia por `(event_id,user_id)` y bloqueo transaccional. El gate actual puede crear sesión anónima al abrir; la tabla de identidad/RSVP solo se escribe al enviar.
- RPCs concedidas solo a `authenticated`; tabla sin acceso directo para `anon`/`authenticated`. Corrección requiere `is_event_owner` (superadmin). No modifica filas/eventos existentes.
- No aplicada ni probada en PostgreSQL remoto. Paquete con validación `ROLLBACK`, instalación y comprobación en `AUREVIA_SQL_PENDIENTE_GUEST/`. Ejecutar exclusivamente en aurevia-dev tras verificar la referencia del proyecto.
