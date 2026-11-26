# AUREVIA — Plan de Arquitectura e Implementación Multi-Evento

## 1. Inspección del Entorno y Arquitectura Previa

Antes de construir **AUREVIA**, se inspeccionó el espacio de trabajo en `C:\Users\braiiner\.gemini\antigravity\scratch\`:
1. `mis-xv-luren-sofia/`: Prototipo monoevento Next.js 14 + Supabase (`luren-sofia-xv`) y sistema productivo en Google Apps Script.
2. `eventos-interactivos-pro/` y `plantilla-boda-vip-netlify/`: Demos estáticas independientes en Netlify.

**Decisión de Arquitectura:** Se preservan intactos los proyectos previos y se construye **AUREVIA** como una única aplicación React + Vite + TypeScript y una única base PostgreSQL multi-evento en Supabase (`aurevia-platform`).

---

## 2. Stack Tecnológico

- **Frontend:** React 18 + TypeScript + Vite 5 + Tailwind CSS 3
- **Enrutamiento y Estado:** React Router v6 + TanStack Query v5
- **Validación y Utilidades:** Zod + `qrcode` + `xlsx` + `jsqr` + optimización cliente en Canvas (`imageOptimizer.ts`)
- **BaaS:** Supabase (PostgreSQL 17, RLS, Auth + Anonymous Auth, Storage privado `aurevia-private`)
- **Despliegue:** GitHub + Netlify (`netlify.toml`)

---

## 3. Estado del Plan por Fases

### Fase 1 (Completada): Infraestructura, Auth, Base de Datos y Administrador de Eventos
- Esquema inicial (`profiles`, `events`, `event_security_settings`, `event_guest_access`, `event_assets`), RLS por `owner_id` y `event_id`, bucket privado `aurevia-private`.
- Autenticación administrativa, Dashboard multi-evento, creación, duplicación y PIN SHA-256.

### Fase 2 (Completada): Motor Universal de Plantillas Personalizables
- **Migración `006`:** Separación estricta entre `draft_config` y `published_config`, versionado auditado en `event_config_versions` (`draft_save`, `publish`, `unpublish`), y RPCs `save_event_draft`, `publish_event`, `unpublish_event`, `get_event_preview_for_owner`.
- **Validación Zod (`src/types/template.types.ts`):** Esquema `invitationConfigSchema` con 3 presets comerciales (`luxury_classic`, `royal_emerald`, `golden_night`).
- **Motor Universal (`src/features/templates/components/`):** 10 componentes reutilizables adaptados mediante CSS custom properties (`--ev-*`) + `UniversalInvitationRenderer.tsx`.
- **Editor Visual Split-Screen (`src/features/editor/EventVisualEditor.tsx`):** Edición en tiempo real con vista previa Móvil/Desktop, optimización de imágenes a WebP/JPEG antes de subir a Storage privado y consumo mediante URLs firmadas.
- **Publicación y QR:** Guardado de borrador independiente, Vista Previa Privada (`/admin/events/:eventId/preview`), publicación/despublicación, duplicación y generación de QR PNG/SVG (`EventQrModal.tsx`).

### Fase 3 (Completada): Invitados, Tokens Privados, RSVP, Mesas y Check-in Digital
- **Migraciones `007` y `008`:** Tablas `invitation_groups`, `guests` (con `normalize_guest_name_trigger`), `invitation_tokens` (tokens opacos con hash SHA-256), `rsvp_responses`, `event_tables`, `table_assignments`, `check_ins`, `check_in_audit_logs` y `guest_token_attempts`, todas con RLS estricto por `is_event_owner(event_id)` y acceso de invitados únicamente mediante RPCs `SECURITY DEFINER`.
- **RPCs de Seguridad y Negocio:** `generate_group_invitation_token`, `revoke_group_invitation_token`, `get_guest_invitation_by_token` (con rate limit de 15 intentos cada 5 minutos), `submit_guest_rsvp` (valida fecha límite, consentimiento y cupos autorizados), `assign_guest_to_table` (bloqueo `FOR UPDATE` contra sobreasignación), `perform_guest_check_in`, `revert_guest_check_in` y `resolve_check_in_by_token`.
- **Módulos Frontend:** `src/features/guests/`, `src/features/tables/`, `src/features/checkin/`, integración en `EventDirectorPage.tsx` y `EventRSVP.tsx` + ruta dedicada `/admin/events/:eventId/checkin`.

### Fase 4 (Completada): Galería Fotográfica Colaborativa con Moderación y Libro de Dedicatorias
- Tablas `event_media_settings`, `event_storage_usage`, `media`, `media_variants`, `media_moderation_logs`, `messages`, `album_favorites`, Storage privado por evento y moderación.

### Fase 5 (Completada): AUREVIA PLAY — Motor Universal de Juegos y Experiencias en Tiempo Real
- **Migraciones `010`, `011`, `012`:** Game Engine centralizado (`activities`, `activity_rounds`, `activity_live_state`, `activity_participants`, `game_teams`, `score_transactions` con `idempotency_key`) + Trivia Live, Batalla de Mesas, Bingo Fotográfico 3×3, Ruleta VIP, Cabina DJ Interactiva, Live Buzzer, QR Hunter y Reacciones Live.
- **Rutas:** `/e/:slug/play`, `/e/:slug/play/:activityId`, `/e/:slug/ranking`, `/e/:slug/dj`, `/admin/events/:eventId/play`, `/admin/events/:eventId/play/:activityId`, `/admin/events/:eventId/play/ranking`.

### Fase 6 (Completada): AUREVIA LIVE — Control Center y Pantalla Gigante Sincronizada
- **Migraciones `013` y `014`:** `live_scenes` (15 tipos), `live_program_state` (PREVIEW vs PROGRAM con `revision`), `display_devices` y `display_pairing_tokens` (códigos temporales de 6 caracteres), `live_timelines` / `live_timeline_items`, `live_commands` y `live_audit_logs`.
- **Rutas:** `/screen`, `/screen/:slug`, `/e/:slug/dj-live`, `/admin/events/:eventId/live`.

### Fase 7 (Completada): AUREVIA SIGNATURE — Rediseño Editorial, Modelo Comercial y Optimización
- **Migración `015`:** `commercial_packages`, `commercial_addons`, `customers`, `quotes`, `quote_items`, `orders`, `payments`, `event_entitlements` y RPCs `create_verified_quote`, `register_manual_payment`, `activate_event_entitlements_from_package`.
- **Optimización y SEO:** Code-splitting por rutas (`React.lazy`), Design System `#FAF8F3 / #EDE5D8 / #B99A61 / #193B32 / #202320`, `Cormorant Garamond` + `Manrope`, `robots.txt`, `sitemap.xml`, `/privacidad`, `/terminos` y `/admin/commercial`.

---

## 4. Estructura de Carpetas Actual (Fases 1–3)

```text
aurevia/
├── docs/
│   └── ARCHITECTURE.md
├── supabase/
│   ├── config.toml
│   └── migrations/
│       ├── 20261126000001_phase1_core_schema_and_rls.sql
│       ├── 20261126000002_phase1_test_seed.sql
│       ├── 20261126000003_grant_authenticated_privileges.sql
│       ├── 20261126000004_promote_primary_admin_and_seed_test_event.sql
│       ├── 20261126000005_fix_rpc_ambiguity_and_update_rls.sql
│       ├── 20261126000006_phase2_templates_and_versioning.sql
│       ├── 20261126000007_phase3_guests_rsvp_tables_checkin.sql
│       └── 20261126000008_phase3_fix_token_rate_limit.sql
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── providers.tsx
│   │   └── router.tsx
│   ├── components/
│   │   ├── layout/AdminLayout.tsx
│   │   └── ui/{Badge,Button,Card,Input}.tsx
│   ├── features/
│   │   ├── auth/{AuthContext,LoginPage,ProtectedRoute}.tsx
│   │   ├── checkin/
│   │   │   ├── api/checkinApi.ts
│   │   │   ├── components/CheckInTab.tsx
│   │   │   └── pages/ReceptionCheckInPage.tsx
│   │   ├── dashboard/DashboardPage.tsx
│   │   ├── editor/EventVisualEditor.tsx
│   │   ├── events/
│   │   │   ├── api/eventsApi.ts
│   │   │   ├── components/{DuplicateEventModal,EventForm,EventQrModal}.tsx
│   │   │   └── pages/{EventCreatePage,EventDirectorPage,EventPrivatePreviewPage}.tsx
│   │   ├── guests/
│   │   │   ├── api/guestsApi.ts
│   │   │   ├── components/{GroupFormModal,GuestsManagerTab,ImportGuestsModal}.tsx
│   │   │   └── utils/excelCsv.ts
│   │   ├── public/{HomePage,PublicEventGatePage}.tsx
│   │   ├── tables/
│   │   │   ├── api/tablesApi.ts
│   │   │   └── components/TablesManagerTab.tsx
│   │   └── templates/components/
│   │       ├── {EventCover,EventCountdown,EventMessage,EventLocation}.tsx
│   │       ├── {EventSchedule,EventDressCode,EventGiftInfo,EventGallery}.tsx
│   │       ├── {EventRSVP,EventFooter,TemplateOrnament,UniversalInvitationRenderer}.tsx
│   ├── lib/{imageOptimizer,queryClient,supabase,utils}.ts
│   ├── types/{database.types,event.types,rsvp.types,template.types}.ts
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── .env.example
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── PHASE_1_REPORT.md
├── PHASE_2_REPORT.md
├── PHASE_3_REPORT.md
├── README.md
└── tsconfig.json
```

---

## 5. Mapa de Rutas

| Ruta | Acceso | Propósito |
| :--- | :--- | :--- |
| `/` | Público | Portada institucional AUREVIA |
| `/admin/login` | Público | Autenticación y registro de organizadores |
| `/admin` | Protegido (Admin) | Dashboard central multi-evento |
| `/admin/events/new` | Protegido (Admin) | Creación con selector de plantilla comercial |
| `/admin/events/:eventId` | Protegido (Owner) | Director del evento (Editor, Invitados & RSVP, Mesas, Check-in, Seguridad, Storage, Versiones) |
| `/admin/events/:eventId/preview` | Protegido (Owner) | Vista previa privada del borrador (`draft_config`) |
| `/admin/events/:eventId/checkin` | Protegido (Owner) | Pantalla dedicada de recepción y check-in QR/manual |
| `/e/:slug` | Invitado (Auth Anónimo + `?t=` opcional) | Renderizado público de `published_config`, RSVP privado, buscador de mesa y pase QR |
