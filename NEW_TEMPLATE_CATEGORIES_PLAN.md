# AUREVIA — Plan Arquitectónico de Nuevas Categorías de Plantillas

**Estado:** Implementado en entorno local (`http://localhost:5173/`). Sin publicación en Netlify.

## 1. Arquitectura Reutilizable
Se amplió el motor existente sin duplicar renderizadores ni requerir cambios destructivos en PostgreSQL:
- **Esquema y tipos (`src/types/template.types.ts`)**: `templateCategory` (`baby_shower`, `graduation`, `corporate`, `wedding`, `quinceanera`, `birthday_vip`) y `categoryMeta` (campos editables propios de cada categoría) almacenados dentro de `draft_config` / `published_config`.
- **Catálogo de estilos (`src/lib/stylePresets.ts`)**: 17 colecciones en total (`STYLE_CATEGORY_LABELS`, `getPresetsByCategory`), conservando las 8 existentes e incorporando 9 nuevas plantillas agrupadas en 3 categorías.
- **Compatibilidad BD (`events`)**: cada plantilla mapea `suggestedDbEventType` (`'other'` o `'corporate'`) y `baseTemplateId` (`'luxury_classic' | 'royal_emerald' | 'golden_night'`) para guardar en Supabase sin alterar restricciones CHECK existentes.
- **Capa visual y movimiento (`src/features/templates/components/CategoryDecorations.tsx`)**: atmósferas animadas ligeras (`CategoryAtmosphereBackdrop`) y bloques editables (`CategoryHighlightSection`) integrados en `UniversalInvitationRenderer.tsx`.

## 2. Fases Completadas
- **Fase A**: Auditoría de `template.types.ts`, `stylePresets.ts`, `EventCreatePage.tsx`, `CreativeStudioPanels.tsx` y `EventVisualEditor.tsx`.
- **Fases B–D**: Creación de las 9 plantillas (`Sweet Bloom`, `Little Dream`, `Modern Baby`, `Golden Achievement`, `Future Motion`, `Academic Prestige`, `Executive Black`, `Business Pulse`, `Modern Summit`) y 3 fotografías editoriales base en `public/images/editorial/`.
- **Fase E**: Selector por categorías en **Aurevia Studio** (`EventCreatePage.tsx`, `UniversalStylePanel` en `CreativeStudioPanels.tsx` y edición de `categoryMeta` en `EventVisualEditor.tsx`).
- **Fase F**: Showroom interactivo local (`/demo/templates/new-categories`, `/demo/baby-shower`, `/demo/graduacion`, `/demo/corporativo`) en `NewCategoriesShowroomPage.tsx`.
