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
- **Validación y Utilidades:** Zod + `qrcode` + optimización cliente en Canvas (`imageOptimizer.ts`)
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

### Fase 3 (Pendiente): Confirmación de Asistencia (RSVP) y Gestión de Mesas
- Tablas `event_tables` y `guest_rsvps` con RLS por `event_id` y sesión anónima + restricción anti-duplicados.

### Fase 4 (Pendiente): Galería Fotográfica Colaborativa con Moderación y Libro de Dedicatorias
- Tablas `event_photos` y `guestbook_entries`, Storage privado por evento, moderación y Realtime.

### Fase 5 (Pendiente): Pantalla Gigante en Tiempo Real y Motor Universal de Juegos
- Ruta `/screen/:slug` en vivo y motor de juegos/trivias con restricciones anti-duplicados.

---

## 4. Estructura de Carpetas Actual (Fases 1–2)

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
│       └── 20261126000006_phase2_templates_and_versioning.sql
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
│   │   ├── dashboard/DashboardPage.tsx
│   │   ├── editor/EventVisualEditor.tsx
│   │   ├── events/
│   │   │   ├── api/eventsApi.ts
│   │   │   ├── components/{DuplicateEventModal,EventForm,EventQrModal}.tsx
│   │   │   └── pages/{EventCreatePage,EventDirectorPage,EventPrivatePreviewPage}.tsx
│   │   ├── public/{HomePage,PublicEventGatePage}.tsx
│   │   └── templates/components/
│   │       ├── {EventCover,EventCountdown,EventMessage,EventLocation}.tsx
│   │       ├── {EventSchedule,EventDressCode,EventGiftInfo,EventGallery}.tsx
│   │       ├── {EventRSVP,EventFooter,TemplateOrnament,UniversalInvitationRenderer}.tsx
│   ├── lib/{imageOptimizer,queryClient,supabase,utils}.ts
│   ├── types/{database.types,event.types,template.types}.ts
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
| `/admin/events/:eventId` | Protegido (Owner) | Director del evento + Editor Visual split-screen + Publicación/QR |
| `/admin/events/:eventId/preview` | Protegido (Owner) | Vista previa privada del borrador (`draft_config`) |
| `/e/:slug` | Invitado (Auth Anónimo) | Renderizado público de `published_config` con URLs firmadas |
