# BABY SHOWER TEMPLATE SYSTEM

## Plantillas Creadas (3)

| ID interno (`stylePresetId`) | Nombre | Dirección artística & paleta | Demo local |
| :--- | :--- | :--- | :--- |
| `sweet_bloom` | **Sweet Bloom** | Tierna floral en crema (`#FDF8F4`), rosa empolvado (`#8C5259`), verde salvia (`#7A9484`) y dorado suave (`#D4A574`), pétalos flotantes y seda | `/demo/baby-shower?style=sweet_bloom` |
| `little_dream` | **Little Dream** | Soñadora de cuento en celeste claro (`#F3F7FC`), azul cielo (`#486588`), lila suave (`#8B7EB8`) y destellos cristalinos | `/demo/baby-shower?style=little_dream` |
| `modern_baby` | **Modern Baby** | Editorial minimalista en arena (`#F8F4EE`), verde seco (`#4A6356`) y terracota suave (`#B87259`), polvo dorado sutil | `/demo/baby-shower?style=modern_baby` |

## Contenido Editable Soportado
- Nombre del evento (*Baby Shower de Emma*, *Bienvenida Baby Noah*, *Dulce Espera de Sofía*)
- Nombre del bebé (`categoryMeta.babyName`)
- Padres / Anfitriones (`categoryMeta.parentsNames`)
- Actividades del evento (`categoryMeta.activitiesNote`)
- Fecha/hora, ubicación + Google Maps/Waze, cuenta regresiva, vestimenta, lista de regalos, galería, RSVP, cronograma y Photo Live.

## Integración en Aurevia Studio
- Disponible bajo la pestaña **Baby Shower** en `/admin/events/new` y en `Estilo & Colores` (`CreativeStudioPanels.tsx`), con campos editables dedicados en la pestaña **Identidad & Textos** de `EventVisualEditor.tsx`.
