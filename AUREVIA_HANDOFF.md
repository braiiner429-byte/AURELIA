# AUREVIA_HANDOFF.md — Coordinación Colaborativa (Antigravity + Codex)

**Fecha:** 2026-12-14  
**Commit base común:** `da70e71` (`Consolidar Aurevia Signature Motion, Motion Lab, diferenciación por plan y auditoría SEO`)

---

## 1. Entornos y Ramas Activas

| Agente | Rama | Directorio | Puerto |
|---|---|---|---|
| **Antigravity (original)** | `feat/aurevia-play-individual` | `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia` | `5174` |
| **Codex (creativo / preview)** | `experiment/codex-signature-motion` | `C:\Users\braiiner\AppData\Local\Temp\aurevia-codex-signature-motion` | `5177` |
| **Aurevia Integrada** | `integration/aurevia-signature` | `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia-integration` | `5178` |

---

## 2. Clasificación de Componentes Integrados

- **REUTILIZAR DESDE CODEX:**
  - `SignatureSceneLayer.tsx`, `signatureScene.css`, `signatureScenePresets.ts`, `signatureStudioCatalog.ts`, `useSignatureMotion.ts` (motor de escenas cinematográficas en Studio y renderizador).
  - `SignatureSceneControls.tsx`, `LocalInvitationDesign.tsx` (controles intuitivos de paletas, encuadre horizontal/vertical, composición fotográfica y movimiento por sección).
  - `CommercialRehearsalPanel.tsx` (ensayo comercial en Studio).
  - Mejoras en `LocalStudioWorkspacePage.tsx`, `localEventStore.ts`, `AdminCommercialPage.tsx`, `EventVisualEditor.tsx`.
- **REUTILIZAR DESDE ANTIGRAVITY:**
  - `LightingEffects.tsx` (`GoldenDust` multicapa con orbes difusos, polvo orgánico y destellos 4-puntas).
  - `AmbientSceneLayer.tsx` (halos cálidos `watercolor_motion`).
  - `EventLocation.tsx` (contraste automático `--ev-bg` en botón Google Maps).
  - `ArtisticThemeShowcasePage.tsx` (`/demo/tema/:themeId` con las 3 variantes de Isabella Restrepo y 8 paletas).
  - `newCategoryTemplates.ts` (`sweet_bloom` enriquecido para Baby Emma).
  - `MotionLabPage.tsx` (`/demo/motion-lab`) y diferenciación estricta de planes (`Invita`, `Recuerda`, `Celebra` en `DemoEventPortalPage.tsx` y `EditorialPlans.tsx`).
- **COMBINAR / MEJORAS DE INTEGRACIÓN APLICADAS:**
  - Enlace bidireccional **CRM ↔ Studio**: botón `CRM Comercial` (`/admin/commercial`) en `LocalStudioWorkspacePage.tsx` y botón `Abrir Aurevia Studio` (`/local/studio`) en `AdminCommercialPage.tsx`.
  - Corrección de cabecera móvil en `LocalStudioWorkspacePage.tsx` (`md:sticky md:top-0` para no tapar el contenido al hacer scroll en `390px`).
  - Corrección de contraste en `AureviaSocialStudioPanel.tsx` (gradiente oscuro `#14261F -> #111815` bajo texto claro).
  - Registro conjunto en `router.tsx` de todas las rutas de Codex (`/local/studio/:eventId`, `/demo/signature-motion/...`) y Antigravity (`/demo/tema/:themeId`, `/demo/motion-lab`).

---

## 3. Persistencia y Modelo de Datos
- **Entorno local aislado:** `localEventStore.ts` persiste eventos, diseño, paletas, encuadre (`heroFocusX/Y`), configuración de `Signature Motion`, secciones, Aurevia Play y Aurevia Social en `localStorage` (`aurevia_play_v2_local_events_v1`), manteniéndose tras recargar y cerrar/reabrir Studio.
- **Producción / Supabase:** Los cambios en `EventVisualEditor.tsx` y `CreativeStudioPanels.tsx` utilizan el mismo esquema `InvitationConfig` (`config.theme`, `config.motion`, `config.sections`, `config.social`, `config.playV2`) sin duplicar tablas ni ejecutar migraciones sobre producción.

---

## 4. Aurevia Living Background (Consolidación Aprobada)
- **Componente único reutilizable:** `src/components/cinematic/AureviaLivingBackground.tsx` (combina *Silk Flow*, *Luminous Dust*, *Living Reflections* y *Interactive Atmosphere*, respetando `prefers-reduced-motion`, pausa fuera de pantalla y adaptación automática de contraste para fondos claros y oscuros).
- **Integración global en el motor:** `UniversalInvitationRenderer.tsx` utiliza `AureviaLivingBackground` como fondo ambiental predeterminado para todas las categorías (`Bodas`, `XV Años`, `Cumpleaños`, `Baby Shower`, `Graduaciones`, `Corporativos`), planes (`Invita`, `Recuerda`, `Celebra`), `/experiencias` y eventos creados o editados desde Studio (`/local/studio` y `MotionStudioPanel` en `CreativeStudioPanels.tsx`).
- **Herencia y controles:** Hereda automáticamente `theme.backgroundColor`, `theme.accentColor`, `theme.secondaryColor` y `motion.lightingColor`, además de activación/desactivación e intensidad desde `config.motion` sin duplicar motores.

## Ambientación de invitaciones · Motion Pro

Base Neon 6d03c2f. Implementación 5d6e653. Usar el parche Aurevia-Motion-Pro.patch una sola vez, después de comprobar git apply --check sobre un árbol sin cambios concurrentes. Sin migraciones ni nuevas dependencias.

AmbientControls en CreativeStudioPanels comparte los controles con LocalInvitationDesign. AmbientSceneLayer consume motion en UniversalInvitationRenderer. ambientPaint.ts define la pintura de invitaciones y miniaturas. ambientAutoColor es opcional. La profundidad guarda el nivel y cada nivel propone velocidad, densidad y opacidad editables. Mantener la capa Marble y los controles de apertura y audio de Neon.

Para reproducir la comparación local, compilar la versión previa en dist-before y la nueva en dist con Vite. Ejecutar node scripts/motion-preview/build.mjs y servir los dos directorios en 127.0.0.1 con Vite preview, puertos 5180 y 5181 respectivamente. Abrir /compare.html en 5181. Los ejemplos usan el almacén de eventos locales y conservan los borradores entre visitas. No incorporar los archivos de prueba al despliegue público.

Verificado en Chromium con las tres invitaciones, guardado local, recarga, cambio de efecto, color e intensidad. Pendientes Safari, teléfonos físicos y persistencia remota. No se probó el panel con sesión administrativa real.

## Corrección global de ambientación · c0b8dd3

Base 20cedba. La capa compartida mide el contenedor, suaviza los cuatro bordes, compensa el desplazamiento y mantiene trayectorias deterministas. XV Glam monta una sola capa de ambientación. La paleta conserva las preferencias ambientales y el color manual explícito. No hay migraciones ni cambios de planes.

Compilar la base en dist y la revisión en dist-responsive. Ejecutar node scripts/motion-preview/build.mjs. Servir con vite preview --configLoader runner --host 127.0.0.1 --strictPort en 5180 y 5181 respectivamente usando --outDir y --port. Abrir /compare.html?id=7, /review.html y /review.html?paint en 5181. Estos auxiliares son solo para pruebas locales.

Se verificaron 64 disposiciones en Chromium, las seis categorías y Marble, los 14 efectos y 182 pares ordenados, y la pintura con 39 colecciones por 8 paletas. Los controles persistieron en un borrador local. Pendientes dispositivos físicos, Safari y persistencia remota. Mantener intactos los cambios concurrentes de Neon.
