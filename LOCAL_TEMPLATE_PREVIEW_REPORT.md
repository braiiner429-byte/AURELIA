# LOCAL TEMPLATE PREVIEW REPORT

**Fecha:** 2026-11-27  
**Entorno:** Local únicamente (`http://localhost:5173/` y `http://192.168.80.28:5173/`). Sin publicación en Netlify.

## 1. Enlaces Locales para Revisión
- **Showroom Completo (9 plantillas):** `http://localhost:5173/demo/templates/new-categories` | Red local: `http://192.168.80.28:5173/demo/templates/new-categories`
- **Baby Shower (3 estilos):** `http://localhost:5173/demo/baby-shower` | Red local: `http://192.168.80.28:5173/demo/baby-shower`
- **Graduaciones (3 estilos):** `http://localhost:5173/demo/graduacion` | Red local: `http://192.168.80.28:5173/demo/graduacion`
- **Corporativos (3 estilos):** `http://localhost:5173/demo/corporativo` | Red local: `http://192.168.80.28:5173/demo/corporativo`
- **Aurevia Studio (Creación y Editor):** `http://localhost:5173/admin/events/new`

## 2. Archivos Creados / Modificados
- `src/types/template.types.ts`: `templateCategory` y `categoryMetaSchema`.
- `src/lib/stylePresets.ts`: 9 nuevos presets + agrupación por categoría (`STYLE_CATEGORY_LABELS`, `getPresetsByCategory`).
- `src/features/templates/data/newCategoryTemplates.ts`: 9 configuraciones completas y demostraciones listas.
- `src/features/templates/components/CategoryDecorations.tsx`: atmósferas animadas (`CategoryAtmosphereBackdrop`) y tarjetas editables de categoría (`CategoryHighlightSection`).
- `src/features/templates/components/UniversalInvitationRenderer.tsx`: renderizado unificado de las nuevas categorías.
- `src/features/editor/CreativeStudioPanels.tsx`, `src/features/editor/EventVisualEditor.tsx`, `src/features/events/pages/EventCreatePage.tsx`, `src/features/events/api/eventsApi.ts`: integración en Studio.
- `src/features/demo/NewCategoriesShowroomPage.tsx` y `src/app/router.tsx`: showroom y rutas locales.
- `public/images/editorial/baby-shower-cover.jpg`, `graduation-cover.jpg`, `corporate-cover.jpg`.

## 3. Funcional vs. Visual/Prototipo
- **Completamente funcional:** renderizado en `UniversalInvitationRenderer`, selector móvil/PC, animaciones y partículas, cambio de estilo en tiempo real, apertura cinematográfica, creación en Studio (`/admin/events/new`) y persistencia en `draft_config` / `published_config`.
- **Visual / ilustrativo de showroom:** textos, ponentes, patrocinadores y fotografías de las 9 muestras en `/demo/templates/new-categories` son demostrativos locales; la edición avanzada de listas de `speakers` y `sponsors` se realiza desde `draft_config` o ampliando sub-formularios en Studio (los campos principales de empresa, CTA, contacto, web, padres, bebé, carrera, universidad y dedicatoria ya tienen inputs directos en `EventVisualEditor.tsx`).
