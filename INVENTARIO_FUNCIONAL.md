# AUREVIA — Inventario Funcional y Auditoría Técnica Completa

## 1. Ficha Técnica del Proyecto
- **Ruta local:** `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia`
- **Repositorio GitHub:** `https://github.com/braiiner429-byte/AURELIA.git`
- **Ramas:** `master` (estable Fases 1–5), `feat/phase5-aurevia-play`, `feat/phase6-aurevia-live`, `feat/phase7-aurevia-signature` (Fases 1–7.5).
- **Supabase:** `aurevia-platform` (`xaqlpbtobdnqpooostfd`, región `us-east-1`).
- **Netlify Estable (Fases 1–5):** `https://aurevia-demo-8cr5.netlify.app`
- **Netlify Vista Previa (Fase 7 + Showroom):** `https://aurevia-signature-preview.netlify.app`
- **Variables de entorno públicas (`.env.local`, no en Git):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_NAME`, `VITE_PUBLIC_SITE_URL`.

## 2. Estado Real de Funcionalidades
- **Implementadas y Verificadas (100% funcionales):**
  - Autenticación admin (`/admin/login`) y RLS multi-evento.
  - Editor visual split-screen (`/admin/events/:eventId`), 3 plantillas (`Luxury Classic`, `Royal Emerald`, `Golden Night`) y publicación versionada.
  - Invitados, tokens opacos `?t=`, RSVP, importación/exportación XLSX/CSV, Mesas y Check-in QR (`/admin/events/:eventId/checkin`).
  - AUREVIA Memories: subida móvil comprimida a `aurevia-memories`, moderación, galería, libro de dedicatorias con firma y álbum ZIP (`/admin/events/:eventId/album`).
  - AUREVIA PLAY: Trivia Live, Batalla de Mesas, Bingo 3×3, Ruleta VIP, Cabina DJ, Live Buzzer, QR Hunter, Reacciones y Ranking (`/e/:slug/play`, `/admin/events/:eventId/play`).
  - AUREVIA LIVE: Control Center PREVIEW/PROGRAM (`/admin/events/:eventId/live`), Pantalla Gigante (`/screen/:slug`), emparejamiento (`/screen`) y Panel Auxiliar DJ (`/e/:slug/dj-live`).
  - Comercial & Storage: Sitio `/`, Cotizador PDF/WhatsApp, `/admin/commercial` (paquetes, CRM, órdenes, pagos manuales, entitlements), `/admin/storage` (Storage Manager) y `/admin/help` (Centro de Ayuda).
- **Simuladas / Sesiones Demo (`/demo/:demoSlug`):**
  - Los 3 eventos completos del Showroom operan sobre sesiones aisladas en `localStorage` + `BroadcastChannel` para que los visitantes jueguen y sincronicen su propia Pantalla Demo sin tocar datos de clientes reales.
- **No Implementadas (Excluidas por alcance):** n8n, IA, WhatsApp Business API, pasarelas de pago automáticas, facturación electrónica DIAN, streaming musical.

## 3. Auditoría de Control de Marca (Valores Hardcoded)
- No existe aún un módulo editable en base de datos para **Brand Studio** (cambio dinámico de logotipo/nombre comercial global desde UI).
- Actualmente, el nombre corporativo `AUREVIA` y el número de contacto WhatsApp de demostración (`573000000000`) están definidos en `AureviaLogo.tsx`, `HomePage.tsx`, `AdminLayout.tsx` y `DemoEventPortalPage.tsx`.
- **Aislamiento verificado:** Cada evento publicado usa sus propios `theme_config` y `published_config` en PostgreSQL; cambiar la marca comercial en el sitio principal no altera las invitaciones de clientes ya publicadas.
