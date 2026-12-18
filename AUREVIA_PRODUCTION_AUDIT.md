# AUREVIA — AUDITORÍA Y PUBLICACIÓN EN PRODUCCIÓN

## 1. Datos de publicación

- **Fecha de publicación:** 2026-12-14
- **Sitio oficial Netlify:** `aureviaeventos` (`dbf7c024-7382-4ca1-aa6b-980fa61200ff`)
- **URL oficial:** https://aureviaeventos.netlify.app
- **URL única del deploy:** https://6b206d0eda09cb17f91a39e5--aureviaeventos.netlify.app
- **ID del deploy publicado:** `6b206d0eda09cb17f91a39e5`
- **ID del deploy anterior (respaldo):** `6b1f0df1252c8ab8c115a738`
- **Rama y commit publicado:** `integration/aurevia-signature` · `95fe4c7`
- **Tag de respaldo local en Git:** `pre-prod-audit-2026-12-14`
- **Base Codex Motion Pro integrada:** `c0b8dd3` + `a93c3c1` (verificado en historial Git y `AUREVIA_HANDOFF.md`)

---

## 2. Compilación y pruebas automatizadas

- **TypeScript (`npm run typecheck` / `tsc --noEmit`):** PASS (0 errores)
- **Pruebas unitarias (`test:play-visibility` + `test:play-fixtures`):** PASS (9/9)
- **Build de producción Netlify (`npm run build` + Edge Function `og-meta`):** PASS (`17.40s` Vite build, `2.7s` Edge Function `og-meta`, 332 archivos publicados)
- **Separación de código por rutas:** Todas las rutas administrativas (`Admin*`, `EventDirectorPage`, `AdminCommercialPage`), Social, Play, Live, Three.js (`521 kB`) y utilidades pesadas (`heic2any`, `jspdf`, `html2canvas`, `jszip`, `jsQR`) cargan en chunks diferidos; las invitaciones públicas no descargan el CRM ni el panel administrativo. Modo ligero (`lite.html`) conservado.

---

## 3. Mediciones observadas en producción (entorno controlado Chromium)

> Nota: Son mediciones de laboratorio en navegador automatizado (Chromium emulado), no métricas RUM de todos los dispositivos físicos.

| Ruta y viewport | Estado | Tiempo de carga observado | Overflow horizontal | Errores de consola |
| --- | --- | --- | --- | --- |
| `/` (Desktop `1440×900`) | PASS | `3333 ms` | `0 px` (`1425px`) | `0` |
| `/` (Mobile `390×844`) | PASS | `2467 ms` | `0 px` | `0` |
| `/experiencias` (Desktop `1440×900`, inicial + recarga SPA) | PASS | `717 ms` / `924 ms` | `0 px` | `0` |
| `/social-experience/` (Desktop `1440×900`) | PASS | `2079 ms` | `0 px` | `0` |
| `/demo/corporativo` (Mobile `390×844`) | PASS | `970 ms` | `0 px` | `0` |
| `/demo/marble-signature` (Mobile `390×844`) | PASS | `758 ms` | `0 px` | `0` |
| `/admin` (Desktop `1440×900`) | PASS | `808 ms` | `0 px` | `0` |

En pruebas locales previas sobre `http://localhost:5178/` también se verificó `320×568` (`2499 ms`, 0 desbordamiento horizontal) y los 4 planes en 6 categorías.

---

## 4. Funcionalidades y enlaces verificados

- **Página principal (`/`):** Hero, Celebraciones (incluyendo **Marble Signature**), 4 planes oficiales, Aurevia Social CTA, Aurevia Play, Aurevia Live, Showroom 3D de fragmentos reales (`#cierre`) y pie de página.
- **Estructura comercial de 4 planes:**
  - **Invita:** `$60.000 COP`
  - **Recuerda:** `$120.000 COP` (Invita + Aurevia Social + QR en mesas + entrega de fotografías; sin Play ni Live)
  - **Celebra:** `Precio por confirmar` (Recuerda + Aurevia Play + Aurevia Live + entrega de fotografías)
  - **Impresiona:** `Precio por confirmar` (Todo Celebra + **Aurevia Film**, video recordatorio personalizado elaborado y entregado posteriormente al evento)
- **Invitaciones de ejemplo y motor compartido:**
  - Botón flotante **«Asistente»** eliminado de todas las invitaciones de ejemplo (`playVisibilitySource === 'demo'`).
  - Aperturas aleatorias sin repetición consecutiva de la colección oficial (10 aperturas; sin WebGPU Gommage en ningún selector ni invitación).
  - Apertura desde el inicio (`scrollY = 0`) con coreografía de portada sincronizada tras abrir la tarjeta.
  - Sello metálico de `Sobre Signature` centrado y simétrico globalmente, omitiendo automáticamente textos largos o con saltos de línea (`ABS · 27` eliminado sin texto genérico).
- **Rutas SPA y redirecciones Netlify (`netlify.toml`):** Recarga directa en `/experiencias`, `/social-experience/`, `/demo/corporativo`, `/demo/marble-signature` y `/admin` resuelta con HTTP 200 y sin 404.
- **Seguridad:** 0 referencias a `service_role`, claves privadas ni secretos en el repositorio o frontend; cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) activas en `netlify.toml`.

---

## 5. Errores corregidos durante la auditoría

1. Eliminado el botón flotante **«Asistente»** de todas las invitaciones de ejemplo (`UniversalInvitationRenderer.tsx`, commit `66a56c5`).
2. Corregido fallback SSR obsoleto (`http://localhost:5174` → `https://aureviaeventos.netlify.app`) en `DemoBigScreenPage.tsx` (commit `66a56c5`).
3. Corregidos textos de precios anteriores (`$50.000` / `$80.000` / `$130.000 COP`) a la estructura vigente (`$60.000` / `$120.000 COP` + Celebra e Impresiona) en `PortadaSceneOne.tsx`, `Scene07ConversionClosure.tsx` y `public/social-experience/` (commits `6b9b441` y `95fe4c7`).
4. Garantizado inicio de portada en `scrollY = 0` con animaciones sincronizadas tras la apertura (commit `6d1d7a0`), aperturas aleatorias en ejemplos (commit `691bcd3`) y centrado global del sello metálico (commit `abe0e67`).

---

## 6. Estado de Supabase y limitaciones pendientes

- **Variables de entorno en Netlify (`production`):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PUBLIC_DOMAIN` y `VITE_PUBLIC_SITE_URL` verificadas y activas. `/admin` conectó directamente a la instancia de producción (11 celebraciones registradas) sin mezclar datos de desarrollo.
- **Migración de audio MP3 en Supabase de producción (acción pendiente de tu autorización):** La migración [`supabase/migrations/20261203000037_allow_ambient_audio_in_private_bucket.sql`](supabase/migrations/20261203000037_allow_ambient_audio_in_private_bucket.sql) ya fue aplicada en el proyecto de desarrollo (`aurevia-dev`), pero **no se modificó Supabase de producción** siguiendo tus reglas de seguridad. Si aún no la ejecutaste en el SQL Editor del proyecto de producción, aplícala allí para habilitar la subida de música MP3/OGG/WAV en el bucket `aurevia-private`.
- **Precios pendientes:** Los planes **Celebra** e **Impresiona** muestran «Precio por confirmar» hasta que definas sus valores finales.
- **Dispositivos físicos:** Las pruebas se realizaron en Chromium emulado (no en dispositivos físicos iPhone/iPad/Android ni Safari nativo).
- **Detalle menor visual:** En `390px` la píldora superior de demostración (`DEMOSTRACIÓN · PLAN IMP...`) se recorta levemente en el borde derecho sin generar scroll horizontal.

---

## 7. Instrucciones de restauración (Rollback)

### Opción A — Restauración inmediata en Netlify (recomendada)
1. Abrir https://app.netlify.com/projects/aureviaeventos/deploys/6b1f0df1252c8ab8c115a738
2. Pulsar **Publish deploy** para restaurar instantáneamente la versión estable anterior (`6b1f0df1252c8ab8c115a738`).

### Opción B — Restauración por Git en local
```bash
git checkout integration/aurevia-signature
git checkout pre-prod-audit-2026-12-14
```
