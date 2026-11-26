# AUREVIA — Reporte de Verificación de Fase 2 (`PHASE_2_REPORT.md`)

**Fecha de ejecución:** 2026-11-26  
**Proyecto Supabase:** `aurevia-platform` (`xaqlpbtobdnqpooostfd`)  
**Commit de restauración previo a Fase 2:** `5e1c200` (`chore(phase1): restore point - infrastructure, auth, RLS and admin verified`)

---

## 1. Cierre de Pendientes de Fase 1

- **Git instalado y punto de restauración:** Se instaló Git `2.56.1`, se inicializó el repositorio y se creó el commit base `5e1c200` excluyendo `.env.local` y `node_modules/`.
- **Storage Privado (`aurevia-private`) verificado:**
  - Se comprobó vía API que un invitado anónimo recibe rechazo al intentar subir directamente a `aurevia-private` (`ANON_STORAGE_UPLOAD_BLOCKED`).
  - Se comprobó desde UI la subida de imágenes optimizadas, generación de URLs firmadas temporales (`createSignedUrls`) y eliminación real de objetos (`Archivos Privados`).

---

## 2. Funcionalidades Implementadas en Fase 2

### A. Base de Datos y Versionado (`20261126000006_phase2_templates_and_versioning.sql`)
- Nuevas columnas en `public.events`: `template_id`, `draft_config`, `published_config`, `published_version`, `published_at`.
- Nueva tabla `public.event_config_versions` con RLS por propietario (`is_event_owner(event_id)`).
- Nuevas RPCs `SECURITY DEFINER`:
  - `save_event_draft`: persiste cambios de borrador sin modificar `published_config`.
  - `publish_event`: congela `draft_config` en `published_config`, incrementa `published_version` y registra versión.
  - `unpublish_event`: devuelve el evento a `draft` ocultándolo inmediatamente del acceso público.
  - `get_event_preview_for_owner`: vista previa privada protegida por `is_event_owner`.
  - Actualización de `duplicate_event` y `validate_and_grant_guest_access` (devuelve `published_config`).

### B. Motor Universal, 3 Plantillas y Editor Visual
- **Esquema Zod & Tokens (`src/types/template.types.ts`):** Validación estricta de `InvitationConfig`, colores hex, URLs, cronograma y orden de secciones.
- **3 Plantillas Comerciales:** `Luxury Classic` (Bodas), `Royal Emerald` (XV Años con ornamentos botánicos SVG discretos) y `Golden Night` (Cumpleaños/Aniversarios nocturno).
- **10 Componentes Reutilizables (`src/features/templates/components/`):** `EventCover`, `EventCountdown`, `EventMessage`, `EventLocation`, `EventSchedule`, `EventDressCode`, `EventGiftInfo`, `EventGallery` (con visor lightbox), `EventRSVP` (punto de extensión Fase 3 sin simulación) y `EventFooter`.
- **Editor Visual Split-Screen (`src/features/editor/EventVisualEditor.tsx`):** Panel de configuración por 6 subpestañas + Vista Previa en tiempo real (Móvil / Desktop).
- **Optimización Móvil de Imágenes (`src/lib/imageOptimizer.ts`):** Compresión cliente a WebP/JPEG antes de subir al bucket privado.
- **Publicación y QR (`src/features/events/components/EventQrModal.tsx`):** Modal con QR descargable en PNG y SVG, copia de enlace y Vista Previa Privada (`/admin/events/:eventId/preview`).

---

## 3. Archivos Creados / Modificados en Fase 2

- **Migración:** `supabase/migrations/20261126000006_phase2_templates_and_versioning.sql`
- **Tipos y Utilidades:** `src/types/template.types.ts`, `src/types/event.types.ts`, `src/types/database.types.ts`, `src/lib/imageOptimizer.ts`, `src/index.css`
- **Plantillas:** `src/features/templates/components/{TemplateOrnament,EventCover,EventCountdown,EventMessage,EventLocation,EventSchedule,EventDressCode,EventGiftInfo,EventGallery,EventRSVP,EventFooter,UniversalInvitationRenderer}.tsx`
- **Editor y Páginas:** `src/features/editor/EventVisualEditor.tsx`, `src/features/events/components/EventQrModal.tsx`, `src/features/events/pages/{EventCreatePage,EventDirectorPage,EventPrivatePreviewPage}.tsx`, `src/features/events/api/eventsApi.ts`, `src/features/public/PublicEventGatePage.tsx`, `src/app/router.tsx`
- **Dependencias añadidas:** `qrcode`, `@types/qrcode`

---

## 4. Resultados Reales de Pruebas (3 Eventos Independientes + Seguridad)

| Caso Probado | Resultado Real Observado |
| :--- | :--- |
| **Evento 1 (`Luxury Classic`):** `[TEST] Boda Luxury Classic` (`94667cf4-0852-42f3-ae18-5fadc4f9d34b`, `/e/test-p2-luxury-classic`) | Creado con `is_test_data=true`, personalizado (`Camila & Mateo`, `C & M`), portada subida a `aurevia-private` y optimizada a `.webp`, reordenamiento de secciones, guardado y persistencia tras recarga verificados. Vista previa privada verificada. Publicado `v1`, posterior edición de borrador `(Borrador v2)` no afectó a `/e/test-p2-luxury-classic`. Modal QR PNG verificado. |
| **Evento 2 (`Royal Emerald`):** `[TEST] XV Royal Emerald` (`879e61dc-3731-4256-8b47-d45bd0d617bd`, `/e/test-p2-royal-emerald`) | Creado con plantilla `Royal Emerald`, portada y foto de galería subidas al Storage privado con URLs firmadas; eliminación de imagen de galería probada desde `Archivos Privados`; publicado `v1` y verificado en ruta pública. |
| **Evento 3 (`Golden Night`):** `[TEST] Gala Golden Night` (`5e3fb6ec-fd9a-410f-828f-94e47a147a25`, `/e/test-p2-golden-night`) | Verificado bloqueo mientras estaba en borrador (`Evento no disponible`), publicado (`v1`), despublicado (volvió a bloquear `/e/...`), duplicado (`duplicate_event`), y republicado. |
| **Bug detectado y corregido:** `EventDirectorPage.tsx` | Al eliminar un evento duplicado, `invalidateQueries` disparaba un refetch que retornaba `null` antes de navegar (`TypeError: Cannot read properties of null (reading 'status')`). Se corrigió usando `removeQueries` antes de navegar y guardas explícitas; re-verificado eliminando `test-p2-delete-check` con **0 errores de consola**. |
| **Aislamiento y Auth Anónimo:** | Tras cerrar sesión (`Salir`), se verificó redirección de `/admin` a `/admin/login`. Como invitado anónimo (`signInAnonymously()`), cada uno de los 3 slugs renderizó su tema e imagen firmada aislada (`200 OK`, 0 errores), mientras `/admin` y `/admin/events/.../preview` permanecieron bloqueados. |

---

## 5. Pendientes / Siguientes Fases

1. **GitHub remoto:** El repositorio Git local está listo, pero no se ha conectado a un remoto de GitHub en esta fase (pendiente de URL de repositorio del usuario para `git remote add origin` + despliegue en Netlify).
2. **Fases 3–5 (No iniciadas por restricción de alcance):** RSVP interactivo y mesas (Fase 3), galería colaborativa de invitados con moderación y dedicatorias Realtime (Fase 4), y pantalla gigante + motor de juegos (Fase 5).
