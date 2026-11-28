# SESSION STATUS — 2026-11-28

- **Rama activa:** `feat/aurevia-play-v2` (desarrollo exclusivamente local — NO publicado en Netlify, NO fusionado a `master`).
- **Puntos de recuperación locales:**
  - `backup-play-v2-pre-signature` (antes del rediseño Signature de Play V2).
  - `backup-experiencias-pre-redesign` (antes del rediseño comercial de `/experiencias`).
- **Producción actual (intacta, Fase A):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto en migraciones `001`–`018`; sin cambios en producción.
- **Avances locales completados hoy:**
  1. **Rediseño Estratégico del Showroom `/experiencias` (`DemoHubPage.tsx`, `ShowroomStylePreviewModal.tsx`, `experiencesCatalog.ts`):**
     - Nuevo recorrido comercial en 7 secciones con precios al final: Portada comercial → Selección visual de celebraciones (6 categorías) → Colección Aurevia alimentada directamente desde Aurevia Studio (18 estilos reales con miniaturas verticales de invitación) → Demostraciones interactivas → *"Mucho más que una invitación."* (5 pilares editoriales alternados) → Planes y precios reales intactos (*Invita* $49.900, *Recuerda* $119.900, *Celebra* $199.900 Recomendado, *Impresiona* $349.900 + armador a medida) → Cotización inteligente persistente (`sessionStorage` + parámetros URL) con mensaje contextualizado para WhatsApp y correo.
     - Visor de estilos a pantalla completa en móvil y salón de dos columnas en escritorio renderizando la invitación real (`UniversalInvitationRenderer` / `XvGlamInvitationView`) con paleta cromática, rasgos visuales, apertura bajo demanda y conservación de categoría al regresar de demostraciones.
     - Validado sin overflow horizontal en `360px`, `390px`, `768px` y `1440px` (`0` errores de consola).
  2. **Aurevia Play V2 — Signature Experience Redesign:**
     - Completado en `/demo/play`, `/demo/play/control`, `/demo/play/tv` y pestaña *Aurevia Play* en Aurevia Studio. Identificado claramente en `/experiencias` como prototipo en desarrollo local (`import.meta.env.DEV`) para no presentarlo aún como funcionalidad publicada.
- **Limitaciones reales actuales:**
  - Los estilos de Studio que no poseen un evento de demostración independiente multi-módulo muestran su invitación real completa e interactiva dentro del visor de `/experiencias`, indicando con transparencia que pueden combinarse con cualquier plan sin exponer botones inactivos.
  - Aurevia Play V2 continúa operando sobre motor local (`BroadcastChannel` + `localStorage`) pendiente de conexión a Supabase Realtime antes de cualquier futura publicación.
- **Build y Typecheck:** `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Servidor local LAN activo (`0.0.0.0:5173`):**
  - Showroom `/experiencias`: `http://localhost:5173/experiencias` y `http://192.168.80.28:5173/experiencias`
  - Play V2 local: `http://localhost:5173/demo/play`, `/demo/play/control`, `/demo/play/tv`
