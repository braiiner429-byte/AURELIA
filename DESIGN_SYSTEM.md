# AUREVIA — Design System (Fase 7: Signature)

## 1. Dirección Artística
- **Concepto:** Modern Luxury, Editorial Design, Quiet Luxury, Cinematic Experience, Mobile First.
- **Comunicación:** *AUREVIA — Cada momento. Una experiencia.*

## 2. Tokens de Color (`tailwind.config.ts` & `src/index.css`)
- **Marfil (`ivory`):** `#FAF8F3` (fondo principal editorial)
- **Arena (`sand`):** `#EDE5D8` (superficies suaves, separadores y tarjetas secundarias)
- **Oro champaña (`champagne`):** `#B99A61` (acentos, iconos y badges destacados)
- **Oro champaña oscuro (`champagne-dark`):** `#826735` (texto pequeño sobre fondos claros para cumplir contraste)
- **Esmeralda profundo (`emeraldDeep`):** `#193B32` (titulares, botones primarios, secciones editoriales oscuras)
- **Grafito (`graphite`):** `#202320` (cuerpo de texto principal) y `#585E58` (`graphite-muted`)

## 3. Tipografía
- **Títulos Editoriales:** `Cormorant Garamond` (`font-serif`)
- **Navegación, formularios y datos:** `Manrope` (`font-sans`)
- **Monogramas / Marca:** `Cinzel` (`font-display`)

## 4. Cuatro Experiencias Diferenciadas
1. **Sitio Comercial (`/`):** Editorial, espaciado amplio, sin estética ERP.
2. **Portal de Invitados (`/e/:slug*`):** Mobile-first, botones táctiles grandes, adaptado a los tokens de cada evento.
3. **Administración (`/admin*`):** Estructurado, eficiente, con navegación superior clara y `noindex`.
4. **Control Center & Pantalla Gigante (`/admin/events/:id/live`, `/screen/:slug`):** Operación audiovisual en modo oscuro profesional (`#0B0E11`) y proyección limpia 16:9.
5. **Showroom Editorial (`/demo`, `/demo/:demoSlug`):** Tres celebraciones completas con identidad propia independiente de la marca corporativa, navegación móvil integrada y selector de etapas (`Antes`, `Durante`, `Después`).
