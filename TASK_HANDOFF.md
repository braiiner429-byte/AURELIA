# Traspaso visual de Aurevia Play para Gemini

## Continuidad de Aurevia NEXT · 2026-12-03

### Recuperación

- Base `c5afbbe`, rama `feat/aurevia-play-individual`, repositorio `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia`. Se conservó el estado de Git y no se cambiaron ramas.
- Para recuperar la versión exacta de Antigravity, extraer `%TEMP%\Aurevia-NEXT-antigravity-20261203-130114.zip` en un directorio separado. Usar `BASE.txt` para localizar la base Git, `GIT-STATUS.txt` para identificar archivos nuevos y modificados, y verificar los 73 SHA-256 antes de superponer `working-tree/` a una copia de esa base.
- GSAP 3.15.1, @gsap/react 2.1.2, React 18.3.1, TypeScript 5.9.3 y Vite 6.4.6 ya estaban instalados.

### Componentes y movimiento

| Secciones | Componentes | Movimiento conservado o integrado |
| --- | --- | --- |
| Apertura | `CinematicHero`, `AureviaEmblemAnimated`, `CinematicNavHeader` | Entrada escalonada del emblema y texto, columnas de fotos en bucle, perspectiva y salida por ScrollTrigger |
| El arte de Celebrar | `AureviaImmersiveGallery`, `immersiveGalleryConfig` | Perspectiva espacial, cámara 3D, profundidad por capas, scrub, parallax del puntero, selección táctil |
| Invitaciones y recorrido | `InvitationShowcase`, `Scene04BeforeDuringAfter` | Teléfonos en perspectiva y transición horizontal pin/scrub con tres capítulos |
| RSVP, Social y Play | `RSVPExperience`, `SocialExperience`, `PlayExperience` | Secuencias GSAP independientes y simuladores comerciales locales |
| Live y recuerdos | `LiveExperience`, `MemoriesExperience` | Expansión del dispositivo a pantalla 16:9, aparición escalonada de recuerdos |
| Mi celebración y colecciones | `ClientPortalShowcase`, `ThemeUniverses` | Profundidad del portal y ambientación por colección, con futuros conceptos identificados |
| Configurador, planes y cierre | `ExperienceConfigurator`, `EditorialPlans`, `CinematicFooter`, `useCommercialExperienceJourney` | Transiciones según selección y cierre fotográfico animado con CTA de contratación |

Los cambios de Codex están en `HomePage.tsx`, `index.css`, `SESSION_STATUS.md` y este documento. En `aurevia-next/` cambiaron `AureviaImmersiveGallery`, `CinematicFooter`, `CinematicHero`, `CinematicNavHeader`, `ClientPortalShowcase`, `EditorialPicture`, `ExperienceConfigurator`, `InvitationShowcase`, `LiveExperience`, `MemoriesExperience`, `PlayExperience`, `RSVPExperience`, `Scene04BeforeDuringAfter`, `SocialExperience`, `ThemeUniverses`, `motionDesignSystem` y `useCommercialExperienceJourney`.

### Verificación realizada y pendiente

- Aprobados `npm.cmd run typecheck`, las 21 pruebas `.test.mjs`, `git diff --check` y Vite 6 con su cargador `runner`. La compilación conservó advertencias de tamaño de paquetes y de anotaciones de Zod. Se usó el cargador alterno porque el empaquetador de configuración recibía acceso denegado en esta sesión.
- `node scripts/test-demo-rsvp.mjs http://localhost:5174` aprobó las 18 rutas de demo de las seis categorías por tres planes, los flujos de confirmación y las comprobaciones de Social, Live y Trivia especificadas por el script. El script bloqueó las peticiones externas. Queda pendiente repetir la matriz mediante los controles de la portada y del configurador.
- `/`, `/experiencias` y la IP LAN respondieron HTTP 200 desde el PC. La sesión de navegador interactiva estuvo indisponible. Chrome desechable reportó un proceso GPU inutilizable durante la auditoría de la portada y Edge agotó la espera. Pendientes las capturas por sección, el recorrido con teclado y tacto, la grabación, las mediciones y la comprobación en Android, iPhone e iPad físicos. Las capturas del formulario RSVP y su confirmación son evidencia de las demostraciones, independiente de la portada.

### Recorrido reproducible

1. Abrir `http://localhost:5174/?cat=corporate&plan=experience` en el PC. Para un dispositivo en la misma Wi-Fi, usar `http://192.168.80.28:5174/?cat=corporate&plan=experience` si el adaptador conserva esa dirección.
2. Recorrer apertura, galería, invitaciones y la transición de tres capítulos. En escritorio comprobar la salida del hero, la profundidad de las fotos y el desplazamiento completo del capítulo horizontal. En pantalla táctil deslizar el capítulo lateralmente y continuar el scroll vertical.
3. Abrir y cerrar el menú móvil en altura completa y en orientación horizontal. Probar Escape y Tab con teclado. Activar la preferencia de sistema para reducir movimiento, recargar y comprobar que las secciones, sus enlaces y la contratación siguen visibles.
4. Desde `/experiencias?cat=corporate&plan=experience`, cambiar cada categoría y plan. Comprobar precio, URL de la demo, regreso a experiencias y texto preliminar de WhatsApp sin enviarlo. Invita muestra confirmación y portal privado, Recuerda suma Social y Live, Celebra suma Play.
5. Para una medición manual, usar `?perf=1` con una recarga en frío y registrar LCP, CLS y tiempos de interacción junto al modelo de dispositivo, navegador y red. Capturar cada sección al entrar al viewport y grabar el paso completo por la galería y el recorrido horizontal.

El seguimiento del candidato comercial, el respaldo y los bloqueos vigentes se consolidaron en [Estado de lanzamiento](RELEASE_REPORT.md). Las notas siguientes conservan el contexto de implementación.

## Estudio de material gráfico y marcos de Social

- `AdminPrintablesPage.tsx` carga la celebración, mesas disponibles y habilitación oficial de Play. El catálogo vive en `printStudioCatalog.ts` y la composición, QR, PNG y PDF en `printStudioCanvas.ts`. Preview y exportación usan el mismo canvas de impresión. Las preferencias visuales se guardan en este navegador por celebración. La entrega comercial siempre vuelve a ser el modo inicial.
- La URL comercial sale de `VITE_PUBLIC_DOMAIN` o, en su ausencia, de `VITE_PUBLIC_SITE_URL`. Solo se acepta un origen HTTPS público explícito. Demos, ensayos y borradores quedan bloqueados para entrega comercial. Aurevia Live lleva a la cámara del evento y reutiliza el consentimiento y la moderación existentes.
- Guardar solo permisos llama `save_event_draft`. Editar diseños hace upsert en `photo_frames` y conserva los UUID, después registra el borrador. Se necesita publicar para reflejar disponibilidad y permisos en el enlace de invitado. No se hacen deletes de marcos.
- Para autorización manual en aurevia-dev, validar el proyecto `qyjiqluwzhkyiwvfwepe`, ejecutar `supabase/tests/check_photo_frame_editor_grants.sql`, instalar `supabase/migrations/20261202000035_photo_frame_editor_grants.sql` y repetir la consulta. Confirmar los tres privilegios y RLS activa antes de probar con una celebración de ensayo autorizada. La migración no se ejecutó contra Supabase alojado.
- Pruebas locales reproducibles con `node scripts/test-print-studio.mjs http://localhost:5174`, `node scripts/test-rsvp-postgres.mjs` y `npm.cmd run build`. La vista aislada del estudio está en `/scripts/fixtures/print-studio.html` cuando Vite está activo.

## Estado funcional

- El administrador confirmó visualmente que la sección de Aurevia Play está integrada en la invitación de ensayo.
- El motor individual de Supabase es la única autoridad de disponibilidad y progreso. `enabled_modules.games` y `published_config.playV2` son campos heredados; no habilitan ni bloquean Play Individual.
- El cliente real edita el contenido mediante `PlayContentEditor`. `PlayAutoClientEditor` queda limitado al sandbox demostrativo antiguo.
- El participante solo inicia Auth/Play al confirmar su participación. El estado previo se consulta mediante RPC de lectura.
- La premiación se limita a completados con pase individual válido; el registro anónimo por navegador no demuestra identidad civil ni impide compartir dispositivos.

## Componentes que Gemini puede mejorar visualmente

Se permiten cambios de JSX visual, CSS/Tailwind, iconografía, jerarquía tipográfica, espaciado y transiciones respetando `prefers-reduced-motion`:

- `src/features/play-v2/components/InvitationPlayV2Section.tsx` — teaser de invitación; conservar los cuatro estados y descripciones sin preguntas ni frase secreta.
- `src/features/play-individual/PlayInvitationTheme.tsx` — tema heredado y marco de la experiencia.
- `src/features/play-individual/PlayIndividualPage.tsx` — presentación móvil de bloques/juegos.
- `src/features/play-individual/PlayOperations.tsx` — presentación de Studio y del editor Mi celebración.
- `src/features/play-individual/PlayAutomaticLive.tsx` — escenas 16:9 y presentación de QR, Social, estadísticas y premiación.

## Interfaces y lógica protegidas

No cambiar nombres, parámetros, semántica, secuencia ni condiciones de estas interfaces:

- `readInvitationPlayStatus(eventId, supabase?)` → `{ enabled, state: scheduled | available | finished, startsAt, closesAt } | null`.
- `joinPlay(eventId, name)` → llamada únicamente después de que el invitado confirme jugar; la RPC valida el inicio.
- `readPlayProgress`, `savePlayAnswer`, `readPlaySummary` → lecturas/escrituras oficiales del progreso y resultados.
- RPC admin: `play_individual_settings`, `play_individual_configure`, `play_individual_rehearsal`, `play_individual_simulate`.
- RPC cliente: `play_individual_save_settings`; autosave con revisión optimista y bloqueo al inicio.

No modificar sin coordinación:

- `src/features/public/PublicEventGatePage.tsx`, `src/features/templates/components/UniversalInvitationRenderer.tsx` y `XvGlamInvitationView.tsx` — autorización, estado y montaje del teaser.
- `src/features/play-individual/playIndividualApi.ts`, `useInvitationPlayStatus.ts`, autenticación y llamadas RPC dentro de los cinco componentes visuales.
- `supabase/migrations/**`, `supabase/tests/**`, RLS, permisos, puntuación, elegibilidad y cierre.
- `src/lib/supabase.ts`, RSVP, Social, Photo Live, almacenamiento y moderación.

## Límites de datos

- No solicitar Auth de Play ni llamar `joinPlay` en estado `scheduled`.
- `PlayAutomaticLive` usa el cliente general antes del inicio; solo abre Play Auth para leer resultados en estado disponible/finalizado.
- El QR público permite jugar, pero no ganar el premio automáticamente: se reclama con token individual de invitación. Una invitación familiar permite una sola reclamación; compartir navegador o invitación no acredita una persona única.
- Fotos y mensajes se leen desde los módulos aprobados existentes; no crear nuevas tablas, buckets, APIs ni galerías.
- Mantener contraste, tamaños táctiles, legibilidad 16:9 y todos los textos en español de Colombia.

## Validación antes de integrar el acabado

- En esta entrega: `npm.cmd run build` aprobado. La suite SQL de premiación existente ya había pasado; se amplió con la prueba del bloqueo de configuración al inicio.
- Ejecutar TypeScript y build tras cada bloque visual. No aplicar migraciones en Supabase remoto.
- Migración local pendiente de despliegue autorizado: `20261201000027_play_configuration_lock.sql`.

## Validación funcional posterior (2026-12-01)

- El CTA no está dentro de un enlace/anchor; su callback genera un pase temporal y navega a Play. El pase se consume en Play y la autorización de invitación se valida antes de leer progreso. La sesión de invitación y Auth de Play se mantienen separadas.
- `useInvitationPlayStatus` liga el resultado al ID del evento actual. Los fallos transitorios se mantienen como estado pendiente y reintentan; solamente la respuesta oficial `null` se interpreta como Play no habilitado. Un módulo deshabilitado no inicia Auth ni progreso.
- Cuatro momentos reutiliza Memories/Photo Live: `uploadProcessedMemoryPhoto`, consentimiento y moderación existentes, guardado por RPC, URLs firmadas para el collage. Live reutiliza listados de medios aprobados, mensajes aprobados y resumen público oficial.
- Cambios funcionales puntuales: `src/features/play-individual/useInvitationPlayStatus.ts` y estado de disponibilidad en `PlayIndividualPage.tsx`. Se preservó el acabado visual de Gemini.
- `npm.cmd run build` pasó. Automatización visual no disponible (native pipe CUA ausente); no se declara validado el recorrido de clic/respuesta en navegador. No ejecutar de nuevo suites SQL 027–029 salvo cambio SQL.

## Aurevia Live · interfaz fotográfica para refinamiento visual

- `src/features/play-individual/LivePhotoSceneView.tsx` es presentacional. Props: `scene: LivePhotoScene`, `borderColor`, `mutedTextColor`, `onImageError(photoId)`. Puede refinarse su JSX/CSS/animación; mantener `data-layout`, `data-orientation`, alt text y callback de fallo.
- `src/features/play-individual/livePhotoSchedule.mjs` y `.d.mts` exponen `createLivePhotoScenes(items, { random?, now?, avoidIds? })`; cada foto autorizada aparece una vez por ciclo, con pesos por recencia y featured. No cambiar esta semántica ni hacer lecturas de datos en la vista.
- `PlayAutomaticLive.tsx` sigue siendo el orquestador. Se permite acabado visual conservando gates de `big_screen`, `gallery`, `guestbook` y `playStatus`; no trasladar auth/RPC a `LivePhotoSceneView`.
- Datos para escena Social provienen exclusivamente de `listAllApprovedBigScreenMedia`; API filtra y firma solo aprobadas, consentidas y con `allow_big_screen=true`. La migración 030 amplía el RPC existente para incluir flags. No modificar `memoriesApi.ts`, `liveMediaPolicy.mjs`, la migración 030, permisos, almacenamiento ni suscripciones sin coordinar.
- Pruebas funcionales existentes: `node --test src/features/play-individual/livePhotoSchedule.test.mjs` (4 casos). La prueba visual en navegador sigue pendiente por indisponibilidad del canal CUA.

- Realtime compartido: `src/features/memories/api/socialRealtime.ts` exporta `subscribeToEventSocialChanges(eventId, client, listener)`. Social y Live deben usarlo; no abrir canales nuevos dentro de componentes visuales.

### Ruta oficial independiente de Aurevia Live

- Ruta pública: `/live/:eventSlug`, declarada en `src/app/router.tsx`; Studio abre esta ruta. `src/features/live/pages/AureviaLivePage.tsx` delega en el orquestador existente, sin crear otro motor.
- Compatibilidad: `/play/:eventSlug/individual/live` redirige a `/live/:eventSlug` preservando query/hash (incluye `play_pass`). `/screen/:slug` sigue siendo la pantalla emparejada legada; no sustituirla por una página que ignore pairing. La migración local 031 cierra la proyección cuando Live está apagado.
- El toggle independiente de Studio es `enabled_modules.big_screen`. Live debe operar con Play y Social apagados; el orquestador deriva las escenas de los flags y usa imágenes autorizadas de la invitación como alternativa.
- **Gemini puede** refinar presentación, estilos y transiciones, preservando 16:9, responsive, `PlayInvitationTheme`, accesibilidad y callbacks.
- **No alterar** el gating de módulos/rutas, las migraciones 030/031, consultas, filtros de consentimiento, pairing, realtime compartido ni autorización de Play.

## Aurevia Live Auto · handoff visual a Gemini

- Panel principal: `src/features/live/pages/AdminLiveControlCenterPage.tsx` — configuración, vista previa y acciones de pantalla. Puede mejorar estilo/jerarquía visual sin cambiar las acciones ni validaciones.
- Pantalla automática: `src/features/play-individual/PlayAutomaticLive.tsx` y `LivePhotoSceneView.tsx` — presentación de bienvenida, QR, fotos, dedicatorias, resumen oficial y cierre. Refinar JSX/CSS/transiciones preservando el orden y filtros de estado.
- Contrato de settings: `LiveAutomationConfig` en `liveAutomation.d.mts`: `startsAt`, `endsAt`, `pace` (`tranquilo|equilibrado|dinamico`) y `content` (`photos`, `dedications`, `qr`, `playResults`). La pantalla muestra fases `scheduled`, `running`, `finished`.
- **No alterar** `saveLiveAutomationConfig`, flags `enabled_modules`, normalización/horarios, disponibilidad y exclusiones de Social/Play, TTL offline, RPC, `liveRealtime`, RLS ni `20261201000032_live_automatic_configuration.sql`. No añadir información personal de invitados ni reproducción automática de voz.
- URL de verificación del panel indicada por el administrador: `http://localhost:5175/admin/events/e6f369b3-83bc-46f0-8ee7-c9f35aea122e/live`. La ruta de proyección se construye como `/live/:slug` y el helper local resuelve host LAN cuando se usa localhost.
- La sección de invitados no incluye nombres ni datos RSVP: hoy no existe un agregado público seguro reutilizable; no crear consultas directas a `guests` desde la pantalla. Si se implementa un resumen, debe ser agregado en servidor y con autorización.

## Centro de demostración · diciembre 2026

- Nueva página administrativa: `src/features/demo/AdminDemoExperiencePage.tsx`, ruta `/admin/demo-experience`. Se puede refinar su presentación sin cambiar el UUID/slug fijados, consultas, enlaces ni los gates TEST.
- Los contadores se calculan desde `getEventDashboardStats`, tablas autorizadas de Social y `play_individual_public_summary`; el estado de Live se lee con `getLiveProgramState`. No reemplazar errores de lectura con datos de muestra ni activar Auth de Play desde el panel.
- **Lógica pendiente/protegida:** no existe orquestador de simulación progresiva, `run_id` sintético ni limpieza selectiva. No implementar datos ficticios en cliente ni reinicio por deletes amplios. La simulación requiere diseño/SQL incremental seguro y prueba sobre `aurevia-dev`; además, el RPC actual de premiación limita `simulate` a eventos de ensayo específicos. No declarar la demostración integral lista hasta que esto exista y sea probado.
- El panel es de administrador por estar bajo `ProtectedRoute`, pero la pantalla espera permiso RLS superadmin/propietario al consultar. No cambiar permisos para forzar métricas.

## Aurevia Guest Simple · handoff funcional

- `src/features/templates/components/EventSimpleRSVP.tsx` es la presentación RSVP sencilla; props `config`, `slug?`, `preview?`, variables visuales `--ev-*`. La vista previa no crea Auth ni envía respuestas; el envío llama `submitSimpleGuestRsvp` solo al confirmar.
- `src/features/guests/api/guestsApi.ts` mantiene la API tokenizada existente y agrega la simple. No cambiar el modelo persistido: la migración 033 asocia identidad con las tablas RSVP existentes. No otorgar lecturas directas de `simple_rsvp_identities`.
- `src/features/guests/components/GuestsManagerTab.tsx` contiene respuestas reales; el contenido previo se conserva bajo Gestión avanzada. `ClientCelebrationPortalPage` sigue protegido por `get_client_celebration_portal`.
- `guestRsvp` en `InvitationConfig`: nuevas celebraciones usan modo sencillo; ausencia del campo significa modo avanzado por compatibilidad. No convertir eventos antiguos por defecto ni cambiar gates de PIN/RSVP.
- No alterar fecha límite, consentimiento, aislamiento, idempotencia, límite de cupo ni permisos para un ajuste visual. La 033 requiere instalación manual en aurevia-dev y pruebas funcionales antes de declararse terminada.

## Transformación Luxury Light Studio, Plantillas y Portal del Cliente · diciembre 2026

- **Sistema visual unificado (Luxury Light Editorial):** tokens centralizados en `src/lib/luxuryLightTheme.ts`, `src/index.css` y `tailwind.config.ts` (`#FFFDFA` perla, `#FAF7F2` marfil, `#EDE2D2` champagne, `#D9C8B3` arena, `#B99A65` oro satinado, `#68574A` avellana, `#342D27` tinta principal, `#716457` secundario, `#E5D8C5` borde, `#876637` dorado alto contraste). `emeraldDeep` en Tailwind se remapeó al tono avellana/tinta (`#68574A`/`#342D27`) para retirar el verde institucional dominante de todas las superficies Studio/admin sin tocar invitaciones reales publicadas.
- **Aislamiento de celebraciones existentes (Preservación C):** `TEMPLATE_PRESETS` en `src/types/template.types.ts` permanece intacto para que ningún evento real que dependa de `resolveInvitationConfig` cambie automáticamente su apariencia. Solo se renovaron las 17 familias predeterminadas en `UNIVERSAL_STYLE_PRESETS` (`src/lib/stylePresets.ts`) para nuevas creaciones y selectores/vistas previas de Studio (conservando todos los IDs técnicos).
- **Studio y Dashboard Central («Mis celebraciones»):** `AdminLayout.tsx`, `Button.tsx`, `Card.tsx`, `Input.tsx`, `Badge.tsx`, `DashboardPage.tsx`, `EventCreatePage.tsx`, `EventDirectorPage.tsx`, `LoginPage.tsx`, `AdminLiveControlCenterPage.tsx`, `AdminCommercialPage.tsx`, `AdminStorageManagerPage.tsx` y páginas de moderación/imprimibles migrados a estética luminosa Luxury Light; sin escrituras remotas ni cambios en Supabase/RLS/Auth.
- **Portal del Cliente («Mi celebración»):** `src/features/play-v2/pages/ClientCelebrationPortalPage.tsx` transformado al mismo sistema claro con resumen de quién asistirá/no asistirá, accesos directos condicionados por `enabled_modules` y preservación estricta de `get_client_celebration_portal` y `save_client_celebration_play_draft`.
- **Pendiente de verificación visual/backend:** comprobación manual autenticada en navegador para `/admin`, `/admin/events/:id` y `/mi-celebracion/:eventSlug` con sesión activa en `aurevia-dev` (no se modificaron credenciales ni se ejecutó SQL remoto; los precios en la tabla remota `commercial_packages` deben mantenerse o sincronizarse con `$50.000`, `$80.000` y `$130.000` COP cuando Codex lo autorice).


## Entrega visual y contratos protegidos · consolidación 2026-12-02

- Superficies listas para ajuste visual: `AdminLayout`, `DashboardPage`, `EventCreatePage`, `EventDirectorPage`, `AdminCommercialPage`, `ClientCelebrationPortalPage`, `PlansShowcaseSection`, `CommercialAdvisorSection`, `AdminLiveControlCenterPage` y paneles administrativos de Social/Photo Live. Mantener la paleta `luxuryLightTheme`/CSS existente y las rutas actuales.
- Contrato comercial: `PUBLIC_PLAN_CODES` y `RESTRUCTURED_PLANS` son la fuente local de nombres, precios, beneficios y permisos vigentes. Códigos internos: `essential`, `memories`, `experience`; `signature` solo compatibilidad. No duplicar catálogos ni cambiar datos históricos desde la capa visual.
- Los modos de RSVP pasan por `InvitationRsvp`. El traspaso anterior usaba `onOpenDemoRsvp`; ese callback se retiró porque permitía elegir `EventRSVP` en demos. La superficie de demo determina el formulario sencillo y el plan determina los módulos disponibles.
- No se cambió Supabase ni se ejecutaron migraciones. Confirmar visualmente en navegador con `aurevia-dev` cuando Computer Use esté disponible.

## Traspaso de RSVP sencillo corregido

- Demos comerciales: `commercial:<slug>:<plan>` comparte el resultado entre la invitación y la vista del anfitrión. Showroom, vistas de plantilla y laboratorio usan espacios propios. El reinicio borra la respuesta de esa demo y el pase de muestra desaparece al quitar la confirmación.
- RSVP real: el acceso público crea o recupera la identidad anónima antes de montar el formulario. La lectura de la 033 recupera la respuesta de ese evento e identidad. El envío reutiliza esa sesión y la RPC devuelve el guardado o un error; el componente no presenta éxito antes de confirmarlo. Las publicaciones antiguas con gestión avanzada conservan su flujo. Para convertir una publicación histórica, guardar y publicar el modo sencillo desde Studio.
- Studio separa las filas «RSVP web» de la gestión avanzada y consulta automáticamente cada 25 segundos. Mi celebración consulta cada 30 segundos y muestra los nombres, estados y fechas proyectadas; la actualización de invitados no reemplaza el borrador de Play.
- `supabase/migrations/20261202000034_client_portal_rsvp_projection.sql` está preparada localmente para que, tras autorización manual, Mi celebración reciba la modalidad publicada, el rol de cada integrante y la fecha original. La prueba de PostgreSQL usa la 033 y la 034 sobre el esquema oficial con contratos mínimos de Auth y Storage.
- Pruebas reproducibles en local con `node scripts/test-demo-rsvp.mjs http://localhost:5174`, `node scripts/test-rsvp-postgres.mjs` y `npm.cmd run build`. La prueba de navegador abre Chrome desechable y bloquea solicitudes fuera del sitio local. La prueba SQL abre y cierra una instancia PostgreSQL desechable.

## Motor de Ambientación Visual y Catálogo 2026–2027 · entrega para Codex

- **Campos opcionales en `motionConfigSchema` (`src/types/template.types.ts`):** se añadieron de forma retrocompatible `ambientPrimaryEffect`, `ambientSecondaryEffect`, `ambientSpeed` (`slow | normal | dynamic`), `ambientOpacity` (`0.2`–`0.95`), `ambientParticleSize` (`small | medium | large`), `ambientDirection` (`rising | falling | floating | radial`) y `ambientDepth` (`flat | soft_parallax`). Además se sumaron `'floral_reveal'` y `'particle_reveal'` a `introTypeSchema`. No se alteró `TEMPLATE_PRESETS` ni el comportamiento de respaldo para eventos existentes.
- **Motor compartido y puntos de montaje:** `src/components/cinematic/AmbientSceneLayer.tsx` reemplaza los bloques inline previos de partículas/iluminación en `UniversalInvitationRenderer.tsx` y conserva intactos los gates de Play Individual, RSVP, PIN y Auth. `EventIntroOverlay.tsx` soporta los 10 modos de apertura.
- **Configurador en Studio:** ruta `/admin/events/:eventId` → pestaña **Estudio visual** → subpestaña **Ambientación visual** (`MotionStudioPanel`) y **Colecciones y colores** (`UniversalStylePanel`). No se modificaron `PhotoFrameEditor.tsx`, `photoFramesApi.ts`, migraciones SQL ni contratos RPC/RLS.
- **Propagación en creación:** `src/features/events/pages/EventCreatePage.tsx` y `src/features/events/api/eventsApi.ts` usan las 6 categorías separadas (`CollectionCategory`) y siembran `ambientPrimaryEffect` / `ambientSecondaryEffect` en `draft_config.motion` sin afectar celebraciones existentes.
