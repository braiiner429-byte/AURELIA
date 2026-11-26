# AUREVIA — Personalización de Estilos y Plantillas Reutilizables

## 1. Separación Técnica (`src/types/template.types.ts` y `src/lib/stylePresets.ts`)
La arquitectura separa de forma independiente:
- **Estructura e Identidad Visual:** `stylePresetId`, `templateId`, `theme` (6 tokens de color + tipografías), `identity` (botones, tarjetas, texturas, ornamentos).
- **Animaciones y Aperturas:** `motion` (apertura A-G, partículas, iluminación, transiciones, parallax).
- **Audio:** `audio` (pista, volumen, loop, fade).
- **Contenido del Evento:** `honorees`, `title`, `subtitle`, `location`, `schedule`, `dressCode`, `giftInfo`, `customMessages`.
- **Brand Studio (`src/lib/brandConfig.ts`):** Mantiene la identidad corporativa de AUREVIA separada de cada evento publicado.

## 2. Ocho Estilos Universales Reutilizables
1. **Romantic Ivory** (`romantic_ivory`)
2. **Royal Emerald** (`royal_emerald`)
3. **Golden Night** (`golden_night`)
4. **Royal Sapphire** (`royal_sapphire`)
5. **Rose Elegance** (`rose_elegance`)
6. **Modern Pearl** (`modern_pearl`)
7. **Burgundy Prestige** (`burgundy_prestige`)
8. **Botanical Essence** (`botanical_essence`)

## 3. Guardar y Reutilizar Diseños
Desde la pestaña **Plantillas** del Creative Studio:
- Puedes guardar la combinación actual (colores, tipografías, texturas, ornamentos, apertura e iluminación) para reutilizarla en otros eventos.
- **Aislamiento de privacidad:** Al guardar o exportar en JSON un diseño, nunca se copian invitados, fotografías privadas, dedicatorias, pedidos musicales ni resultados de juegos.
