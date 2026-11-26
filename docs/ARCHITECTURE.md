# AUREVIA — Plan de Arquitectura e Implementación Multi-Evento

## 1. Inspección del Entorno y Arquitectura Actual (Pre-Implementación)

Antes de construir **AUREVIA**, se inspeccionó el espacio de trabajo actual en `C:\Users\braiiner\.gemini\antigravity\scratch\`:

1. **`mis-xv-luren-sofia/` (Prototipo Legacy Monoevento):**
   - Stack: Next.js 14 (App Router), Tailwind CSS, TypeScript y un esquema inicial de Supabase (`supabase/migrations/20261110000001..000003`) junto con una implementación paralela productiva en Google Apps Script (`Codigo_Limpio.gs`, `Index.html`).
   - **Brechas arquitectónicas detectadas frente a AUREVIA:**
     - Diseño pensado para un único evento (`luren-sofia-xv`) y administradores globales (`is_admin()` sin `owner_id` por evento).
     - Bucket de Storage configurado como `public = true` (`event-photos`), sin URLs firmadas.
     - Autenticación de invitados mediante cookies HMAC personalizadas en API Routes de Next.js en lugar de Supabase Anonymous Auth + RLS directo.
     - No usa Vite + React Router + TanStack Query ni está preparado para despliegue SPA multi-evento en Netlify.
2. **`eventos-interactivos-pro/` (Catálogo Comercial Estático):**
   - Contiene demos HTML estáticas independientes (`demo_boda_andrea_carlos.html`, `demo_xv_anos_rosa_gold.html`, `boda_completa_elegante.html`), generador de tarjetas QR y dossiers PDF desplegados en Netlify (`eventos-interactivos-pro.netlify.app`).
3. **`plantilla-boda-vip-netlify/` (Plantilla Híbrida):**
   - Frontend estático en Netlify (`boda-valeria-alejandro.netlify.app`) conectado por `fetch` a Google Apps Script (`Codigo_API_Eventos.gs`). Funciona como sitio independiente por cliente.

**Decisión de Arquitectura:** Se mantienen intactos los proyectos anteriores (sin eliminar ni romper nada existente) y se construye **AUREVIA** desde cero en un repositorio limpio (`aurevia/`) como **una única aplicación SPA modular y una única base de datos PostgreSQL multi-evento** en Supabase.

---

## 2. Stack Tecnológico Obligatorio

- **Frontend:** React 18 + TypeScript + Vite
- **Estilos & Tokens:** Tailwind CSS + CSS Variables (`Marfil #FAF7F2`, `Oro Champaña #C5A059`, `Verde Esmeralda Profundo #14261F`, `Grafito #1F2421`)
- **Enrutamiento:** React Router v6+
- **Estado Remoto / Caché:** TanStack Query v5
- **Backend as a Service (BaaS):** Supabase (PostgreSQL, Auth, Storage privado, Realtime)
- **Despliegue & Control de Versiones:** Netlify (`netlify.toml`) + GitHub

---

## 3. Plan de Implementación por Fases

### Fase 1 (Alcance Actual): Infraestructura, Auth, Base de Datos y Administrador de Eventos
- Inicialización de proyecto Vite + React + TypeScript + Tailwind CSS + React Router + TanStack Query.
- Configuración de Supabase Client tipado (`src/lib/supabase.ts`), variables de entorno (`.env.example`) y protección contra exposición de credenciales privadas.
- Esquema SQL inicial y RLS multi-evento desde la Migración 1 (`profiles`, `events`, `event_guest_access`, `event_assets`), Storage privado (`aurevia-private`) y RPCs de seguridad (`duplicate_event`, `validate_and_grant_guest_access`).
- Datos de prueba claramente marcados (`is_test_data = true`) y documentados.
- **Módulo 1:** Autenticación administrativa (`/admin/login`, `/admin/register`) con rutas protegidas (`AdminGuard`).
- **Módulo 2:** Dashboard central (`/admin`) con métricas reales de eventos del propietario, búsqueda y filtros por estado.
- **Módulo 3:** Creación, duplicación (vía RPC segura) y edición de eventos (`/admin/events/new`, `/admin/events/:eventId`).
- **Módulo 10 (Base):** Director administrativo del evento (`/admin/events/:eventId`) con pestañas estructurales listas para los módulos de Fases 2–5 y gestión de configuración visual/módulos habilitados.
- Configuración de despliegue en Netlify (`netlify.toml` con fallback SPA) y documentación completa en `README.md`.

### Fase 2: Motor de Plantillas Personalizables y Acceso de Invitados
- Carga dinámica de evento por `:slug` (`/e/:slug`) mediante Supabase Anonymous Auth + validación server-side (`validate_and_grant_guest_access`).
- Motor de tokens visuales (`ThemeProvider` dinámico leyendo `theme_config` JSONB) + 3 presets iniciales (Boda Luxury, XV Años, Gala VIP).

### Fase 3: Confirmación de Asistencia (RSVP) y Gestión de Mesas
- Tablas `event_tables` y `guest_rsvps` con RLS por `event_id` y `user_id` anónimo + restricciones `UNIQUE` anti-duplicados.
- Asignación de mesas, control de cupos, notas dietarias y exportación CSV administrativa.

### Fase 4: Galería Fotográfica Colaborativa con Moderación y Libro de Dedicatorias
- Tablas `event_photos` y `guestbook_entries` con moderación (`pending` / `approved` / `rejected`).
- Subida privada a Storage (`aurevia-private/<event_id>/photos/...`) con validación de tamaño/MIME y lectura exclusiva mediante URLs firmadas (`createSignedUrl`).
- Sincronización en vivo con Supabase Realtime.

### Fase 5: Pantalla Gigante en Tiempo Real y Motor Universal de Juegos
- Ruta de proyección `/screen/:slug` optimizada para 1080p/4K con suscripción Realtime.
- Tablas `game_sessions`, `game_questions`, `game_responses` (trivia, retos paparazzi, votaciones) con restricción anti-respuestas duplicadas por sesión anónima.

---

## 4. Estructura de Carpetas Propuesta (Fase 1)

```text
aurevia/
├── docs/
│   └── ARCHITECTURE.md
├── supabase/
│   ├── config.toml
│   └── migrations/
│       ├── 20261126000001_phase1_core_schema_and_rls.sql
│       └── 20261126000002_phase1_test_seed.sql
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── providers.tsx
│   │   └── router.tsx
│   ├── components/
│   │   ├── layout/
│   │   │   └── AdminLayout.tsx
│   │   └── ui/
│   │       ├── Badge.tsx
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       └── Input.tsx
│   ├── features/
│   │   ├── auth/
│   │   │   ├── AuthContext.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   └── LoginPage.tsx
│   │   ├── dashboard/
│   │   │   └── DashboardPage.tsx
│   │   ├── events/
│   │   │   ├── api/eventsApi.ts
│   │   │   ├── components/EventForm.tsx
│   │   │   ├── components/DuplicateEventModal.tsx
│   │   │   ├── pages/EventCreatePage.tsx
│   │   │   └── pages/EventDirectorPage.tsx
│   │   └── public/
│   │       └── PublicEventPlaceholderPage.tsx
│   ├── lib/
│   │   ├── queryClient.ts
│   │   └── supabase.ts
│   ├── types/
│   │   ├── database.types.ts
│   │   └── event.types.ts
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── README.md
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## 5. Mapa de Rutas

| Ruta | Acceso | Propósito |
| :--- | :--- | :--- |
| `/` | Público / Redirección | Landing institucional de AUREVIA o acceso al panel admin |
| `/admin/login` | Público | Inicio de sesión y registro de organizadores (Supabase Auth) |
| `/admin` | Protegido (Admin) | Dashboard central multi-evento |
| `/admin/events/new` | Protegido (Admin) | Creación de un nuevo evento (UUID, slug, tema, módulos) |
| `/admin/events/:eventId` | Protegido (Owner) | Director administrativo del evento (Edición, duplicación, estado, módulos y vista de URLs) |
| `/e/:slug` | Invitado (Auth Anónimo) | Puerta de entrada para invitados (Fase 1 valida existencia/acceso; Fases 2–5 activan módulos) |
| `/screen/:slug` | Proyector (Fase 5) | Reservada para pantalla gigante en tiempo real |
