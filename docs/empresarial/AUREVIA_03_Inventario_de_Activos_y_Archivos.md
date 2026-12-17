# AUREVIA EVENTOS — INVENTARIO DE ACTIVOS TECNOLÓGICOS Y ARCHIVOS DEL PROYECTO

**Documento 03 de 04 · Catálogo Técnico de Archivos Críticos y Patrimonio Tecnológico**  
**Fecha de auditoría:** 16 de diciembre de 2026  
**Directorio auditado:** `aurevia-integration` (rama `integration/aurevia-signature`, commit `6d3b459`)

---

## Índice

1. Estructura real del repositorio y métricas verificadas
2. Inventario clasificado de archivos importantes
3. Archivos protegidos que nunca deben eliminarse sin revisión previa
4. Inventario de activos tecnológicos y titularidad conocida

---

## 1. Estructura real del repositorio y métricas verificadas

El código fuente de Aurevia está organizado por dominios funcionales dentro de `src/features/`, lo que facilita el mantenimiento y la incorporación de nuevos desarrolladores:

| Directorio / Módulo real | Archivos | Líneas de código | Función principal |
| --- | :---: | :---: | --- |
| `src/features/public/` | 84 | 23.345 | Sitio comercial principal, carruseles 3D, showroom de fragmentos y páginas legales |
| `src/features/play-v2/` | 33 | 23.006 | Motor de juegos interactivos V2, portales TV/Control y entorno de pruebas |
| `src/features/templates/` | 40 | 8.527 | Motor universal de invitaciones, Marble Signature, 10 aperturas y 14 efectos Motion Pro |
| `src/features/demo/` | 23 | 8.231 | Portal de demostraciones comerciales (6 categorías × 4 planes) y catálogo `/experiencias` |
| `src/features/social/` | 8 | 5.542 | Red social privada Aurevia Social (feed, historias, cámara, reacciones, comentarios) |
| `src/features/memories/` | 14 | 4.344 | Álbum de recuerdos, moderación de fotografías y dedicatorias |
| `src/features/editor/` | 7 | 4.082 | Aurevia Studio: paneles de diseño, audio, plantillas, moción y configuración |
| `src/features/play/` | 15 | 3.773 | Motor de actividades grupales, trivia, bingo fotográfico, sorteos y DJ |
| `src/features/photo-live/` | 12 | 3.287 | Cámara web con marcos personalizables y composición fotográfica |
| `src/features/events/` | 7 | 3.090 | Creación, edición integral (`EventDirectorPage`) y APIs de eventos |
| `src/lib/` | 14 | 2.938 | Cliente Supabase, temas, presets de estilo, SEO, audio y utilidades compartidas |
| `src/types/` | 7 | 2.810 | Esquemas Zod y contratos TypeScript (`template.types.ts`, `rsvp.types.ts`, etc.) |
| `src/features/live/` | 10 | 2.775 | Proyección Aurevia Live, escenas, temporizadores y vinculación de pantallas |
| `src/features/commercial/` | 9 | 2.771 | Catálogo oficial de 4 planes, precios, cotizador y CRM Comercial |
| `src/features/play-individual/` | 17 | 2.676 | Motor de juego individual sincronizado y pruebas unitarias |
| `src/components/` | 15 | 2.452 | Componentes UI reutilizables, contexto de movimiento y controles base |
| `src/features/guests/` | 5 | 1.894 | Gestión de invitados, grupos familiares y confirmaciones RSVP |
| `src/features/voice-memories/` | 3 | 1.257 | Mensajes y dedicatorias de voz |
| `src/index.css` | 1 | 1.188 | Tokens globales de marca, tipografía editorial y estilos base |
| `src/app/` | 3 | 961 | Enrutador principal (`router.tsx`), proveedores globales y estructura raíz |
| `src/features/checkin/`, `tables/`, `admin/`, `auth/`, `dashboard/` | 13 | 2.884 | Control de ingreso QR, asignación de mesas, autenticación y dashboard administrativo |
| **Total `src/` verificado** | **340** | **111.846** | **Plataforma integral Aurevia** |

Adicionalmente el repositorio contiene **37 migraciones SQL** en `supabase/migrations/`, **1 Edge Function** en `netlify/edge-functions/og-meta.ts`, **89 archivos gráficos** y **1 pista de audio base** en `public/`, además del paquete estático de `/social-experience/`.

---

## 2. Inventario clasificado de archivos importantes

Clasificación de importancia: **Crítico** (su ausencia detiene la plataforma o rompe datos/despliegue), **Operativo** (soporta un módulo comercial o administrativo clave) y **Complementario** (documentación, demostraciones auxiliares o recursos de apoyo).

| Ruta real | Función | Módulo relacionado | Nivel de importancia | Dependencias |
| --- | --- | --- | :---: | --- |
| `index.html` | Documento HTML de entrada de la experiencia principal | Inicialización | **Crítico** | `src/main.tsx`, fuentes web |
| `lite.html` | Entrada independiente del modo ligero para móviles de baja conexión | Inicialización / Accesibilidad | **Operativo** | `vite.config.ts` |
| `src/main.tsx` | Arranque de React 18 y montaje de proveedores globales | Inicialización | **Crítico** | `react-dom`, `src/app/router.tsx` |
| `src/app/router.tsx` | Definición de todas las rutas públicas, demo, operativas y administrativas con carga diferida | Navegación global | **Crítico** | `react-router-dom`, todos los módulos `features/*` |
| `src/lib/supabase.ts` | Instancia única del cliente Supabase y validación de variables de entorno | Infraestructura / Conexión | **Crítico** | `@supabase/supabase-js`, `VITE_SUPABASE_*` |
| `src/types/template.types.ts` | Esquemas Zod y tipos maestros de `InvitationConfig`, moción, audio y módulos | Contratos de datos | **Crítico** | `zod` |
| `src/features/templates/components/UniversalInvitationRenderer.tsx` | Motor único de renderizado para todas las invitaciones (clientes, demos y vista previa Studio) | Motor de invitaciones | **Crítico** | `SignatureMotionPrimitives`, `EventIntroOverlay`, `audioManager` |
| `src/features/templates/components/XvGlamInvitationView.tsx` | Renderizador editorial especializado para la colección XV Glam | Plantillas | **Operativo** | `UniversalInvitationRenderer`, `audioManager` |
| `src/features/templates/components/openings/openingCatalog.ts` | Catálogo oficial de 10 aperturas y selector aleatorio sin repetición para demos | Motor de animaciones | **Operativo** | `CollectionOpeningOverlay.tsx` |
| `src/features/templates/components/openings/OpeningShell.tsx` | Contenedor base de aperturas con bloqueo de scroll, reinicio a portada y sincronización de audio | Motor de animaciones | **Crítico** | `MotionContext`, `CollectionOpeningOverlay` |
| `src/features/templates/components/openings/SobreSignatureOverlay.tsx` | Apertura oficial de sobre 3D con sello metálico centrado y omisión automática de desbordes | Motor de animaciones | **Operativo** | `OpeningShell.tsx`, GSAP |
| `src/features/templates/motion/SignatureMotionPrimitives.tsx` | Coreografía de entrada de portada y animaciones vinculadas al scroll (Motion Pro) | Motor de animaciones | **Operativo** | `gsap`, `@gsap/react` |
| `src/features/templates/components/marble/marblePalettes.ts` | Paletas oficiales de la colección Marble Signature | Plantillas | **Operativo** | `DemoEventPortalPage`, Studio |
| `src/features/events/pages/EventDirectorPage.tsx` | Panel central de **Aurevia Studio** para configurar, previsualizar y publicar cada celebración | Aurevia Studio | **Crítico** | `CreativeStudioPanels`, `UniversalInvitationRenderer`, Supabase |
| `src/features/editor/CreativeStudioPanels.tsx` | Controles visuales de plantillas, colores, aperturas, música MP3 y 14 efectos ambientales | Aurevia Studio | **Operativo** | `EventDirectorPage`, `openingCatalog`, `signatureStudioCatalog` |
| `src/features/commercial/commercialCatalog.ts` | Fuente única de verdad de los 4 planes (Invita, Recuerda, Celebra, Impresiona + Aurevia Film) | Comercial / CRM | **Crítico** | `HomePage`, `DemoEventPortalPage`, `AdminCommercialPage` |
| `src/features/commercial/pages/AdminCommercialPage.tsx` | CRM Comercial: paquetes, precios, clientes, cotizaciones, pedidos, pagos y márgenes | Administración / CRM | **Operativo** | `commercialCatalog.ts`, Supabase |
| `src/features/dashboard/pages/DashboardPage.tsx` | Panel principal `/admin` con listado y gestión de celebraciones activas | Administración | **Crítico** | `eventsApi`, `auth` |
| `src/features/social/pages/AureviaSocialPage.tsx` | Red social privada por evento (feed, historias, cámara, reacciones, comentarios, moderación) | Aurevia Social | **Crítico** | `socialApi.ts`, Supabase Realtime & Storage |
| `src/features/play-v2/pages/PlayV2GuestPortal.tsx` | Portal móvil de participación en juegos interactivos | Aurevia Play | **Operativo** | `usePlayV2LocalSession`, Supabase |
| `src/features/live/pages/AureviaLivePage.tsx` | Pantalla de proyección en vivo para salones de eventos | Aurevia Live | **Operativo** | `useLiveRealtime.ts`, Supabase Realtime |
| `src/features/public/HomePage.tsx` | Página comercial principal de Aurevia con narrativa editorial y carruseles 3D | Sitio público | **Crítico** | `aurevia-next/*`, `commercialCatalog.ts` |
| `src/features/demo/DemoEventPortalPage.tsx` | Portal unificado de demostraciones comerciales (6 categorías × 4 planes) | Sitio público / Ventas | **Operativo** | `UniversalInvitationRenderer`, `openingCatalog.ts`, `commercialCatalog.ts` |
| `src/features/public/aurevia-next/closing-carousel/InvitationFragmentCard.tsx` | Tarjetas de fragmentos reales en el showroom 3D de cierre (`#cierre`) | Sitio público | **Complementario** | `liveFragmentDeck.ts`, `SobreSignatureOverlay` |
| `netlify.toml` | Configuración oficial de compilación, redirecciones SPA, Edge Function y cabeceras HTTP | Despliegue | **Crítico** | Netlify Build |
| `netlify/edge-functions/og-meta.ts` | Generación dinámica de etiquetas Open Graph para compartir invitaciones por WhatsApp | Despliegue / SEO social | **Operativo** | Netlify Edge, Supabase |
| `vite.config.ts` | Configuración de empaquetado Vite, alias `@`, entrada dual y rutas estáticas | Compilación | **Crítico** | `package.json`, `tsconfig.json` |
| `package.json` y `package-lock.json` | Manifiesto exacto de dependencias, scripts de compilación y pruebas unitarias | Compilación | **Crítico** | Node.js / npm |
| `supabase/migrations/20261126000001` a `20261203000037` | Historial completo del esquema relacional (71 tablas, 94 políticas RLS, 127 RPCs y 2 buckets) | Base de datos | **Crítico** | PostgreSQL 17 / Supabase |
| `AUREVIA_PRODUCTION_AUDIT.md` | Informe técnico de la publicación vigente en producción y rollback | Documentación | **Complementario** | Ninguna |

---

## 3. Archivos protegidos que nunca deben eliminarse sin revisión previa

Antes de modificar o depurar el repositorio, el equipo técnico debe proteger estrictamente los siguientes conjuntos de archivos:

1. **Esquema e integridad de datos:** toda la carpeta `supabase/migrations/` (37 archivos SQL). Borrar o alterar migraciones aplicadas rompe la trazabilidad y la recuperación ante desastres.
2. **Despliegue y enrutamiento:** `netlify.toml`, `netlify/edge-functions/og-meta.ts`, `vite.config.ts`, `package.json`, `package-lock.json`, `index.html`, `lite.html` y `src/app/router.tsx`.
3. **Motor compartido y contratos:** `src/lib/supabase.ts`, `src/types/template.types.ts`, `src/features/templates/components/UniversalInvitationRenderer.tsx`, `src/features/templates/components/openings/OpeningShell.tsx` y `src/features/commercial/commercialCatalog.ts`.
4. **Experiencia social independiente:** carpeta `public/social-experience/` (exportación compilada servida en `/social-experience/`).
5. **Control de seguridad:** `.gitignore` (garantiza que `.env.local`, `.env.aurevia-dev.local` y `.netlify` nunca ingresen al repositorio).

---

## 4. Inventario de activos tecnológicos y titularidad conocida

> **Nota de auditoría jurídica y técnica:** En esta auditoría **no se atribuye titularidad societaria** que no haya sido formalmente comprobada mediante escritura pública o contrato de cesión. Actualmente el repositorio, el alojamiento y la base de datos operan bajo cuentas personales de desarrollo del fundador técnico, por lo que su transferencia o cesión formal a la futura sociedad deberá documentarse durante la constitución empresarial.

| Activo tecnológico | Descripción verificada | Ubicación / Proveedor actual | Titularidad verificada / Estado |
| --- | --- | --- | --- |
| **Código fuente integral** | 340 archivos TypeScript/React/CSS (111.846 líneas) + 37 migraciones SQL + Edge Function `og-meta` | Repositorio Git (`github.com/braiiner429-byte/AURELIA.git`) | Cuenta personal del desarrollador fundador — **Pendiente de cesión formal a futura sociedad** |
| **Motor de diseño y plantillas** | `UniversalInvitationRenderer`, Aurevia Studio, colección Marble Signature y colecciones por 6 categorías | `src/features/templates/` y `src/features/editor/` | Desarrollo propio en repositorio — **Sin registro DNDA aún** |
| **Sistema de animaciones** | 10 aperturas oficiales + 14 efectos ambientales Motion Pro + carruseles 3D | `src/features/templates/components/openings/` y `motion/` | Código propio apoyado en librerías open-source (GSAP, Three.js) |
| **Bases de datos** | Instancia de producción (11 celebraciones verificadas) e instancia de desarrollo (`aurevia-dev`) | Supabase (Plan Free) | Cuenta personal del fundador — **Migrar a organización corporativa** |
| **Infraestructura de despliegue** | Sitio oficial `aureviaeventos` con HTTPS, CDN y Edge Function | Netlify (Plan Free) | Cuenta personal del fundador — **Migrar a equipo corporativo** |
| **Dominio web** | Actualmente opera en subdominio gratuito `https://aureviaeventos.netlify.app` | Netlify | **No existe dominio propio `.com`/`.co` adquirido aún** |
| **Marca e identidad visual** | Nombre *Aurevia / Aurevia Eventos*, monograma `A` en SVG, paleta Carbón/Marfil/Dorado champaña | `public/favicon.svg`, `public/og-aurevia.svg`, `src/index.css` | Uso operativo actual — **Pendiente de búsqueda de antecedentes y registro ante la SIC** |
| **Módulos interactivos** | Aurevia Social, Aurevia Play (grupal/individual/V2), Aurevia Live, Photo Live, Voice Memories | `src/features/social/`, `play*`, `live/`, `photo-live/` | Código propio en repositorio |
| **Recursos gráficos y audio** | 89 archivos de imagen en `public/` y 1 pista de audio base | `public/images/`, `public/audio/` | Validar licencias comerciales de cada fotografía y pista antes de campañas masivas |
| **Documentación técnica y comercial** | Más de 40 documentos Markdown operativos + auditoría de producción + esta colección empresarial | Raíz del repositorio y `docs/empresarial/` | Disponible en repositorio |
| **Equipamiento físico** | Portátiles de operación, impresoras fotográficas, stand, utilería, router 4G/5G | **No confirmado** | **No existe inventario físico adquirido verificado** (rubro proyectado) |
