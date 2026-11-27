# AUREVIA — Auditoría General y Estado Maestro del Proyecto

**Fecha de auditoría:** 27 de noviembre de 2026  
**Rama auditada:** `feat/aurevia-photo-live` (commit `09f7859`, tag `v2.0-estable`)  
**Entorno publicado:** `https://aurevia-signature-preview.netlify.app/` (deploy `6b09c2d4c6b8a6bad8957dc0` — commit `b53392a`)

---

## 1. Resumen Ejecutivo y Estado General

- **Fase actual:** Consolidación comercial V2, integración de experiencias (Photo Live, Voice Memories, Asistente sin IA, RSVP extendido, Aurevia XV Glam) y preparación para operación con clientes reales.
- **Última tarea ejecutada:** Auditoría general de solo lectura del repositorio, Supabase, Netlify y producción.
- **Última tarea finalizada correctamente:** Establecimiento del flujo `DEVELOPMENT_WORKFLOW.md`, configuración LAN (`dev:lan` / `preview:lan`), y build local verificado (`npm run build` código `0` en `10.96s`).
- **Tareas incompletas / pendientes:**
  - Aplicar migraciones `016` y `017` en Supabase remoto (`supabase db push`).
  - Completar `git push` a GitHub (detenido por autenticación interactiva en Credential Manager).
  - Publicar los 3 commits locales (`ff20bfc`, `3f2b507`, `09f7859`) tras autorización explícita (incluye el fix de 3 imágenes rotas en `#paquetes` y `/experiencias`).
  - Pruebas en dispositivos físicos (iPhone/Android/iPad) para cámara, micrófono, descargas y carga multiusuario.
- **Porcentaje de avance general estimado:** **~86%**
  - *Sustento:* Frontend completo y compilando (`tsc --noEmit && vite build`), 15/17 migraciones activas en Supabase, 4 planes con demos y permisos reales implementados, y módulos administrativos completos; falta el 14% correspondiente a aplicar migraciones `016`–`017` en producción, corregir detalles visuales detectados (menú móvil en `/`, placeholders en portada de demos, archivos `.mp3` físicos), publicar el fix de imágenes y ejecutar pruebas en hardware físico.
- **Errores detectados en la auditoría:**
  1. **Producción (`b53392a`):** 3 imágenes rotas en `#paquetes` y `/experiencias` (`/images/demo/boda-valeria-alejandro.jpg`, `xv-isabella.jpg`, `cumpleanos-golden-night.jpg`) — *ya corregidas en local (`ff20bfc`)*.
  2. **Navegación móvil en `/` (`390x844`):** los enlaces de cabecera se ocultan sin menú hamburguesa visible.
  3. **Portadas de demos completas (`/boda`, `/xv`, `/cumpleanos`, `/demo/impresiona`):** `UniversalInvitationRenderer` muestra placeholder *"Carga tu fotografía de portada en el editor"* al no tener `heroPhotoPath` asignado en `demoEventsData.ts`.
  4. **Audio ambiental (`/audio/*.mp3`):** no existen archivos `.mp3` en `public/audio/`, generando peticiones `HEAD` abortadas; solo opera con pistas subidas por el cliente en Creative Studio.
  5. **Desfase en Supabase remoto:** migraciones `016` y `017` pendientes de ejecutar en producción.
- **Próximo paso recomendado:**
  1. Autenticar GitHub y ejecutar `git push -u origin feat/aurevia-photo-live && git push origin v2.0-estable --force`.
  2. Aplicar migraciones `016` y `017` en Supabase remoto (`npx supabase db push`).
  3. Autorizar un Deploy Preview en Netlify Personal para publicar `ff20bfc`–`09f7859` y probar en iPhone/Android/iPad.

---

## 2. Inventario Completo de Funcionalidades

| Funcionalidad | Clasificación | Evidencia / Observación |
| :--- | :--- | :--- |
| Página comercial (`/`) | **IMPLEMENTADA CON ERRORES MENORES EN PROD** | Build local OK (`ff20bfc`); producción muestra 3 portadas rotas y falta menú hamburguesa móvil. |
| Identidad visual, Brand Studio, Creative Studio, Motion Studio, Audio Studio | **IMPLEMENTADA SIN VERIFICAR E2E EN PROD** | Implementados en `EventVisualEditor.tsx` y `CreativeStudioPanels.tsx`; falta prueba E2E completa con evento real publicado. |
| Editor de invitaciones y Sistema de plantillas | **COMPLETA Y VERIFICADA (LOCAL)** | `4` `TemplateId` base + `8` estilos universales (`UNIVERSAL_STYLE_LIST`) + `InvitationConfig`. |
| Aperturas cinematográficas | **COMPLETA Y VERIFICADA** | `EventIntroOverlay.tsx`, `DemoIntroSequence.tsx` y puertas 3D `XvGlamInvitationView.tsx`. |
| Confirmación de asistencia (RSVP) y campos protegidos | **PARCIALMENTE IMPLEMENTADA EN PROD** | Frontend listo (`EventRSVP.tsx`), migración `017` pendiente en Supabase remoto. |
| Organización de invitados/mesas y Control de ingreso QR | **COMPLETA Y VERIFICADA (LOCAL/DB)** | Migración `007` aplicada en remoto; UI en `GuestsManagerTab`, `TablesManagerTab`, `CheckInTab`. |
| Enlaces personalizados, Códigos QR y Vistas previas WhatsApp | **COMPLETA Y VERIFICADA** | `publicLinks.ts`, `AdminPrintablesPage.tsx`, `seo.ts` (`ogImage`). |
| Aurevia Memories, Galería en vivo, Dedicatorias, Firmas | **COMPLETA Y VERIFICADA (DB)** | Migración `009` aplicada; integrada en `MemoriesPortalPage` y `IntegratedExperiencesHub`. |
| Photo Live (Cámara + Marcos PNG + Composer + Cola offline) | **IMPLEMENTADA SIN VERIFICAR EN DISPOSITIVO FÍSICO** | Compila y funciona en código (`photoComposer.ts`, `CameraCapture.tsx`); requiere HTTPS y prueba física iOS/Android. |
| Grabaciones de voz y Saludo de bienvenida (Voice Memories) | **PARCIALMENTE IMPLEMENTADA EN PROD** | Frontend/RPCs listos (`VoiceMemoriesSection.tsx`, `VoiceModerationPanel.tsx`); migración `017` pendiente en remoto y prueba física pendiente. |
| Asistente de invitados (sin IA) | **COMPLETA Y VERIFICADA (DEMO)** | `EventAssistantWidget.tsx` verificado en `/boda` y demos. |
| Aurevia Play (Trivia, Bingo, Ruleta, Buzzer, Tesoro QR, Batalla, DJ, Ranking) | **COMPLETA Y VERIFICADA (DEMO/DB)** | Migraciones `010`–`012` aplicadas en remoto; verificado en demos `/boda`, `/xv`, `/cumpleanos`. |
| Aurevia Live (Pantalla gigante, Director, Mural audiovisual) | **PARCIALMENTE IMPLEMENTADA EN PROD** | Migraciones `013`–`014` aplicadas; escena `audiovisual_mural` de migración `017` pendiente en remoto. |
| Media Library y Storage Manager | **IMPLEMENTADA SIN VERIFICAR CON VOZ EN PROD** | `AdminStorageManagerPage.tsx` actualizado para `voice_count`/`voice_bytes` (requiere migración `017`). |
| Cotizador comercial, Asesor de planes y Admin comercial | **PARCIALMENTE IMPLEMENTADA EN PROD** | UI V2 lista y verificada en local; migración `016` (seed de precios V2 en `commercial_packages`) pendiente en remoto. |

---

## 3. Auditoría de los Cuatro Planes Comerciales

| Plan | Precio | Servicios y Restricciones | Demo y Enlaces |
| :--- | :--- | :--- | :--- |
| **Invita** | `$49.900 COP` | Invitación, música, apertura, mapa, RSVP + canción sugerida. Excluye fotos colaborativas, voz, mesas, juegos, DJ y pantalla. | `/demo/invita` y `/demo/invita/xv-glam` (*Los XV de Isabella · XV Glam*). Local: `http://192.168.80.28:5173/demo/invita`. |
| **Recuerda** | `$119.900 COP` | Invita + cámara con 3 marcos, galería en vivo, voz, dedicatorias, firmas, QR, descarga. Excluye mesas, juegos, DJ y pantalla. | `/demo/recuerda` (*Boda Valeria y Alejandro · Romantic Cinema*). |
| **Celebra** *(Recomendado)* | `$199.900 COP` | Recuerda (5 marcos) + mesas, ingreso QR, todos los juegos, votaciones DJ, ranking. Excluye pantalla gigante. | `/demo/celebra` (*Los XV de Isabella · Royal Fantasy*). |
| **Impresiona** | `$349.900 COP` | Celebra (8 marcos) + pantalla gigante sincronizada, mural audiovisual, hora loca, 1 sesión técnica. No incluye hardware físico ni operador presencial. | `/demo/impresiona` y `/demo/impresiona/pantalla` (*Golden Night — 40 años*). |

---

## 4. Auditoría de Plantillas

- **Plantillas base (`TemplateId`):** `luxury_classic` (Romantic Cinema), `royal_emerald` (Royal Fantasy), `golden_night` (Golden Night), `xv_glam` (Aurevia XV Glam). **Todas existen realmente** y son editables desde Creative Studio.
- **8 Colecciones Universales (`src/lib/stylePresets.ts`):** `romantic_ivory`, `royal_emerald`, `golden_night`, `royal_sapphire`, `rose_elegance`, `modern_pearl`, `burgundy_prestige`, `botanical_essence`. **Todas existen realmente** y mapean a su `baseTemplateId` + tokens de color/tipografía/movimiento.
- **Independencia:** Los estilos visuales son independientes del plan contratado (`PlanPermissions` / `enabled_modules`) y crear nuevas invitaciones desde `/admin` no requiere modificar código ni redesplegar Netlify.

---

## 5. Estado de Supabase, GitHub y Netlify

- **Supabase (`aurevia-platform`, ref `xaqlpbtobdnqpooostfd`):**
  - **Migraciones aplicadas:** `20261126000001` a `20261126000015`.
  - **Migraciones pendientes en remoto:** `20261127000016_commercial_restructure_seed.sql` y `20261127000017_phase8_voice_memories_rsvp_assistant.sql`.
  - **Buckets:** `aurevia-memories` (fotos `events/{eventId}/originals/...` y miniaturas `thumbs/...`) y `aurevia-private` (marcos `frames/...` y voz `voice/guests/...`, `voice/welcome/...`).
  - **Seguridad:** RLS habilitado por `event_id` y `is_event_owner(event_id)`; tokens opacos con hash SHA-256.
- **GitHub (`origin: https://github.com/braiiner429-byte/AURELIA.git`):**
  - Rama activa `feat/aurevia-photo-live` (`09f7859`, tag `v2.0-estable`), sin cambios sin guardar en el árbol de trabajo, pero **pendiente de `git push`** por autenticación interactiva en Credential Manager.
- **Netlify (`teamId: 6b05e7331d396aa315ab0ea3`, `type_name: Personal`):**
  - Sitios: `aurevia-signature-preview` (`6b09c2d4c6b8a6bad8957dc0`), `aurevia-demo-8cr5` (`6b0859fce2c8abfaca35ce22`), `boda-valeria-alejandro` (`6b060b85063c630d508c879f`).
  - Saldo numérico de créditos no expuesto por MCP; últimos intentos previos al cambio a `Personal` fueron omitidos por créditos excedidos.
  - **Commits locales no publicados en Netlify:** `ff20bfc`, `3f2b507`, `09f7859`.

---

## 6. Preparación Comercial y Hoja de Ruta

- **¿Listo para vender hoy?** **Aún no al 100% sin completar P0.** Faltan las migraciones `016`–`017` en Supabase remoto y publicar `ff20bfc` (que corrige las 3 imágenes rotas en `#paquetes` y `/experiencias`).
- **Hoja de Ruta:**
  - **P0 (Crítico / Bloqueante):** Aplicar migraciones `016` y `017` en Supabase remoto (`supabase db push`); completar `git push` a GitHub; publicar versión estable `v2.0-estable` (previa autorización) para eliminar las 3 imágenes rotas en producción.
  - **P1 (Necesario para vender):** Añadir menú móvil (hamburguesa) en `HomePage.tsx`; asignar `heroPhotoPath` real a las portadas de demos en `demoEventsData.ts`; validar cámara/micrófono y descargas en iPhone/Android físicos bajo HTTPS.
  - **P2 (Diseño y UX):** Subir pistas `.mp3` autorizadas a `public/audio/` para eliminar peticiones `HEAD` fallidas.
  - **P3 (Optimizaciones):** Dividir chunks >500 KB (`EventDirectorPage`, `heic2any`, `index`) con `manualChunks` y añadir tests unitarios/E2E (`vitest` / `playwright`).
  - **P4 (Futuro / Suspendido):** Automatizaciones con n8n e IA (mantenidas suspendidas).

---

## 7. Respuestas Directas

1. **¿Dónde estamos exactamente?** Con la arquitectura V2, los 4 planes, las 4 demos por plan, Photo Live, Voice Memories, Asistente y Aurevia XV Glam implementados y compilando en local (`09f7859`, `v2.0-estable`), pero con las 2 últimas migraciones SQL pendientes en Supabase remoto y 3 commits locales sin publicar en Netlify.
2. **¿Qué tenemos completamente terminado?** El catálogo comercial V2, los 4 planes con permisos reales, el Asesor de Celebración, `XvGlamInvitationView`, la configuración LAN (`dev:lan` / `preview:lan`), el flujo documentado en `DEVELOPMENT_WORKFLOW.md`, y las fases 1–7.7 base en Supabase/código.
3. **¿Qué funcionalidades todavía no funcionan en producción?** Voice Memories, los 5 campos extendidos de RSVP y la escena `audiovisual_mural` en producción (por faltar la migración `017` en Supabase remoto), las 3 portadas de planes en `#paquetes`/`/experiencias` (por faltar publicar `ff20bfc`), y el audio ambiental por defecto (sin `.mp3` en `public/audio/`).
4. **¿Qué cambios no están publicados?** Los commits `ff20bfc` (fix de imágenes y visibilidad en `/experiencias`), `3f2b507` (configuración LAN) y `09f7859` (`DEVELOPMENT_WORKFLOW.md` y `.gemini/rules/aurevia-workflow.md`), además de las migraciones `016` y `017` en Supabase remoto.
5. **¿Cuál debería ser nuestra siguiente tarea?** 1) Subir `feat/aurevia-photo-live` y `v2.0-estable` a GitHub; 2) aplicar las migraciones `016` y `017` en Supabase remoto; 3) publicar un Deploy Preview autorizado en Netlify Personal para validar en iPhone/Android físicos y corregir el menú móvil de `/` y las portadas de demo.
