# HANDOFF_AUREVIA.md — Documento Maestro de Continuidad del Proyecto

> **Propósito:** Guía completa de recuperación para formateo de PC y reinstalación de Antigravity. Permite clonar el repositorio, restaurar el entorno local en minutos y continuar exactamente donde quedó el proyecto, conservando identidad, arquitectura, reglas de diseño y estado de producción.
>
> **Última actualización:** 18 de diciembre de 2026  
> **Repositorio GitHub:** `https://github.com/braiiner429-byte/AURELIA.git`  
> **Rama activa y publicada:** `integration/aurevia-signature`  
> **Último commit publicado:** `21dbc81` (`fix(gallery): render invitation lightbox via portal above all sections and refine portrait framing`)  
> **Producción Netlify:** https://aureviaeventos.netlify.app  
> **Proyecto Supabase:** `aurevia-platform` (ref `xaqlpbtobdnqpooostfd`)

---

## 1. Estructura completa de carpetas y archivos clave

### Raíz del proyecto
```text
aurevia-integration/
├── index.html                  # Entrada SPA principal
├── lite.html                   # Versión ligera (Modo ligero / conexiones lentas)
├── motion-lab.html             # Laboratorio local de pruebas de animación
├── netlify.toml                # Build (dist), Edge Function og-meta, SPA redirect y headers de seguridad
├── package.json                # Dependencias y scripts Vite/TypeScript
├── tailwind.config.ts          # Tokens de diseño (colores, tipografías)
├── vite.config.ts              # Configuración Vite + aliases (@ -> src/)
├── .env.example                # Plantilla de variables de entorno (sin secretos)
├── netlify/
│   ├── functions/invite-client.ts        # Función serverless para invitar clientes al portal
│   └── edge-functions/og-meta/           # Open Graph dinámico por evento
├── public/                     # Activos estáticos servidos directamente (ver sección 2)
├── scripts/                    # Utilidades locales de verificación/assets
├── supabase/
│   └── migrations/             # 42 migraciones SQL aplicadas en producción (hasta 000042)
└── src/                        # Código fuente React + TypeScript
```

### Arquitectura `src/` (archivos importantes)
- **`src/app/`**
  - `router.tsx` — Enrutador central de toda la plataforma (`/`, `/lite`, `/demo/:demoSlug`, `/e/:slug`, `/social/:eventSlug`, `/admin/*`, `/mi-celebracion/*`, pantallas Live y Play).
- **`src/components/brand/`** *(Sistema centralizado de identidad oficial aprobada)*
  - `aureviaBrandGeometry.ts` — Geometría vectorial exacta de `AUREVIA` (ambas letras **A simétricas** del mismo grosor, rombo dorado `#B99A61`, curvas Bézier y tiempos de la animación oficial de `4,00 s`).
  - `AureviaBrand.tsx` — Componente maestro con variantes `animated`, `static`, `monogram`, `compact` (con soporte `interactiveGoldHover`), `loader` y `signature`.
  - `AureviaDiamond.tsx` — Componente independiente del rombo dorado oficial (`size` numérico en px).
  - `AureviaAnimatedTitle.tsx` — Títulos monumentales animados de los planes (`INVITA`, `RECUERDA`, `CELEBRA`) con la `A` simétrica oficial.
- **`src/features/public/aurevia-next/`** *(Página principal comercial)*
  - `CinematicNavHeader.tsx` — Encabezado de lujo con microinteracciones: logo con transición `#FAF8F3 → #D9B66F` y barrido metálico recortado, enlaces con lift `-2px` + subrayado central + scrollspy activo, botón magnético `Contratar` (GSAP) y controles `Modo ligero` / `Movimiento`.
  - `AureviaEmblemAnimated.tsx` — Adaptador del logo hacia `AureviaBrand`.
  - `CinematicHero.tsx`, `AureviaImmersiveGallery.tsx`, `Scene04BeforeDuringAfter.tsx`, `RSVPExperience.tsx`, `social-immersive/AureviaSocialImmersiveExperience.tsx`, `PlayExperience.tsx`, `LiveExperience.tsx`, `MemoriesExperience.tsx`, `EditorialPlans.tsx`, `CinematicFooter.tsx` — Escenas editoriales de la landing.
  - `media/celebrationMediaLibrary.ts` — Registro centralizado de fotografías reales por categoría.
- **`src/features/commercial/`**
  - `commercialCatalog.ts` — Fuente única de verdad de los 3 planes comerciales vigentes y sus permisos (`essential` = Invita `$60.000`, `memories` = Recuerda `$120.000`, `experience` = Celebra `$180.000 COP`).
- **`src/features/demo/`**
  - `DemoEventPortalPage.tsx` — Portal unificado de demos (`/demo/:demoSlug`). Sincroniza `boda-valeria-alejandro` con su registro editable en Supabase, aplica estrictamente el gating de permisos según `?plan=...`, respeta `?returnTo=...`, y asigna la apertura configurada por plantilla (o `?opening=none`).
  - `demoEventsData.ts`, `signatureDemoLinks.ts`, `components/DemoTopBar.tsx` — Datos de demos, enlaces canónicos y barra de navegación demo.
- **`src/features/templates/`** *(Motor compartido de invitaciones y aperturas)*
  - `components/UniversalInvitationRenderer.tsx` — Renderizador universal de invitaciones (públicas, demos y vista previa Studio).
  - `components/EventGallery.tsx` — Galería editorial de retratos con lightbox vía `createPortal(..., document.body)` (`z-[90]`) sin recortes ni superposición con RSVP, y encuadre `object-[50%_22%]`.
  - `components/EventIntroOverlay.tsx` + `components/openings/` (`OpeningShell.tsx`, `CollectionOpeningOverlay.tsx`, `SobreSignatureOverlay.tsx`, `LightweightOpenings.tsx`, `AtmosphericOpenings.tsx`, `MaterialOpenings.tsx`, `openingCatalog.ts`) — Motor compartido de las 10 aperturas modernas (`z-[70]`, fondo temático en `Suspense`, clic/toque idempotente, respeto total a `Sin apertura`).
  - `components/XvGlamInvitationView.tsx` — Plantilla especial XV Glam (`z-[70]` en apertura y respeto a `introType === 'none'`).
- **`src/features/photo-live/`** *(Cámara y colección oficial de 14 marcos de Aurevia Social)*
  - `socialFrameKit.ts` — Catálogo estable por `id` de los **14 marcos PNG transparentes aprobados** (`3:4` 1080×1440 y `9:16` 1080×1920) + opción `Sin marco`. Excluye `Riviera`, `Pétalo`, `Umbral`, `Fiesta` y `Flash`.
  - `photoComposer.ts` — Motor Canvas multi-toma (1 a 4 fotos), recorte proporcional por `holes`, superposición PNG transparente, pie de foto real con autoajuste de nombres largos y bloqueo de composiciones incompletas.
  - `components/PhotoBoothExperience.tsx` — Experiencia multi-toma unificada (conserva fotos al cambiar marco o formato `9:16 ↔ 3:4`, respeta overrides guardados en Studio por `id` estable).
  - `components/CameraCapture.tsx`, `components/FrameOverlay.tsx`, `components/PhotoPreview.tsx` — Visor con cámara frontal/trasera, tomas consecutivas sin cerrar stream, galería múltiple, carrusel táctil de miniaturas ligeras y encuadre por toma individual.
  - `components/PhotoFrameEditor.tsx` — Editor en Admin Studio (`2. Cámara y marcos fotográficos`) conectado a los 14 marcos oficiales + marcos personalizados históricos.
- **`src/features/social/`** — Red social privada del evento (`AureviaSocialPage.tsx`, `AureviaSocialStudioPanel.tsx`, `socialApi.ts`, `types.ts`).
- **`src/features/play-v2/` y `src/features/live/`** — Juegos interactivos (`Aurevia Play`: 4 juegos) y pantalla gigante en tiempo real (`Aurevia Live`).
- **`src/features/events/` y `src/features/admin/`** — Portal Admin Studio (`DashboardPage.tsx`, `EventCreatePage.tsx`, `EventDirectorPage.tsx`, `EventPrivatePreviewPage.tsx`, `AdminStorageManagerPage.tsx`) y Portal Cliente (`ClientCelebrationPortalPage.tsx`).
- **`src/index.css`** — Estilos globales, animaciones editoriales, microinteracciones del encabezado (`.aurevia-nav-*`) y tema Admin Studio.

---

## 2. Inventario de imágenes, marcos, assets y archivos publicados

Todos los archivos listados abajo ya están versionados en Git y desplegados en producción en `https://aureviaeventos.netlify.app`:

| Carpeta / Archivo en `public/` | Cantidad | Descripción |
| :--- | :---: | :--- |
| `public/frames/social-kit/3x4/` | 14 PNG | Marcos transparentes oficiales `1080 × 1440` (`dos-instantes`, `historia-de-hoy`, `contactos`, `vol2-1` .. `vol2-11`). |
| `public/frames/social-kit/9x16/` | 14 PNG | Marcos transparentes oficiales `1080 × 1920` (mismos 14 IDs estables). |
| `public/frames/social-kit/thumbs/3x4/` | 14 PNG | Miniaturas ligeras `144 × 192` para el carrusel táctil. |
| `public/frames/social-kit/thumbs/9x16/` | 14 PNG | Miniaturas ligeras `144 × 256` para el carrusel táctil. |
| `public/images/editorial/` | 32 archivos | Fotografías reales (`.webp` + `.jpg`) de Bodas, XV Años, Cumpleaños, Baby Shower, Graduaciones y Corporativos. |
| `public/images/demo/` | 6 archivos | Fotografías reales XV Glam (`xv-glam-portrait`, `xv-glam-gala`, `xv-glam-closing`). |
| `public/images/lite/` | 15 archivos | Versiones optimizadas WebP para `lite.html`. |
| `public/images/og/` | 5 archivos | Imágenes Open Graph por categoría. |
| `public/images/steps/` | 10 archivos | Imágenes editoriales del flujo paso a paso. |
| `public/social-experience/` | 58 archivos | Activos visuales y frames de la sección interactiva de Aurevia Social en la landing. |
| `public/qr-demo/` | 10 archivos | Códigos QR de demostración. |
| `public/audio/` | 1 archivo | `aurevia-signature.wav` (audio ambiental demo). |
| `public/fonts/` | 6 archivos | Fuentes locales de respaldo. |
| `public/favicon.svg`, `public/og-aurevia.svg` | 2 archivos | Identidad oficial AUREVIA con `A` simétrica y rombo `#B99A61`. |
| `public/_redirects`, `public/robots.txt`, `public/sitemap.xml`, `public/aurevia-experience.js` | 4 archivos | Ruteo Netlify, SEO y script ligero de experiencia. |

**Notas de activos externos (respaldar antes de formatear si quieres conservar el original fuente):**
- `C:\Users\braiiner\Desktop\LOGO AUREVIA\Aurevia-Antigravity\` (contiene `kit/marcos.json`, `Aurevia-14.html` y PNGs originales; los PNGs ya están copiados dentro de `public/frames/social-kit/`).
- `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia-ceremonia-anim\` (demo aislada standalone de la firma animada de 4 s; el componente definitivo ya vive dentro del repo en `src/components/brand/AureviaBrand.tsx`).

---

## 3. Dependencias, versiones y variables de entorno

### Entorno de ejecución verificado
- **Node.js:** `v26.13.1` (recomendado Node 20+ / 22+ LTS tras formatear)
- **npm:** `11.20.0`
- **Git:** `2.56.1`
- **Python:** No requerido por el proyecto.
- **Nota Windows PowerShell:** Si la política de ejecución bloquea `npm.ps1` / `npx.ps1`, ejecutar siempre `npm.cmd` y `npx.cmd`.

### Dependencias principales (`package.json`)
- **UI & Routing:** `react@^18.3.1`, `react-dom@^18.3.1`, `react-router-dom@^7.18.7`, `lucide-react@^0.454.0`, `tailwindcss@^3.4.15`, `clsx@^2.1.1`, `tailwind-merge@^2.5.4`
- **Animación y 3D:** `gsap@^3.15.1`, `@gsap/react@^2.1.2`, `three@^0.187.0`
- **Datos, Validación y Backend:** `@supabase/supabase-js@^2.46.1`, `@tanstack/react-query@^5.60.2`, `zod@^4.6.7`, `@noble/hashes@^1.8.0`
- **Medios, QR y Exportación:** `qrcode@^1.5.4`, `jsqr@^1.4.0`, `heic2any@^0.0.4`, `jspdf@^4.2.1`, `jszip@^3.10.2`, `xlsx@0.20.3`
- **Build & Tooling:** `vite@^6.4.6`, `typescript@^5.6.3`, `@vitejs/plugin-react@^4.3.3`, `supabase@^3.4.0`

### Variables de entorno requeridas (solo nombres — sin secretos)
**Frontend / Vite (`.env.local` en local y Environment Variables en Netlify):**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_PUBLIC_SITE_URL` *(opcional, ej. `https://aureviaeventos.netlify.app`)*
- `VITE_PUBLIC_DOMAIN` *(opcional)*

**Backend / Netlify Functions (solo en Netlify Environment Variables, nunca en el cliente):**
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY` *(para correos desde `netlify/functions/invite-client.ts`)*
- `AUREVIA_MAIL_FROM` *(remitente de correos)*

**Opcionales solo para modos locales de desarrollo (`dev:play-local` / `dev:aurevia-dev`):**
- `VITE_PLAY_LOCAL_ANON_KEY`
- `VITE_AUREVIA_DEV_PUBLIC_KEY`

### Comandos rápidos tras reinstalar el PC
```powershell
git clone -b integration/aurevia-signature https://github.com/braiiner429-byte/AURELIA.git aurevia-integration
cd aurevia-integration
npm.cmd install
# Crear .env.local con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm.cmd run build
npm.cmd run preview -- --port 4173 --host 127.0.0.1
```

---

## 4. Estado actual exacto

### Terminado y en producción (`https://aureviaeventos.netlify.app`)
1. **Identidad oficial unificada:** Nuevo logo AUREVIA con ambas `A` simétricas y rombo dorado `#B99A61` centralizado en `AureviaBrand`, `AureviaDiamond`, `AureviaAnimatedTitle`, `favicon.svg` y `og-aurevia.svg`.
2. **Precios comerciales oficiales (código + Supabase migración 000041):** Invita `$60.000`, Recuerda `$120.000`, Celebra `$180.000 COP`.
3. **Limpieza de datos de prueba (código + Supabase migración 000042):** Eliminado botón `Cargar Datos [TEST]` y bandera `is_test_data`; `boda-valeria-alejandro` sincronizada como demo editable oficial en Admin Studio.
4. **Encabezado principal premium (`CinematicNavHeader.tsx`):** Logo dorado `#D9B66F` + barrido metálico en hover, navegación con lift `-2px` + línea central + indicador activo, botón magnético `Contratar` (GSAP) y controles `Modo ligero` / `Movimiento`.
5. **Gating estricto de planes en demos y creación:** `Invita (essential)` sin Social/Play/Live/Film; `Recuerda (memories)` con Social y fotos; `Celebra (experience)` completo.
6. **Motor de aperturas reparado:** `z-[70]` sobre `DemoTopBar`, fondo temático en `Suspense`, `Liquid Luxury` y `Silk Motion` sin reinicio de canvas, soporte a `Sin apertura` y apertura determinista por plantilla.
7. **Colección oficial de 14 marcos PNG en Aurevia Social y Admin Studio:** `Dos instantes` (2 fotos), `La historia de hoy` (3 fotos), `Contactos` (4 fotos) y los 11 diseños de la Colección 02 en `3:4` y `9:16`, con miniaturas ligeras, `Sin marco`, cambio de formato sin perder fotos, encuadre por toma y editor en Admin Studio (`PhotoFrameEditor.tsx`).
8. **Visor de galería en invitaciones (`EventGallery.tsx`):** Lightbox renderizado vía `createPortal` (`z-[90]`) a pantalla completa sin superposición con la tarjeta RSVP y mejor encuadre superior de rostros.

### Qué quedó pendiente / a validar
- **Pruebas en celulares físicos reales (iOS Safari y Android Chrome):** Validar cámara física frontal ↔ trasera en vivo, capturas consecutivas multi-toma sin cortar el stream, permisos nativos denegados, subida HEIC/JPG desde galería nativa y descarga de foto final en pantallas `320–360 px`.
- **Video oficial de demostración de Aurevia Film:** Aún no existe un archivo `.mp4` real entregado; cuando se produzca, se podrá conectar sin simulaciones.
- **Rediseño de la sección postevento (`MemoriesExperience.tsx`):** Se revirtió a su versión anterior por decisión del usuario; pendiente si desea retomarla más adelante.

### Próximos 3 pasos inmediatos al retomar el proyecto
1. **Validar la cámara de 14 marcos en un iPhone y un Android físicos** sobre `https://aureviaeventos.netlify.app/social/boda-valeria-alejandro?tab=camara` (frontal/trasera, multi-toma `Dos instantes` / `La historia de hoy` / `Contactos`, descarga y moderación).
2. **Revisar y publicar/ajustar la demo `boda-valeria-alejandro` desde Admin Studio** (`/admin/events/5a94b167-0f67-4fcf-803c-f4a0cf9a9c24`) verificando textos, fotos de galería y marcos activos por defecto.
3. **Sincronizar con Kaleb y evaluar si la rama `integration/aurevia-signature` debe fusionarse a `main`** (y configurar Google Drive / almacenamiento extendido si se requiere para entregas masivas de fotos postevento).

---

## 5. Instrucciones y reglas de estilo/diseño obligatorias para Antigravity

Cuando reabramos este proyecto en una nueva conversación, seguir estrictamente estas reglas:

1. **Identidad visual intocable:**
   - Paleta oficial: Verde profundo `#193B32`, Marfil `#FAF8F3` / `#FAF7F2`, Dorado champaña `#B99A61` (acento hover `#D9B66F`), Grafito `#202320` / `#342D27`.
   - Usar siempre `AureviaBrand` y `AureviaDiamond` (`src/components/brand/`). Ambas letras **A son simétricas del mismo grosor**. No rediseñar el logo ni añadir sombras 3D o elementos ajenos.
   - Tipografías: `Cormorant Garamond` (títulos editoriales) y `Manrope` (UI/cuerpo).
2. **Reglas comerciales estrictas:**
   - Planes vigentes únicos: **Invita (`essential`) `$60.000`**, **Recuerda (`memories`) `$120.000`**, **Celebra (`experience`) `$180.000 COP`**.
   - **Nunca** mostrar Aurevia Social, Play, Live, Film ni promociones/QR internos de estos servicios dentro del plan **Invita**.
   - **Nunca** usar referencias comerciales al antiguo plan `Impresiona` ni reintroducir botones/banderas `[TEST]`.
   - Prioridad visual absoluta a los protagonistas de cada evento dentro de las invitaciones (nunca reemplazar monogramas del cliente).
3. **Marcos de Aurevia Social:**
   - Mantener los **14 diseños aprobados** con IDs estables en `src/features/photo-live/socialFrameKit.ts` (excluyendo siempre `Riviera`, `Pétalo`, `Umbral`, `Fiesta` y `Flash` de esta colección).
   - No usar fotos de muestra ficticias ni paisajes de relleno al publicar; impedir exportar/publicar composiciones multi-toma incompletas.
4. **Flujo de trabajo y seguridad:**
   - Trabajar primero en **local** (`http://127.0.0.1:4173/`) y mostrar verificación visual antes de publicar en GitHub o Netlify, salvo que el usuario pida explícitamente publicar directo.
   - Nunca tocar Supabase de producción ni exponer claves/secretos en Git.
   - En Windows PowerShell, usar `npm.cmd` y `npx.cmd` en lugar de `npm` / `npx`.
   - Priorizar rendimiento móvil, `prefers-reduced-motion`, cero librerías pesadas innecesarias y optimización de tokens.
