# SESSION STATUS — 2026-11-28

- **Rama activa:** `feat/aurevia-play-v2` (desarrollo exclusivamente local — **NO** publicado en Netlify, **NO** fusionado a `master`).
- **Puntos de recuperación locales:**
  - `backup-play-v2-pre-signature`
  - `backup-experiencias-pre-redesign`
  - `backup-play-v2-pre-studio-client`
  - `backup-pre-play-v2-unification`
- **Producción actual (intacta):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto en migraciones `001`–`018`; sin modificaciones en producción ni en el evento publicado de referencia `ANDRES PEREZ` (`71c18615-d819-431d-a50f-bc2009bdf3ad`).
- **Avances locales completados hoy:**
  1. **Aurevia Social — Signature Social Experience (Recuperado y completado en local):**
     - **Punto encontrado del desarrollo anterior:** Existían `supabase/migrations/019_aurevia_social.sql`, `src/features/social/` (`types.ts`, `guestSession.ts`, `socialApi.ts`, `AureviaSocialStudioPanel.tsx`, `AureviaSocialPage.tsx`) e integración en Studio/Router/Invitaciones, con 11 errores de TypeScript en `socialApi.ts` y sin el módulo de Historias agrupadas ni Favoritas.
     - **Funcionalidades completadas:**
       - Corrección de tipos en `src/types/database.types.ts` (`media_reactions`, `media_comments`, RPCs `toggle_media_reaction`, `add_media_comment`, `delete_own_media_comment`) y `src/features/social/socialApi.ts`.
       - **Historias de invitados agrupadas por participante** (`src/features/social/components/StoriesRow.tsx`, `StoryViewer.tsx`, `socialStorage.ts`): círculo inicial *"Tu historia"* (+ cámara Photo Live), agrupación única por autor (borde dorado si hay fotos sin ver, neutro si todas vistas, reactivación de borde dorado al subir nueva foto), estado vacío sin participantes ficticios, visor inmersivo a pantalla completa (`object-contain`, avance 5s, pausa al mantener/ocultar pestaña, swipe/tap, corazón sincronizado con muro/galería).
       - **Favoritas privadas por participante** (`useSocialFavorites` en `socialStorage.ts`) integradas en Muro, Gran Galería (filtro *Favoritas* + cuadrícula móvil de 3 columnas), Visor Lightbox, Visor de Historias y Perfil.
       - **Muro, Dedicatorias y Navegación:** aviso discreto de nuevas fotos sin salto de scroll, título *"Palabras que se quedan"*, botón central destacado de *Cámara* y botón comercial *"Entrar a nuestra celebración"* en `IntegratedExperiencesHub.tsx`.
       - **Activación independiente y Studio:** interruptor *"Habilitar Aurevia Social en este evento"* (desactivado por defecto) + toggles de Historias, Favoritas, Muro, Galería, Cámara, Reacciones, Comentarios, Dedicatorias, Aurevia Live, Descargas y Moderación en `AureviaSocialStudioPanel.tsx`.
     - **Archivos principales modificados/creados:**
       - `src/features/social/components/StoriesRow.tsx`, `src/features/social/components/StoryViewer.tsx`, `src/features/social/socialStorage.ts`
       - `src/features/social/pages/AureviaSocialPage.tsx`, `src/features/social/components/AureviaSocialStudioPanel.tsx`, `src/features/social/socialApi.ts`, `src/features/social/types.ts`
       - `src/types/database.types.ts`, `src/features/templates/components/IntegratedExperiencesHub.tsx`
       - `supabase/migrations/019_aurevia_social.sql` (migración local pendiente de aplicar únicamente cuando se decida actualizar Supabase remoto; no aplicada en producción).
     - **Pendiente / Limitaciones reales:** Verificación física en navegador (flujo completo E2E con pruebas manuales del propietario) y aplicación futura de `019_aurevia_social.sql` en Supabase cuando corresponda.
     - **Rutas exactas para probar Aurevia Social:**
       - Aurevia Social Demo (`Valeria & Alejandro`): `http://localhost:5173/social/valeria-alejandro` · LAN: `http://192.168.80.28:5173/social/valeria-alejandro`
       - Aurevia Social Demo Catálogo: `http://localhost:5173/demo/social`
       - Aurevia Studio Local (interruptor y moderación): `http://localhost:5173/local/studio`
     - **Estado de typecheck y build:** `npm run build` (`tsc --noEmit && vite build`) aprobado con `0` errores.
     - **Hotfix parpadeo fotográfico (2026-11-29):** Memoizado `useResolvedSocialEvent` en `src/features/social/socialApi.ts` y protegido `loadingFeed` en `src/features/social/pages/AureviaSocialPage.tsx` (`loadedEventIdRef`) para evitar el bucle de renderizado y re-montaje de imágenes en `/social/valeria-alejandro`.
     - **Consolidación Final y Preparación para Publicación (2026-11-29):**
       - Retiradas las referencias comerciales obsoletas a «Aurevia Memories» sustituyéndolas por **Aurevia Social** en `brandConfig.ts`, `experiencesCatalog.ts` (`/experiencias` → `/demo/social`), `LegalPages.tsx`, `SceneRenderer.tsx`, `AdminMediaModerationPage.tsx`, `AdminMessagesModerationPage.tsx` y `AdminPrintablesPage.tsx`, conservando intactos el plan comercial **Recuerda**, precios, Storage (`aurevia-memories`), tablas, migraciones y redirecciones compatibles (`/e/:slug/memories`, `/e/:slug/gallery`, `/e/:slug/camara`, `/e/:slug/messages` → `AureviaSocialPage`).
       - Estructura comercial consolidada en **Aurevia Invite · Aurevia Guest · Aurevia Social · Aurevia Play · Aurevia Live · Aurevia Studio** (con Photo Live como motor fotográfico compartido).
       - **Migraciones pendientes para producción:** `supabase/migrations/019_aurevia_social.sql` (no aplicada en Supabase remoto; mantener hasta aprobación final).
       - **Bloqueos reales antes de publicar:** Ejecutar pruebas manuales del propietario en local y aplicar `019_aurevia_social.sql` en Supabase antes de desplegar a Netlify.
     - **Simplificación Premium de `/experiencias` (2026-11-29):** Rediseñada `DemoHubPage.tsx`, `ShowroomStylePreviewModal.tsx` y `experiencesCatalog.ts` a 4 secciones exclusivas (*Portada*, *Colecciones Aurevia* con portadas uniformes `4:5` y botón único *Ver demostración*, *Experiencias Exclusivas* con Aurevia Social/Play/Live y *Planes y Precios* con cotización directa integrada por WhatsApp).
     - **Aurevia Studio — Editor Dinámico según Plan y Módulos (2026-11-29):** Eliminada la pestaña independiente *Marcos fotográficos* de `EventVisualEditor.tsx` e integrada como subsección *2. Cámara y marcos fotográficos* dentro de `AureviaSocialStudioPanel.tsx`; añadido el paso inicial *Seleccionar plan y personalizar servicios* (*Invita / Recuerda / Celebra / Impresiona* + módulos editables) en `EventCreatePage.tsx`; reorganizado `EventDirectorPage.tsx` en 3 grupos compactos (*1. Diseño y contenido*, *2. Módulos habilitados* dinámicos y *3. Entrega del evento*) preservando compatibilidad y datos de eventos existentes.
     - **Aurevia — Homepage Signature Experience (2026-11-29):** Rediseñada `HomePage.tsx` y `index.css` (`http://localhost:5173/`) con navegación flotante animada (*Inicio / Experiencias / Diseños / Planes* + *Cotizar mi celebración*), portada cinematográfica con zoom ambiental lento, presentación editorial de *Aurevia Social / Play / Live*, curaduría 4:5 de *Colecciones* conectada a `/experiencias` y cierre comercial con planes reales y WhatsApp, respetando `prefers-reduced-motion`.
     - **Actualización y Unificación de Demostraciones (2026-11-29):** Reemplazados los portales y pantallas V1 obsoletos en `DemoEventPortalPage.tsx` y `DemoBigScreenPage.tsx` para reutilizar 100% los componentes oficiales actuales (`UniversalInvitationRenderer`, `AureviaSocialPage`, `PlayV2GuestPortal` con simulador acelerado aislado y `PlayV2TvPage` 16:9 + escenas Aurevia Live); resueltas y pobladas con semillas coherentes las 6 celebraciones (`boda`, `xv`, `cumpleanos`, `baby-shower`, `graduacion`, `corporativo`) y los 4 planes (`invita`, `recuerda`, `celebra`, `impresiona`) en `socialApi.ts` y `eventResolver.ts`.
     - **Eliminación Definitiva del Módulo Fotográfico Anterior (2026-11-29):** Retirado por completo el bloque descartado (*«Nuestra noche, tus recuerdos / Una historia contada a través de tus fotografías / Comparte tu momento / Captura el momento»*) de `EventGallery.tsx`, `EventCover.tsx`, `UniversalInvitationRenderer.tsx`, `PublicEventGatePage.tsx`, `InvitationBottomNav.tsx`, `AssistantAndRsvpEditor.tsx`, `PhotoFrameEditor.tsx` y `router.tsx`; unificado el acceso en un único bloque oficial de **Aurevia Social** (`IntegratedExperiencesHub.tsx`) visible exclusivamente cuando el módulo está habilitado en Studio.
     - **Siguiente paso exacto:** Probar manualmente en `http://localhost:5173/social/valeria-alejandro` y `/local/studio` (activar/desactivar Social, subir foto desde *Tu historia*, verificar borde dorado, visor, reacción sincronizada y filtro *Favoritas*) antes de realizar commit local.
  2. **Unificación Definitiva de Aurevia Play V2 e Integración Comercial (`AUREVIA_UNIFICATION_REPORT.md`):**
     - **Aurevia Play V2 como versión oficial única y módulo opcional:** desactivado por defecto (`enabled: false`) en toda nueva invitación, controlado exclusivamente por el administrador autorizado de Aurevia, conservando borradores al desactivar antes de iniciar y exigiendo cierre seguro si hay sesión en vivo activa.
     - **Retiro comercial de Play V1:** eliminadas pantallas y enlaces duplicados de Bingo/Ruleta/Cabina DJ antigua del flujo comercial, con redirecciones compatibles hacia Aurevia Play V2 y servicio centralizado `buildEventPlayAccessLinks` en `src/lib/publicLinks.ts`.
     - **Reorganización de Studio en 7 subsecciones:** `1. Configuración general`, `2. Editor de preguntas y juegos`, `3. Banco de preguntas`, `4. Horarios y desbloqueos`, `5. Premios y podio`, `6. Vista previa` y `7. Accesos del evento`.
     - **Prueba A (sin Play) y Prueba B (con Play) verificadas de extremo a extremo:** herencia visual real (`Golden Night`, `Royal Sapphire`), acreditación continua desde RSVP, bloqueo de acceso público cuando Play está deshabilitado, aislamiento entre eventos y sincronización móvil/iPad/TV 1920×1080/LAN.
  2. **Reparación de Accesos, Sincronización LAN y Laboratorio Aurevia Play (`/demo/play/lab`):**
     - `eventResolver.ts` (`useResolvedPlayEvent`) con soporte por `slug` y `UUID`, puente LAN de desarrollo (`vite.config.ts` + `lanSyncClient.ts`) y Laboratorio interactivo en `/demo/play/lab`.
  3. **Aurevia Play V2 — Studio, Game Editor & Client Experience (`AUREVIA_PLAY_STUDIO_CLIENT_REPORT.md`).**
  4. **Rediseño Estratégico del Showroom `/experiencias` (`EXPERIENCIAS_SHOWROOM_COMPARISON.md`).**
- **Build y Typecheck:** `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Servidor local LAN activo (`0.0.0.0:5173`, IP real `192.168.80.28`):**
  - Aurevia Studio Local: `http://localhost:5173/local/studio` · LAN: `http://192.168.80.28:5173/local/studio`
  - Laboratorio Aurevia Play: `http://localhost:5173/demo/play/lab` · LAN: `http://192.168.80.28:5173/demo/play/lab`
  - Evento Demo Aislado (`Valeria & Alejandro`): `http://localhost:5173/play/valeria-alejandro` · LAN: `http://192.168.80.28:5173/play/valeria-alejandro`
  - Play Control (`Valeria & Alejandro`): `http://localhost:5173/play/valeria-alejandro/control?dj=dj_valeria_alejandro_2027`
  - Play TV 16:9 (`Valeria & Alejandro`): `http://localhost:5173/play/valeria-alejandro/tv?tv=tv_valeria_alejandro_2027`
  - Portal Cliente («Mi celebración»): `http://localhost:5173/mi-celebracion/valeria-alejandro?k=cl_valeria_alejandro_2027`
