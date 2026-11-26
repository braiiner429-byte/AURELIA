# AUREVIA — Plataforma Multi-Evento de Invitaciones Digitales

> **Fase 1 (Completada y Verificada):** Infraestructura, Autenticación Administrativa, Base de Datos PostgreSQL con RLS, Storage Privado y Administrador Multi-Evento.

---

## 1. Stack Tecnológico

- **Frontend:** React 18 + TypeScript + Vite 5
- **Estilos:** Tailwind CSS 3 + Tokens de diseño (`Marfil #FAF7F2`, `Oro Champaña #C5A059`, `Verde Esmeralda Profundo #14261F`, `Grafito #1F2421`)
- **Enrutamiento:** React Router v6
- **Estado Remoto / Caché:** TanStack Query v5
- **Backend / Datos / Auth / Storage:** Supabase (`aurevia-platform`, PostgreSQL 17, RLS, Auth + Anonymous Auth, Storage Privado)
- **Despliegue:** GitHub + Netlify (`netlify.toml`)

Consulta el análisis previo y el plan por fases completo en [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## 2. Requisitos Previos

- **Node.js LTS** (`v26.13.1` verificado) y **npm** (`11.20.0` verificado)
- **Supabase CLI** (incluido como dependencia de desarrollo `supabase@3.4.0` vía `npx supabase`)
- Cuenta en [Supabase](https://supabase.com)
- Cuenta en [GitHub](https://github.com) y [Netlify](https://www.netlify.com)

---

## 3. Configuración Local y Comandos

### Paso 1: Instalar dependencias
```bash
cd C:\Users\braiiner\.gemini\antigravity\scratch\aurevia
npm install
```
*(En Windows PowerShell con política de scripts restringida, utiliza `npm.cmd` y `npx.cmd` o ejecuta desde CMD / Git Bash).*

### Paso 2: Variables de entorno (`.env.local`)
El archivo `.env.local` (excluido por `.gitignore`) utiliza las siguientes variables públicas del proyecto `aurevia-platform` (`xaqlpbtobdnqpooostfd`):
```env
VITE_SUPABASE_URL=https://xaqlpbtobdnqpooostfd.supabase.co
VITE_SUPABASE_ANON_KEY=<Publishable Key de Supabase>
VITE_APP_NAME=AUREVIA
VITE_PUBLIC_SITE_URL=http://localhost:5173
```
> **Regla estricta de seguridad:** Nunca agregues `SUPABASE_SERVICE_ROLE_KEY` ni contraseñas privadas en variables `VITE_*` o archivos versionados.

### Paso 3: Comandos disponibles
- `npm run dev` — Inicia servidor local Vite (`http://localhost:5173`)
- `npm run typecheck` — Verifica tipos estrictos con `tsc --noEmit`
- `npm run build` — Verifica TypeScript y genera compilación de producción en `dist/`
- `npm run preview` — Previsualiza el bundle `dist/` localmente

---

## 4. Configuración de Supabase y Migraciones

Proyecto vinculado: **`aurevia-platform`** (`xaqlpbtobdnqpooostfd`, región `us-east-1`, plan Free).

### Migraciones aplicadas en `supabase/migrations/`
1. `20261126000001_phase1_core_schema_and_rls.sql`
   - Tablas con RLS activo: `profiles`, `events`, `event_security_settings`, `event_guest_access`, `event_assets`.
   - Funciones y RPCs `SECURITY DEFINER`: `is_superadmin`, `is_organizer`, `is_event_owner`, `has_event_guest_access`, `set_event_access_pin`, `validate_and_grant_guest_access`, `duplicate_event`.
   - Bucket privado `aurevia-private` (`public = FALSE`, límite `10 MB`, MIME `image/jpeg`, `image/png`, `image/webp`, `application/pdf`).
2. `20261126000002_phase1_test_seed.sql`
   - Función `seed_aurevia_test_events(owner_id)` para generar datos claramente marcados con `is_test_data = TRUE` y prefijo `[TEST]`.
3. `20261126000003_grant_authenticated_privileges.sql`
   - Privilegios mínimos (`GRANT`) para el rol `authenticated`, revocación directa de `anon` / `PUBLIC` sobre tablas sensibles y endurecimiento de `seed_aurevia_test_events`.
4. `20261126000004_promote_primary_admin_and_seed_test_event.sql`
   - Promoción idempotente de `braiiner429@gmail.com` a `superadmin` y siembra de los eventos `[TEST]` (`test-boda-valeria-alejandro` y `test-xv-valentina-luxury`).
5. `20261126000005_fix_rpc_ambiguity_and_update_rls.sql`
   - Corrección de ambigüedad PL/pgSQL (`#variable_conflict use_column`) en `validate_and_grant_guest_access` y trigger `prevent_event_owner_change()` para actualizaciones seguras en `events`.

### Comandos útiles de Supabase CLI
```bash
npx supabase login
npx supabase link --project-ref xaqlpbtobdnqpooostfd
npx supabase migration list --remote
npx supabase db push --remote --dry-run
npx supabase db push --remote --yes
```

---

## 5. Despliegue en GitHub + Netlify

1. Instala Git si aún no está presente en el equipo, inicializa el repositorio y súbelo a GitHub:
   ```bash
   git init
   git add .
   git commit -m "feat(phase1): AUREVIA core multi-event infrastructure, auth, RLS and admin"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/aurevia.git
   git push -u origin main
   ```
2. En **Netlify > Add new project > Import from Git**:
   - Build command: `npm run build`
   - Publish directory: `dist` (configurado en `netlify.toml`).
   - Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_NAME=AUREVIA`.
3. En Supabase **Authentication > URL Configuration**, agrega `https://tu-sitio.netlify.app/**` en **Redirect URLs**.
