# CORPORATE TEMPLATE SYSTEM

## Plantillas Creadas (3)

| ID interno (`stylePresetId`) | Nombre | Dirección artística & paleta | Demo local |
| :--- | :--- | :--- | :--- |
| `executive_black` | **Executive Black** | Gala ejecutiva en carbón (`#0F1115`), gris oscuro (`#181B22`) y dorado metálico (`#C7B27C`), enfoque sobrio de alto nivel | `/demo/corporativo?style=executive_black` |
| `business_pulse` | **Business Pulse** | Lanzamiento tecnológico en azul corporativo (`#0F3A68`), blanco limpio (`#F8FAFC`) y acento cian (`#0EA5E9`) | `/demo/corporativo?style=business_pulse` |
| `modern_summit` | **Modern Summit** | Congreso y networking en azul oscuro (`#0E2439`), esmeralda corporativo (`#134E4A`) y verde acento (`#10B981`) | `/demo/corporativo?style=modern_summit` |

## Contenido Editable Soportado
- Nombre del evento y empresa organizadora (`categoryMeta.companyName`)
- Speakers con nombre, cargo y tema (`categoryMeta.speakers`)
- Patrocinadores (`categoryMeta.sponsors`)
- CTA principal editable (`categoryMeta.ctaLabel` / `ctaUrl`)
- Materiales del evento, correo de contacto y sitio web oficial (`materialsNote`, `contactEmail`, `officialWebsite`)
- Agenda/cronograma, mapa, vestimenta, RSVP y Photo Live.

## Integración en Aurevia Studio
- Disponible bajo la pestaña **Eventos Corporativos** en `/admin/events/new` (`suggestedDbEventType = 'corporate'`) y en `Estilo & Colores` (`CreativeStudioPanels.tsx`), con campos editables en **Identidad & Textos**.
