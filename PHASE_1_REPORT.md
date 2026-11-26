# AUREVIA — Reporte de Verificación de Fase 1 (`PHASE_1_REPORT.md`)

**Fecha de ejecución:** 2026-11-26  
**Proyecto Supabase:** `aurevia-platform` (Ref: `xaqlpbtobdnqpooostfd`, Región: `us-east-1`, Plan: Free, PostgreSQL `17.12.0.000`)  
**Directorio del proyecto:** `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia`

---

## 1. Resumen de Configuración Realizada

- **Entorno Local y Herramientas:**
  - Node.js `v26.13.1` y npm `11.20.0` instalados y operativos.
  - Supabase CLI `v3.4.0` instalado como dependencia de desarrollo (`npx supabase`).
  - Archivo `.env.local` configurado con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Publishable Key), verificado como excluido en `.gitignore` (`*.local`, `.env.local`).
  - Ninguna clave `service_role` o contraseña administrativa presente en `src/`, `.env.example`, `.env.local` ni migraciones.
- **Configuración en Supabase Dashboard:**
  - **Auth Providers:** Email habilitado; **Allow anonymous sign-ins** habilitado (`"anonymous_users": true` comprobado vía `/auth/v1/settings`); **Confirm email** habilitado.
  - **URL Configuration:** Site URL `http://localhost:5173`; Redirect URLs `http://localhost:5173/**` y `http://127.0.0.1:5173/**`.
  - **Storage:** Bucket `aurevia-private` verificado en Dashboard con `Public bucket = OFF` (`public = false`), límite de `10 MB` y MIME permitidos (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`).
  - **Administrador Principal:** Usuario `braiiner429@gmail.com` creado por el usuario con contraseña privada y promovido a `superadmin` en `public.profiles` mediante la migración `004`.

---

## 2. Migraciones Aplicadas y Correcciones Encontradas en Pruebas Reales

Estado final de `npx supabase migration list --remote`: todas las migraciones locales y remotas sincronizadas (`upToDate`):

1. `20261126000001_phase1_core_schema_and_rls.sql` — Tablas base (`profiles`, `events`, `event_security_settings`, `event_guest_access`, `event_assets`), políticas RLS, RPCs y bucket `aurevia-private`.
2. `20261126000002_phase1_test_seed.sql` — Función `seed_aurevia_test_events(owner_id)` con datos `[TEST]` (`is_test_data = TRUE`).
3. `20261126000003_grant_authenticated_privileges.sql` — **Corrección tras prueba API real (`42501 permission denied`):** al aplicar migraciones vía rol temporal de Supabase CLI, `authenticated` no tenía `GRANT` explícito sobre las tablas de `public`. Se otorgaron privilegios mínimos a `authenticated` manteniendo bloqueado `anon`/`PUBLIC` y aislando `event_security_settings`.
4. `20261126000004_promote_primary_admin_and_seed_test_event.sql` — Promoción de `braiiner429@gmail.com` a `superadmin` y siembra sin duplicados de `test-boda-valeria-alejandro` y `test-xv-valentina-luxury`.
5. `20261126000005_fix_rpc_ambiguity_and_update_rls.sql` — **Corrección tras prueba RPC real (`42702 column reference "event_id" is ambiguous`):** se añadió `#variable_conflict use_column` en `validate_and_grant_guest_access` y se reemplazó la subconsulta en `events_update_owner_only` por el trigger `prevent_event_owner_change()`.

---

## 3. Resultados Reales de Pruebas (API, RLS, Navegador y Compilación)

### A. Pruebas de Seguridad y RLS contra Supabase Real
| Prueba | Resultado Real Observado |
| :--- | :--- |
| Lectura sin sesión (`anon`) sobre `events`, `profiles`, `event_security_settings` | **Bloqueado (`42501 permission denied`)** |
| Registro anónimo (`/auth/v1/signup` `{}`) | **Aprobado** (crea `role: "guest"`, `is_anonymous: true` en `profiles`) |
| Intento de escalada de rol (`PATCH /profiles` con `{"role":"superadmin"}`) | **Bloqueado (`HTTP 400`)** por trigger `prevent_role_escalation()` |
| Intento de crear evento como invitado anónimo (`POST /events`) | **Bloqueado (`HTTP 403 Prohibido`)** por política RLS |
| Lectura directa de `events` sin validación previa | **Retorna `[]`** |
| RPC `validate_and_grant_guest_access('test-boda-valeria-alejandro')` | **Aprobado** (`access_granted: true`, UUID `fffc51b1-2010-47e4-afe5-0ea4de519532`) |
| RPC `validate_and_grant_guest_access('test-xv-valentina-luxury')` (estado `draft`) | **Bloqueado (`[]`)** |

### B. Pruebas Funcionales End-to-End en Navegador (`http://localhost:5173`)
| Flujo Evaluado | Resultado | Consola / Red |
| :--- | :--- | :--- |
| Carga de `/e/test-boda-valeria-alejandro` (evento publicado real) | **Aprobado** (renderiza título, badge `Sesión Anónima Validada`, fecha y salón `[TEST]`) | 0 errores consola / 0 fallos red |
| Carga de `/e/test-xv-valentina-luxury` (borrador) | **Aprobado** (`Evento no disponible`) | 0 errores consola / 0 fallos red |
| Persistencia de sesión administrativa tras recargar `/admin` | **Aprobado** (`braiiner429@gmail.com` permanece autenticado y lista eventos) | 0 errores consola / 0 fallos red |
| Creación de evento (`/admin/events/new`) | **Aprobado** (`[TEST] Gala Prueba Automatizada` creado con UUID `3c37fc62-bad0-46d4-9fe8-125d9f556be9`) | 0 errores consola / 0 fallos red |
| Edición y persistencia tras recarga (`/admin/events/:id`) | **Aprobado** (subtítulo `Verificación de Persistencia` guardado y persistido en PostgreSQL) | 0 errores consola / 0 fallos red |
| Duplicación de evento (`duplicate_event` RPC) | **Aprobado** (generó nuevo UUID `d00153b4-3dd8-4067-90be-26e3f62356c0` y slug `test-gala-duplicada`) | 0 errores consola / 0 fallos red |
| Configuración y eliminación de PIN (`Seguridad & PIN`) | **Aprobado** (`set_event_access_pin` con SHA-256 activado y retirado) | 0 errores consola / 0 fallos red |
| Eliminación y limpieza de eventos temporales de prueba | **Aprobado** (restaurados exactamente los 2 eventos `[TEST]` iniciales) | 0 errores consola / 0 fallos red |
| Cierre de sesión (`Salir`) y bloqueo de `/admin` sin sesión y con sesión anónima | **Aprobado** (redirige a `/admin/login`; con sesión anónima en `/e/...` bloquea `/admin`) | 0 errores consola* |

*\*Nota observada en el HUD del navegador durante el clic en `Salir`: al ejecutarse la redirección inmediata tras cerrar sesión, `POST .../auth/v1/logout?scope=global` registró `net::ERR_ABORTED` en tránsito aunque la sesión local se limpió correctamente.*

### C. Compilación TypeScript y Vite
- Ejecución de `npm.cmd run build` (`tsc --noEmit && vite build`): **0 errores TypeScript** y generación de bundle de producción `dist/` verificada.

---

## 4. Elementos Pendientes / Notas para Fases Posteriores

1. **Git / GitHub:** `git` no está instalado aún en esta máquina Windows. Instalar Git para inicializar el repositorio y conectarlo a GitHub + Netlify cuando se vaya a desplegar la plataforma en la nube.
2. **Prueba interactiva de subida de archivo en `aurevia-private` desde UI:** El bucket privado, políticas RLS y generación de URLs firmadas están implementados en `eventsApi.ts`, `EventDirectorPage.tsx` y la migración `001` (verificado en Dashboard con `Public = OFF`); no se ejecutó una carga de imagen de prueba desde la pestaña `Archivos Privados` en el navegador durante este ciclo.
3. **Limpieza menor opcional:** Ajustar `signOut()` en `AuthContext.tsx` si se desea evitar el aborto visual en red del `POST logout` durante la navegación inmediata.
4. **Fases 2–5:** Permanecen pendientes conforme al alcance autorizado (Motor de plantillas completas, RSVP/Mesas, Galería moderada/Dedicatorias, Pantalla gigante Realtime y Motor universal de juegos).
