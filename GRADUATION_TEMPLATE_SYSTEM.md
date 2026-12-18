# GRADUATION TEMPLATE SYSTEM

## Plantillas Creadas (3)

| ID interno (`stylePresetId`) | Nombre | Dirección artística & paleta | Demo local |
| :--- | :--- | :--- | :--- |
| `golden_achievement` | **Golden Achievement** | Gala nocturna en negro (`#0A0C10`), dorado luminoso (`#D4AF37`) y marfil (`#FAF6EE`), partículas doradas e iluminación ambiental | `/demo/graduacion?style=golden_achievement` |
| `future_motion` | **Future Motion** | Energía moderna en azul profundo (`#091428`), acentos cian (`#38BDF8`) y blanco (`#F4F8FF`), reflejos cristalinos dinámicos | `/demo/graduacion?style=future_motion` |
| `academic_prestige` | **Academic Prestige** | Tradición sobria en vino tinto (`#5C1927`), azul marino (`#18294A`), beige (`#F8F4EC`) y dorado antiguo (`#B58D3D`) | `/demo/graduacion?style=academic_prestige` |

## Contenido Editable Soportado
- Nombre del graduado (`honorees`)
- Carrera o logro (`categoryMeta.degreeOrAchievement`)
- Institución académica (`categoryMeta.institutionName`)
- Dedicatoria familiar (`categoryMeta.familyDedication`)
- Cronograma ceremonia/recepción, mapa, cuenta regresiva, dress code, galería de fotos, RSVP y módulos interactivos.

## Integración en Aurevia Studio
- Disponible bajo la pestaña **Graduaciones** en `/admin/events/new` y en `Estilo & Colores` (`CreativeStudioPanels.tsx`), con campos editables dedicados en **Identidad & Textos**.
