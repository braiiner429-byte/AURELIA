# AUREVIA INVITA — Reporte de Plantilla XV Glam

**Fecha:** 27 de noviembre de 2026  
**Referencia inspeccionada:** `https://amareainvita.com/templates/amarea-xv-glam/index.html`  
**Demo publicada en Aurevia:** `https://aurevia-signature-preview.netlify.app/demo/invita/xv-glam`  
**Plan comercial:** Aurevia Invita (`$49.900 COP`)

---

## 1. Comparación Visual y Funcional (Referencia vs. Aurevia XV Glam)

| Aspecto | Referencia (`amarea-xv-glam`) | Aurevia XV Glam |
| :--- | :--- | :--- |
| **Estética y Paleta** | Negro carbón Art Deco, dorado degradado y marfil | Negro cálido (`#0B0B0D` / `#131317`), dorado champaña (`#D4AF37` / `#E7C873`) y marfil (`#FAF6EE`) |
| **Tipografías** | Cinzel + Cormorant Garamond + Josefin Sans | Cinzel (títulos y monograma XV) + Cormorant Garamond (citas y familia) + Montserrat (UI y botones) |
| **Apertura con Sello** | Puertas 3D verticales con sello octogonal `XV` y activación de música | Puertas 3D Art Deco propias con sello romboidal/octogonal `XV`, nombre de la quinceañera, música tras clic explícito y opción de entrar sin música + botón flotante de silencio |
| **Portada** | Kicker, nombre, retrato en arco dorado y fecha | Kicker `MIS XV AÑOS`, protagonista `XV` en degradado dorado, nombre, retrato en arco dorado con zoom suave, fecha/hora y mensaje de bienvenida |
| **Padres y Padrinos** | Padres y padrinos en bloque introductorio | Sección editable de Padres y Padrinos con opción de ocultar si no corresponde |
| **Cuenta Regresiva** | Días, horas, minutos y segundos | Contador real conectado a `eventDate` y `timezone`, con mensaje de celebración al llegar a cero |
| **Ubicaciones** | Solo Recepción + Google Maps | Ceremonia y Recepción configurables de forma independiente con Google Maps y Waze |
| **Fotografías** | 3 fotografías editoriales propias (sin galería colaborativa) | 3 fotografías editoriales propias (`/images/demo/xv-glam-*.jpg`) con `RevealOnScroll`, sin galería colaborativa |
| **Cronograma** | Línea de tiempo vertical dorada | Línea de tiempo vertical dorada con horarios, hitos y descripciones editables |
| **Vestuario** | Etiqueta + 4 círculos de color | Código de vestimenta + nota de color reservado + 4 muestras circulares de colores recomendados |
| **Regalos** | Lluvia de sobres + Transferencia en modal | Lluvia de sobres y Transferencia bancaria en modal (`Ver datos bancarios` + botón copiar), ambos ocultables |
| **Confirmación RSVP** | Modal con Asistiré/No podré/Tal vez, teléfono, correo, mensaje y canción | Modal (y `EventRSVP` en eventos reales con token `?t=`) con Asistiré/No podré/Tal vez, nombre, teléfono, correo, acompañantes según cupo, mensaje y canción sugerida opcional |
| **Despedida** | Fotografía final, nombre, fecha y firma | Fotografía final con degradado cálido, `Te Espero`, nombre, fecha, mensaje y firma discreta de Aurevia |

---

## 2. Confirmación de Restricciones del Plan Invita ($49.900 COP)

Definidas en `INVITA_PLAN_PERMISSIONS` dentro de `src/features/demo/DemoInvitaXvGlamPage.tsx` y en el renderizador exclusivo `XvGlamInvitationView.tsx` (que omite `IntegratedExperiencesHub` e `InvitationBottomNav`):
- **Incluye:** Invitación digital, música, animaciones, confirmación de asistencia (RSVP), ubicaciones (Ceremonia y Recepción).
- **Excluye explícitamente:** Galería colaborativa en vivo (`liveGallery: false`), cámara con marcos (`photoBooth: false`), juegos (`games: false`), ranking (`ranking: false`), cabina DJ interactiva (`djBooth: false`), consulta de mesa (`tableLookup: false`), control de ingreso (`checkIn: false`), dedicatorias por voz (`voiceMemories: false`) y pantalla gigante (`bigScreen: false`).

---

## 3. Archivos Creados y Modificados

- `src/types/template.types.ts` — Registro de `xv_glam` en `TemplateId`, `TEMPLATE_PRESETS.xv_glam` y esquemas editables (`familySectionSchema`, `ceremonyLocationSchema`, `bankTransferSchema`, `closingSectionSchema`).
- `src/features/templates/components/XvGlamInvitationView.tsx` — Plantilla editorial completa con apertura 3D, música, portada, padres/padrinos, cuenta regresiva, ubicaciones independientes, cronograma, vestuario, regalos con modal de transferencia, RSVP modal y despedida.
- `src/features/templates/components/UniversalInvitationRenderer.tsx` — Enrutamiento automático a `XvGlamInvitationView` cuando `templateId === 'xv_glam'`.
- `src/features/editor/EventVisualEditor.tsx` — Inclusión de `xv_glam` en el selector de plantillas de Creative Studio.
- `src/features/demo/DemoInvitaXvGlamPage.tsx` — Demostración ficticia `Mis XV años — Isabella` (`/demo/invita/xv-glam`) con portada Open Graph personalizada.
- `src/app/router.tsx` — Ruta `/demo/invita/xv-glam`.
- `src/features/public/HomePage.tsx` — Botón `Ver invitación de ejemplo` en la tarjeta del plan **Invita** ($49.900 COP).
- `src/features/public/DemoHubPage.tsx` — Separación del catálogo en `INVITACIONES DIGITALES` (Plan Invita) y `EXPERIENCIAS INTERACTIVAS` (planes superiores).
- `public/images/demo/xv-glam-portrait.jpg`, `xv-glam-gala.jpg`, `xv-glam-closing.jpg` — Fotografías editoriales generadas para la demostración.

---

## 4. Pruebas y Alcance

- **Inspección de referencia:** Recorrido completo en navegador sobre `https://amareainvita.com/templates/amarea-xv-glam/index.html` con capturas de apertura, secciones y modal RSVP.
- **Compilación:** `npm run build` (`tsc --noEmit && vite build`).
- **Verificación en Signature Preview:** Navegación desde el botón `Ver invitación de ejemplo` en la tarjeta del plan **Invita** ($49.900 COP) en `/` hacia `/demo/invita/xv-glam`, apertura del sello `XV`, recorrido completo y apertura del modal RSVP.
- **Nota sobre dispositivos físicos:** La verificación automatizada se realizó en navegador de escritorio y viewport móvil simulado; las pruebas en hardware físico (iPhone/Android/iPad) quedan pendientes de validación manual.
