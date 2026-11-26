# AUREVIA — Plataforma Multi-Evento de Invitaciones Digitales

> **Fase 1 & Fase 2 (Completadas y Verificadas):** Infraestructura, Autenticación, Base de Datos con RLS, Storage Privado, Administrador Multi-Evento y **Motor Universal de Plantillas Personalizables**.

---

## 1. Stack Tecnológico

- **Frontend:** React 18 + TypeScript + Vite 5
- **Estilos:** Tailwind CSS 3 + CSS Variables dinámicas (`Marfil #FAF7F2`, `Oro Champaña #C5A059`, `Verde Esmeralda Profundo #14261F`, `Grafito #1F2421`)
- **Enrutamiento:** React Router v6
- **Estado Remoto / Caché:** TanStack Query v5
- **Validación:** Zod + Tipado estricto TypeScript
- **QR:** `qrcode` (generación local PNG y SVG)
- **Backend / Datos / Auth / Storage:** Supabase (`aurevia-platform`, PostgreSQL 17, RLS, Auth + Anonymous Auth, Storage Privado con URLs firmadas)
- **Despliegue:** GitHub + Netlify (`netlify.toml`)

Consulta el análisis previo y la arquitectura detallada por fases en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## 2. Funcionalidades Implementadas (Fases 1 y 2)

### Fase 1: Núcleo Multi-Evento y Seguridad
- Autenticación administrativa (`/admin/login`) con bloqueo estricto para sesiones no autorizadas o anónimas en `/admin/*`.
- Dashboard central (`/admin`) con métricas, filtros por estado, búsqueda y carga controlada de datos `[TEST]`.
- Creación (`/admin/events/new`), edición, duplicación segura (`duplicate_event` RPC), eliminación y PIN opcional con hash SHA-256 (`set_event_access_pin`).
- Bucket privado `aurevia-private` (`public = false`) aislado por prefijo `<event_id>/...` y servido mediante URLs firmadas.

### Fase 2: Motor Universal de Plantillas y Editor Visual
- **Editor Visual Split-Screen (`/admin/events/:eventId`):** Panel de configuración por pestañas + vista previa en vivo con selector **Móvil / Desktop**.
- **3 Plantillas Comerciales Configurables:**
  1. **Luxury Classic** (Bodas: marfil, oro champaña y tipografía serif).
  2. **Royal Emerald** (XV Años: verde esmeralda profundo, dorado metálico y ornamentos botánicos discretos).
  3. **Golden Night** (Cumpleaños y Aniversarios: negro, grafito y dorado elegante).
- **10 Componentes Universales Reutilizables:** `EventCover`, `EventCountdown`, `EventMessage`, `EventLocation`, `EventSchedule`, `EventDressCode`, `EventGiftInfo`, `EventGallery`, `EventRSVP` (punto de extensión Fase 3) y `EventFooter`.
- **Personalización Total sin Código:** Colores, tipografías, animaciones, fotografías optimizadas para móvil (`imageOptimizer.ts`), logotipo/monograma, cronograma dinámico, código de vestimenta, regalos, activación y reordenamiento de secciones.
- **Separación Borrador vs Publicación + Versionado:** Guardar borrador (`save_event_draft`), Vista Previa Privada (`/admin/events/:eventId/preview`), Publicar (`publish_event`), Despublicar (`unpublish_event`), historial en `event_config_versions`, enlace público y código QR descargable en PNG/SVG.

---

## 3. Requisitos Previos y Comandos Locales

- **Node.js LTS** (`v26.13.1` verificado), **npm** (`11.20.0`), **Git** (`2.56.1`) y **Supabase CLI** (`supabase@3.4.0` vía `npx supabase`).

```bash
cd C:\Users\braiiner\.gemini\antigravity\scratch\aurevia
npm install
npm run dev       # Servidor local Vite en http://localhost:5173
npm run typecheck # Verificación TypeScript (tsc --noEmit)
npm run build     # Typecheck + compilación de producción en dist/
```
*(En Windows PowerShell con política de scripts restringida, utiliza `npm.cmd` y `npx.cmd` o ejecuta desde CMD / Git Bash).*

### Variables de entorno (`.env.local`, excluido por `.gitignore`)
```env
VITE_SUPABASE_URL=https://xaqlpbtobdnqpooostfd.supabase.co
VITE_SUPABASE_ANON_KEY=<Publishable Key de Supabase>
VITE_APP_NAME=AUREVIA
VITE_PUBLIC_SITE_URL=http://localhost:5173
```
> **Regla estricta de seguridad:** Nunca agregues `SUPABASE_SERVICE_ROLE_KEY` ni contraseñas privadas en variables `VITE_*` o archivos versionados.

---

## 4. Migraciones de Supabase Aplicadas (`supabase/migrations/`)

Proyecto vinculado: **`aurevia-platform`** (`xaqlpbtobdnqpooostfd`, región `us-east-1`, plan Free).

1. `20261126000001_phase1_core_schema_and_rls.sql` — Tablas base, RLS, RPCs y bucket `aurevia-private`.
2. `20261126000002_phase1_test_seed.sql` — Siembra controlada `[TEST]`.
3. `20261126000003_grant_authenticated_privileges.sql` — Privilegios mínimos para `authenticated` y revocación directa de `anon`.
4. `20261126000004_promote_primary_admin_and_seed_test_event.sql` — Promoción idempotente de `braiiner429@gmail.com` a `superadmin`.
5. `20261126000005_fix_rpc_ambiguity_and_update_rls.sql` — Corrección en `validate_and_grant_guest_access` y trigger `prevent_event_owner_change`.
6. `20261126000006_phase2_templates_and_versioning.sql` — Columnas `template_id`, `draft_config`, `published_config`, `published_version`, tabla `event_config_versions`, y RPCs `save_event_draft`, `publish_event`, `unpublish_event` y `get_event_preview_for_owner`.

```bash
npx supabase migration list --remote
npx supabase db push --remote --dry-run
npx supabase db push --remote --yes
```

---

## 5. Despliegue en GitHub + Netlify

1. Crea un repositorio en GitHub y vincula el remoto (`git remote add origin ... && git push -u origin main`).
2. En **Netlify > Import from Git**: Build command `npm run build`, Publish directory `dist` (`netlify.toml`), Environment variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_NAME=AUREVIA`.
3. En Supabase **Authentication > URL Configuration**, agrega `https://tu-sitio.netlify.app/**` en **Redirect URLs**.
