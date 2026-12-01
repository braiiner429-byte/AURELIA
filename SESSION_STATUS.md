# Estado de sesión

## Continuación · integración visual de Aurevia Play

- Los seis cambios de Gemini se encontraron como modificaciones locales desde `e87fb7f`, inicialmente en `feat/aurevia-play-visual`; ambas ramas partían del mismo checkpoint. Se conservaron sus estilos, transiciones y componentes.
- La revisión detectó y corrigió una regresión en `PlayAutomaticLive`: ahora valida la invitación y consulta el estado público con el cliente general; solo crea/usa sesión Play y lee resumen después de habilitarse el juego. El QR se oculta si Play está deshabilitado. No se altera `joinPlay` ni el flujo de respuestas.
- `npm.cmd run build`: TypeScript y Vite aprobados. `git diff --check`: pendiente de repetición antes del checkpoint. PostgreSQL/`psql` no están disponibles, por lo que no se ejecutó la suite de la migración 027.
- `aurevia-dev` se fija por código en modo `aurevia-dev` al proyecto `qyjiqluwzhkyiwvfwepe`; la clave pública solo se toma de `.env.aurevia-dev.local` y no se imprime. Vite inició en `http://localhost:5174` y LAN `http://192.168.80.28:5174`.
- El puente CUA no está disponible; no se afirma inspección visual automatizada. Las rutas de invitación, juego y Live devolvieron HTTP 200 por localhost y LAN. El recorrido autenticado completo y los cuatro estados no se repitieron: requieren configuración y sesión de ensayo válidas en desarrollo. No se reiniciaron ni modificaron datos remotos.
- Checkpoint `956357f` (`Integrate Aurevia Play visual refinement`) integrado por fast-forward en `feat/aurevia-play-individual`. Se excluye y conserva `src/types/database.types.ts.bak` preexistente.

## Estado consolidado de Aurevia Play — 2026-12-01

El administrador confirmó visualmente que el teaser de Play ya aparece en la invitación.

- Play Individual usa el estado del motor servidor; `enabled_modules.games` y `playV2` quedan como datos heredados y dejan de gobernar la activación.
- Studio concentra la activación, horario, premiación, autorización del cliente y ensayo. Se retiró el editor de contenido de la vista del administrador; el cliente usa `PlayContentEditor`.
- Live valida primero con la sesión general de invitado. Solo crea/usa sesión de Play para consultar resultados cuando el estado servidor es disponible o finalizado. La tarjeta y el estado programado hacen lecturas sin `joinPlay`.
- El backend ya calcula y persiste cierre/sorteo y limita premios a participantes completos con token individual de invitación. Invitación familiar = una reclamación; el navegador anónimo no acredita persona única.
- Añadí migración local 027 para que ningún cambio de activación, horario, premio, permiso o contenido sea posible después del inicio. Incluye prueba SQL en `play_individual_awards.sql`; no apliqué SQL remoto.
- `npm.cmd run build`: TypeScript y Vite aprobaron. PostgreSQL local no aceptó conexión sin contraseña, así que la nueva prueba SQL quedó sin ejecutar. No se repitieron suites ya aprobadas.
- Vite local se sirve con `npm.cmd run dev:aurevia-dev`; PC: [invitación de ensayo](http://localhost:5174/e/ensayo-play-5dd96223946cd28f), LAN: [misma invitación](http://192.168.80.28:5174/e/ensayo-play-5dd96223946cd28f). El modo actual del ensayo puede estar finalizado si la hora ya cerró.
- Próximo paso: autorización para aplicar `20261201000027_play_configuration_lock.sql` solo en `aurevia-dev`; preparar la suite SQL en PostgreSQL desechable. No se tocó `aurevia-platform` ni Netlify.
- Para Gemini: ver [TASK_HANDOFF.md](TASK_HANDOFF.md). Se creó un checkpoint Git local, sin publicar.

> Los bloques históricos que siguen conservan contexto; para el estado vigente prevalece esta sección.

## Corrección de visibilidad de Play en invitación — 2026-12-01

- Verificado por RPC en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`): invitación publicada, libre de PIN, plantilla `luxury_classic`; `enabled_modules.games=false` y `published_config.playV2` ausente. Aun así, el RPC oficial individual devuelve Play habilitado. La programación está cerrada desde `2026-12-01 11:18 UTC`.
- Corregí el filtro: la invitación consulta el estado oficial al tener acceso autorizado; el JSON legado `games/playV2` ya no oculta la experiencia individual. El componente reserva ese flag únicamente para previews de Studio.
- El teaser consulta solo el RPC de estado; no ejecuta `play_individual_join` ni genera progreso/identidad Play. La consulta de invitación sí usa el flujo anónimo normal de acceso, separado del motor de Play.
- `npm.cmd run build`: TypeScript y Vite aprobaron; advertencia existente de bundles grandes. No pude usar el navegador automatizado porque su puente nativo no estaba disponible. La URL del servidor responde por separado, pendiente comprobación visual tras reiniciar/actualizar la app.
- Importante: la base informa Play **finalizado**; el componente muestra los cuatro bloques con estado finalizado. Para expectativa “Próximamente”, admin debe actualizar el horario de inicio/cierre en Studio. No cambié horarios.
- Inicié Vite en modo `aurevia-dev`; la invitación responde HTTP 200 y el módulo transformado sirve la consulta corregida. La automatización visual no estuvo disponible (puente nativo de navegador fuera de línea), así que la apariencia en pantalla queda por confirmar manualmente. No se tocó el proyecto publicado.

## Invitación de ensayo — acceso libre y portada

- Studio ahora presenta modalidades claras Acceso libre / Acceso privado, reutilizando `require_guest_pin` y el RPC con verificación del propietario.
- La portada elimina repeticiones de etiquetas contiguas y evita repetir el título como prefijo del nombre.
- `npm.cmd run build`: TypeScript y Vite aprobaron; permanece la advertencia existente de bundle grande. `git diff --check` aprobado.
- El administrador desactivó el PIN en `aurevia-dev` y confirmó visualmente la apertura de la invitación.
- Enlace de prueba: [invitación local](http://localhost:5174/e/ensayo-play-5dd96223946cd28f).

## Aurevia Play en la invitación · 2026-12-01

- Reemplacé en la invitación la antigua sección conectada a la sesión de operador por una presentación reutilizable de las cuatro experiencias, con descripciones sin revelar contenido, identidad dinámica, fotos aprobadas del evento, estados de servidor y enlace solo cuando Play está disponible. Se integra también con XV Glam y la navegación existente.
- La invitación consulta exclusivamente el nuevo RPC público de estado; no usa el cliente Auth de Play. La ruta individual valida la programación antes de iniciar Auth de Play y solo crea la sesión al enviar el nombre. El RPC `play_individual_join` también rechaza registros antes de la hora oficial y después del cierre.
- `npm.cmd run build` pasó TypeScript y Vite. La migración 026 de disponibilidad se aplicó posteriormente solo en `aurevia-dev`; la invitación fue confirmada visualmente por el administrador.
- Invitación de referencia: [ensayo-play-5dd96223946cd28f](http://localhost:5174/e/ensayo-play-5dd96223946cd28f). La ruta responde; el estado real de Aurevia Play no aparecerá hasta aplicar la migración en desarrollo.

## 2026-12-01 · Acceso administrativo en aurevia-dev

- La cuenta `braiiner429@gmail.com` existe en Auth de `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`) y su perfil tiene rol `superadmin`; Supabase aceptó una solicitud de recuperación. El retorno local está permitido. No se cambió ningún otro perfil. Falta que la persona abra el correo y establezca su contraseña.
- El frontend en modo `aurevia-dev` fija la URL y clave pública del proyecto de desarrollo. `/admin/login` y `/mi-celebracion/play-ensayo` responden HTTP 200 en localhost y LAN. Las lecturas anónimas de `profiles` y `events` respondieron HTTP 401.
- El login traduce errores al español y ofrece restablecimiento por correo y actualización autenticada de contraseña. `npm.cmd run build` aprobó TypeScript y Vite. No se pudo comprobar el acceso autenticado ni Mi celebración autenticado antes de usar el enlace enviado.
- Enlaces locales: [Studio](http://localhost:5174/admin/login), [Mi celebración de ensayo](http://localhost:5174/mi-celebracion/play-ensayo), [Studio por LAN](http://192.168.80.28:5174/admin/login), [Mi celebración por LAN](http://192.168.80.28:5174/mi-celebracion/play-ensayo).
- Revisión posterior: Auth confirma usuario y correo, rol `superadmin`, pero `password_changed_at` y `last_sign_in_at` siguen vacíos. Vite escucha en `5174` con modo `aurevia-dev`. El redirect de recuperación está cubierto por `http://localhost:5174/**`. Auth rechazó otro envío con HTTP 429 porque el SMTP predeterminado llegó al límite de dos correos por hora; no se solicitó un tercer enlace. El usuario debe abrir el correo previo y establecer la contraseña antes de validar Studio.
- Diagnóstico definitivo: Chrome mostró el error original `otp_expired` del correo anterior. Se comprobó que el formulario podía llamar `updateUser` sin sesión de recuperación válida y que el guard de login redirigía al admin antes de mostrar la actualización. Corregí el guard y ahora `updatePassword` exige sesión no vencida y valida `getUser()` contra Auth antes de guardar. La API Auth Admin generó un enlace correcto con callback exacto. Un puente de un solo uso ligado a `127.0.0.1` mantuvo el token solo en memoria y abrió la sesión de recuperación; se comprobó visualmente el panel protegido y quedó abierto el formulario para que el usuario establezca su contraseña. Pendiente enviar el formulario y verificar nuevo inicio de sesión.
- Corrección final de la recuperación: `admin/generate_link` recibe `redirect_to` en la raíz del JSON REST; con esa forma se validó el callback exacto y el enlace abrió el panel en Chrome. El formulario de recuperación permanece en la ruta aunque la cuenta sea superadmin. Al guardar, Auth valida la sesión y el usuario, actualiza la contraseña, cierra esa sesión e inicia sesión por contraseña con el valor ingresado en memoria, limpiándolo después. El formulario está abierto en Chrome; falta la intervención del usuario para escribir y guardar su contraseña.

## Play Individual · Studio, premiación y Live

- Studio habilita Play, programa inicio y premiación opcional, autoriza edición y crea ensayos desde el evento. La vinculación de clientes reutiliza los permisos existentes. Mi celebración guarda automáticamente Trivia, Dilema y mensaje completo, con revisión para prevenir sobrescrituras.
- El ensayo crea una celebración de prueba con PIN y dos invitaciones. Reiniciar archiva el ensayo anterior y crea uno vacío. Simular premiación solo funciona en ensayos. Los datos del evento original se conservan.
- [Invitados](http://localhost:5174/play/play-ensayo/individual) · [Pantalla automática](http://localhost:5174/play/play-ensayo/individual/live) · [Pantalla por LAN](http://192.168.80.28:5174/play/play-ensayo/individual/live). Live rota escenas, usa únicamente media aprobada y reintenta al reconectarse. Los dos enlaces de pantalla respondieron HTTP 200.
- Pasaron las pruebas SQL de permisos, edición con revisión, pase único, empate, cierre y reinicio, y la regresión real de los cuatro juegos con Storage. La tarea de cierre de PostgreSQL está activa y registró una ejecución exitosa.
- La captura de Play usa el selector nativo y ofrece elegir de la galería. El flujo local evita depender de `getUserMedia` por HTTP. Pendiente probar cámara, QR y pantalla completa en dispositivos físicos. `aurevia-dev` tiene cero cuentas administradoras persistentes; la prueba de permisos usa una cuenta sintética revertida.

## Play Individual · Cuatro experiencias

- Ensayo actual en [PC](http://localhost:5174/play/play-ensayo/individual) y [LAN para celular e iPad](http://192.168.80.28:5174/play/play-ensayo/individual). Iniciar con `npm.cmd run dev:aurevia-dev`. Preguntas y opciones naturales cargadas en UTF-8. El error «Opci?n» provenía de PowerShell al enviar el SQL a `psql`; se verificaron tildes, eñe y signos en PostgreSQL y se corrigió el ensayo anterior.
- Acceso con nombre y sesión anónima. Los cuatro juegos guardan progreso en Supabase. Cuatro momentos usa la carga, los permisos y la moderación existentes de Photo Live y Social. El collage usa el generador existente. Mi celebración permite editar el mensaje según los permisos del evento.
- `node supabase/tests/play_individual_hosted_smoke.mjs` (Node 26) aprobó con dos participantes, 15 respuestas, cinco cargas sintéticas para probar propiedad y aislamiento, recuperación, idempotencia y finalización. En SQL pasó la edición autorizada de una frase futura y el bloqueo tras el inicio. TypeScript y build aprobaron. En Chrome por LAN se verificó acceso por nombre, una respuesta persistente al recargar y visualización del QR.
- El QR en el PC usa la IP de la red local cuando Vite la detecta. Pendientes físicos: escanear con otro dispositivo e iniciar cámara en celular o iPad. También queda pendiente verificar visualmente la descarga de collage y probar el editor desde el portal de un cliente. La sesión anónima se recupera desde el mismo navegador y origen mientras se conserven sus datos. La premiación queda deshabilitada para este ensayo.

## Aurevia Play · Supabase de desarrollo

- `aurevia-dev` está activo en Free y `us-east-1` con referencia `qyjiqluwzhkyiwvfwepe`. El CLI sigue enlazado al proyecto publicado. Las operaciones de esta fase usaron la referencia de desarrollo explícita.
- Arrancar con `npm.cmd run dev:aurevia-dev`. El modo fija la URL de desarrollo y carga solo su clave pública desde `.env.aurevia-dev.local` (ignorado por Git). El evento de ensayo está en [PC](http://localhost:5174/play/play-individual-local/individual) y [LAN para celular e iPad](http://192.168.80.28:5174/play/play-individual-local/individual).
- En Brave se verificaron el formulario y la opción QR por localhost y LAN. Auth y PostgREST pasaron con dos identidades sintéticas, incluidos ambos juegos, reintentos, desbloqueo, recuperación con sesión nueva y aislamiento. La entrega real de correo y la partida autenticada en un dispositivo siguen pendientes. Para comprobarlas, solicita un enlace con un correo miembro de la organización y ábrelo en el navegador que lo solicitó.

## Play individual · Integración de invitados

- La invitación de un evento con Play habilitado enlaza a `/play/:eventSlug/individual`. El QR abre la misma ruta. React usa las RPC reales para los cuatro estados de bloque, Trivia y Dilema. Cuatro momentos se desbloquea; fotos y frase siguen pendientes.
- Supabase Auth identifica por correo y código de un solo uso. La sesión de Play está separada de la de invitaciones y RSVP. Para recuperar una participación se verifica el mismo correo. Las celebraciones privadas pueden volver a pedir su PIN.
- La cadena 001–021 y las pruebas de invitación, aislamiento, reintento y recuperación en otra conexión pasaron en PostgreSQL 19 desechable. TypeScript y build aprobaron. Supabase CLI no inició por falta de Docker o Podman. Vite sirvió los enlaces por localhost y LAN. Sigue pendiente la prueba de correo, recarga y QR de extremo a extremo.
- Prueba integral cuando esté disponible Supabase local. Iniciar con `supabase start`, ejecutar [la semilla local](supabase/tests/seed_play_individual_local.sql) mediante `psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f supabase/tests/seed_play_individual_local.sql`, proporcionar la clave pública del proyecto local como `VITE_PLAY_LOCAL_ANON_KEY` y arrancar `npm.cmd run dev:play-local`. Leer el código en el [buzón local](http://localhost:54324).
- Abrir [la invitación en PC](http://localhost:5173/e/play-individual-local) o [Play en PC](http://localhost:5173/play/play-individual-local/individual). Para celular, iPad o QR generado desde el PC, abrir [la URL LAN](http://192.168.80.28:5173/play/play-individual-local/individual) en la misma red. El modo `play-local` enruta las solicitudes al Supabase del equipo.

## 2026-12-01 · Play individual

- Rama `feat/aurevia-play-individual`. Respaldo de 28 archivos locales verificado por hash en `.git/aurevia-play-backup-20261201-000301`, junto con la referencia del commit base.
- Auditoría y fases en [AUREVIA_PLAY_MASTER_PLAN.md](AUREVIA_PLAY_MASTER_PLAN.md). La migración 021 guarda respuestas y desbloquea secuencialmente hasta Cuatro momentos.
- PostgreSQL 19 local desechable aprobó [la suite SQL](supabase/tests/play_individual_progress.sql). TypeScript y build aprobaron. Vite mantuvo su advertencia de paquetes grandes. Para repetir la suite usar `psql -X -v ON_ERROR_STOP=1 -f supabase/tests/play_individual_progress.sql` en una base local vacía con permiso para crear roles.
- Pendientes: probar la cadena de migraciones en Supabase local completo e integrar el acceso recuperable por QR/invitación y las interfaces. El motor de esta fase requiere un usuario Auth y un identificador de evento. No hay ruta web nueva.
- Estado de migraciones en [DATABASE_STATUS.md](DATABASE_STATUS.md).

## 2026-11-30 · Corrección local de demostraciones comerciales

- **Rama activa:** `feat/aurevia-play-v2` (corrección de demostraciones **exclusivamente en local** — pendiente de autorización del propietario antes de publicar en Netlify).
- **Producción actual (sin tocar en esta iteración):** `https://aurevia-signature-preview.netlify.app/` (`deployId: 6b0cc1f02246414da1e6a38f`, Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Correcciones locales completadas para pruebas manuales:**
  1. **Aurevia Play — Modo Demostrativo Comercial Oficial (`PlayV2GuestPortal.tsx`, `PlayV2GameViews.tsx`, `usePlayV2LocalSession.tsx`, `eventResolver.ts`):**
     - Implementado modo demostrativo aislado en `/play/valeria-alejandro`, `/demo/play` y portales demo (`/boda?exp=play`, `/xv?exp=play`, `/cumpleanos?exp=play`, `/demo/celebra`, `/demo/impresiona`, `/demo/graduacion`, `/demo/corporativo`) reutilizando 100% los componentes oficiales sin tocar reglas ni tiempos de eventos reales (`?real=1` conserva el flujo estricto de laboratorio).
     - **5 tarjetas individuales** con portada representativa, nombre, explicación en una frase, instrucciones breves previas y botón funcional **`Probar juego`**:
       - *¿Cuánto me conoces?*: 3 preguntas de ejemplo con revelación inmediata y botón *Siguiente pregunta*.
       - *El gran dilema*: 2 dilemas con porcentajes del salón simulados y veredicto oficial inmediato.
       - *Cuatro momentos*: cámara Photo Live con marcos + botones *Usar fotografía de ejemplo* / *Completar las 4 con fotos de ejemplo* y descarga del collage 1080×1080 y 1080×1920.
       - *El mensaje secreto*: frase de agradecimiento abierta de inmediato + *Ordenar ejemplo* y revelación de carta sellada.
       - *Gran final*: participantes simulados etiquetados, empate en 1° puesto, selección aleatoria en vivo y podio cinematográfico 3°→2°→1°.
     - Botones permanentes para **Reiniciar** demostración/juego y regresar a `/experiencias` o saltar a Social y Pantalla 16:9.
  2. **Aurevia Social — Corrección de Tarjetas, Botones, Semillas y Fotos (`AureviaSocialPage.tsx`, `socialApi.ts`, `IntegratedExperiencesHub.tsx`, `ShowroomStylePreviewModal.tsx`, `DemoInvitationViewPage.tsx`, `StoriesRow.tsx`):**
     - Corregido el botón *«Entrar a nuestra celebración»* dentro del visor de plantillas de `/experiencias` y la resolución de miniaturas `demo_catalog` en `IntegratedExperiencesHub`.
     - Retirado el último botón heredado *«Probar Memories»* en `DemoInvitationViewPage.tsx` redirigiéndolo a Aurevia Social (`/social/boda-valeria-alejandro`).
     - Ampliadas las semillas aisladas (`v2`) a 6 fotografías optimizadas agrupadas en 3 historias por invitado + 2 dedicatorias + 2 comentarios + respaldo `onError` contra imágenes rotas y barra superior de demostración con regreso a `/experiencias`.
  3. **Pantalla Gigante 16:9 (`DemoBigScreenPage.tsx`, `PlayV2TvPage.tsx`, `router.tsx`):**
     - Habilitadas todas las escenas 16:9 en `/boda/pantalla`, `/xv/pantalla`, `/cumpleanos/pantalla`, `/demo/impresiona/pantalla`, `/demo/graduacion/pantalla`, `/demo/corporativo/pantalla` y `/demo/live`: *Mosaico fotográfico*, *Preguntas y resultados* (con conmutador *Revelar resultados* y *Dilema y %*), *Dedicatorias*, *Desempate* (con *Selección aleatoria* en vivo) y *Podio cinematográfico*.
- **Rutas locales listas para pruebas manuales (`http://localhost:5173`):**
  - Showroom Comercial: `http://localhost:5173/experiencias`
  - Aurevia Play Demo: `http://localhost:5173/play/valeria-alejandro`
  - Aurevia Social Demo: `http://localhost:5173/social/valeria-alejandro`
  - Pantalla Gigante 16:9 Demo: `http://localhost:5173/boda/pantalla`
