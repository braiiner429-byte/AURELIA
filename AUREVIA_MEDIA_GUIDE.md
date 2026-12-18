# Guía Fotográfica de Aurevia (`AUREVIA_MEDIA_GUIDE.md`)

Esta guía reúne los espacios fotográficos centralizados en `src/features/public/aurevia-next/media/celebrationMediaLibrary.ts` y en `public/images/`.

Para reemplazar cualquier fotografía definitiva:
1. Guarda la imagen en la ruta exacta indicada (idealmente en **`.webp`** y su respaldo **`.jpg`** con el mismo nombre base).
2. No es necesario modificar componentes, animaciones ni rutas: `EditorialPicture` sirve automáticamente `.webp` con respaldo `.jpg`.
3. Si cambias el nombre de un archivo o agregas más variantes, actualiza únicamente su entrada en `celebrationMediaLibrary.ts`.

---

## 1. Fotografías por Categoría de Celebración

| Categoría | Sección donde aparece | Archivo recomendado | Ruta en el proyecto | Orientación | Relación de aspecto | Resolución recomendada | Tipo de escena sugerida |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Bodas** | Hero, Universos, Planes (`Invita`), Cierre 3D, Demo Boda | `demo-wedding-cover.webp` / `.jpg` | `public/images/editorial/` | Vertical | `3:4` | `1200×1600 px` | Retrato principal de los novios con luz cálida y margen superior libre para rostros |
| **Bodas** | Hero, Universos, Aurevia Social, Memories, Planes (`Recuerda`), Play | `wedding-moment-1.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Salida de ceremonia entre pétalos o aplausos con invitados alrededor |
| **Bodas** | Hero, Aurevia Live, Memories, Play, Social, Demo Boda | `wedding-moment-2.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Primer baile o brindis nocturno rodeado de luces cálidas y abrazos |
| **XV años** | Hero, Planes (`Invita`), Demo XV Años | `demo-xv-cover.webp` / `.jpg` | `public/images/editorial/` | Vertical | `3:4` | `1200×1600 px` | Retrato editorial elegante de quinceañera antes de entrar al salón |
| **XV años** | Hero, Universos, Cierre 3D, Social | `xv-glam-portrait.webp` / `.jpg` | `public/images/demo/` | Vertical | `3:4` | `1200×1600 px` | Plano medio vertical de la quinceañera en salón iluminado |
| **XV años** | Hero, Universos, Aurevia Live, Planes (`Recuerda`), Social | `xv-glam-gala.webp` / `.jpg` | `public/images/demo/` | Horizontal | `16:9` | `1920×1080 px` | Vista amplia del salón de gala iluminado con mesas y pista |
| **XV años** | Aurevia Memories, Planes (`Celebra`), Social, Demo XV | `xv-glam-closing.webp` / `.jpg` | `public/images/demo/` | Horizontal | `4:3` | `1400×1050 px` | Amigas y familiares abrazándose o celebrando en pista al cierre |
| **Cumpleaños** | Hero, Universos, Planes (`Invita`), Cierre 3D, Demo Cumpleaños | `demo-birthday-cover.webp` / `.jpg` | `public/images/editorial/` | Vertical | `3:4` | `1200×1600 px` | Retrato festivo con luces cálidas, torta o velas encendidas |
| **Cumpleaños** | Hero, Universos, Aurevia Memories, Planes (`Recuerda`), Social | `birthday-moment-1.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Familia o amigos brindando y riendo alrededor de la mesa |
| **Cumpleaños** | Planes (`Celebra`), Aurevia Social, Demo Cumpleaños | `birthday-moment-2.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Baile, risas o celebración espontánea entre invitados |
| **Baby Shower** | Hero, Universos, Aurevia Memories, Cierre 3D, Demo Baby Shower | `baby-shower-cover.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Futuros padres sonriendo en familia durante una tarde luminosa |
| **Baby Shower** | Universos, Planes (`Invita` / `Recuerda`), Social | `baby-shower-moment-1.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Mesa dulce, obsequios y detalles íntimos de bienvenida |
| **Baby Shower** | Hero, Planes (`Celebra`), Social | `baby-shower-moment-2.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Juegos, abrazos y emoción compartida entre familiares y amigas |
| **Graduaciones** | Hero, Universos, Aurevia Memories, Planes (`Recuerda`), Cierre 3D, Demo Grado | `graduation-cover.webp` / `.jpg` | `public/images/editorial/` | Vertical | `3:4` | `1200×1600 px` | Graduado/a con diploma o toga rodeado de orgullo familiar |
| **Corporativos** | Hero, Universos, Cierre 3D, Demo Corporativo | `corporate-cover.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `16:9` | `1920×1080 px` | Escenario corporativo, gala anual o encuentro institucional |
| **Corporativos** | Hero, Universos, Planes (`Recuerda`), Social | `corporate-moment-1.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Equipo compartiendo un brindis de reconocimiento o integración |
| **Corporativos** | Planes (`Celebra`), Aurevia Social, Demo Corporativo | `corporate-moment-2.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `4:3` | `1400×1050 px` | Recepción elegante o actividad participativa de empresa |

---

## 2. Espacios Transversales de Producto (Hero, Social, Play, Live y Planes)

| Sección | Archivo recomendado | Ruta en el proyecto | Orientación | Relación de aspecto | Resolución recomendada | Tipo de escena sugerida |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero / Aurevia Live / Play (`Cuatro Momentos`)** | `hero-celebration.webp` / `.jpg` | `public/images/editorial/` | Horizontal | `16:9` | `1920×1080 px` | Celebración nocturna abierta con brindis, luces y ambiente colectivo |
| **Aurevia Social / Memories / Play / Planes** | `step-4-disfruta.webp` / `.jpg` | `public/images/steps/` | Horizontal | `4:3` | `1400×1050 px` | Invitados sonriendo y tomando una selfie o foto desde su celular |
| **Planes (`Invita` secundaria) / Demo Social** | `step-2-personalizamos.webp` / `.jpg` | `public/images/steps/` | Horizontal | `4:3` | `1400×1050 px` | Detalle elegante de papelería/invitación o preparación de la celebración |

---

## Recomendaciones Técnicas para Entrega

- **Rostros seguros**: evita rostros muy pegados a los bordes superior o lateral (`15 %` de margen superior recomendado) para conservar el encuadre automático en móvil y escritorio.
- **Formato óptimo**: entrega preferiblemente en `.webp` (`calidad 82–88`, peso `< 250 KB`) junto con su copia `.jpg`.
- **Sin duplicar lógica**: al mantener las rutas de esta tabla y el registro `celebrationMediaLibrary.ts`, todas las animaciones (Drift Wall, galería 3D, arco curvo de Memories, pantalla LED de Live, secuencia de Play y Planes) actualizarán automáticamente sus imágenes.
