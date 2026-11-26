# AUREVIA — Auditoría de Seguridad y Privacidad (Fase 7)

> **Nota:** Los textos legales generados en `/privacidad` y `/terminos` constituyen un marco base operativo (Ley 1581 de 2012 Colombia) y no reemplazan asesoría jurídica certificada.

## 1. Controles Verificados en Base de Datos (Supabase PostgreSQL 17)
- **RLS Estricto:** Todas las tablas administrativas, comerciales (`customers`, `quotes`, `orders`, `payments`, `event_entitlements`), de juego (`score_transactions`, `activity_options`) y de proyección (`live_program_state`, `display_devices`) tienen Row Level Security habilitado.
- **Prevención de Manipulación de Precios:** Verificado mediante `phase7_e2e_verify.mjs`:
  - `UPDATE` directo sobre `commercial_packages` desde sesión anónima no altera ningún registro (`price_cop` permanece `79900`).
  - `create_verified_quote` ignora descuentos enviados por usuarios anónimos y recalcula el total en el servidor.
- **Aislamiento Comercial:** `customers` y `orders` devuelven 0 filas a sesiones anónimas o de otros usuarios (`crmAndOrdersIsolated: true`).
- **SEO & Privacidad de Rutas:** `robots.txt` bloquea `/admin/`, `/e/` y `/screen/`, y `usePageSeo(..., { noindex: true })` inyecta `<meta name="robots" content="noindex, nofollow">` en rutas privadas y administrativas.

## 2. Auditoría de Dependencias (`npm audit --omit=dev`)
Resultado real ejecutado el 26/11/2026:
- **4 vulnerabilidades reportadas (2 moderate, 2 high):**
  - `react-router` / `react-router-dom` (moderate: requiere major v7; mitigado evitando redirecciones abiertas desde query params).
  - `zod` (<4.6.6 high: requiere major v4; mitigado validando payloads acotados).
  - `xlsx` (high, sin fix oficial en npm: **restringido exclusivamente** al panel administrativo autenticado para importación/exportación por el propietario; nunca expuesto al portal público de invitados).
- **Secretos en Git:** Verificado `.gitignore` (`.env*`, `.netlify` excluidos). Solo variables públicas `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en el cliente.
