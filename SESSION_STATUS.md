# SESSION STATUS — 2026-11-28

- **Rama activa:** `feat/aurevia-play-v2` (desarrollo exclusivamente local — **NO** publicado en Netlify, **NO** fusionado a `master`).
- **Puntos de recuperación locales:**
  - `backup-play-v2-pre-signature` (antes del rediseño Signature de Play V2).
  - `backup-experiencias-pre-redesign` (antes del rediseño comercial de `/experiencias`).
  - `backup-play-v2-pre-studio-client` (antes de la integración de Studio, Editor de Juegos y Portal Cliente).
- **Producción actual (intacta):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto en migraciones `001`–`018`; sin modificaciones en producción.
- **Avances locales completados hoy:**
  1. **Aurevia Play V2 — Studio, Game Editor & Client Experience (`AUREVIA_PLAY_STUDIO_CLIENT_REPORT.md`):**
     - **5 interfaces conectadas al mismo evento, identidad y motor:** Aurevia Studio (`/local/studio/:eventId` + pestaña `Entrega del evento` en `EventDirectorPage`), Portal privado del cliente **«Mi celebración»** (`/mi-celebracion/:eventSlug?k=...`), **Aurevia Play** integrado en invitación y público (`/play/:eventSlug`), **Play Control** protegido para DJ/iPad (`/play/:eventSlug/control?dj=...`) y **Play TV** 16:9 protegido (`/play/:eventSlug/tv?tv=...`).
     - **Editor compartido (`PlayV2StudioPanel` en modos `studio` y `client`):** 8 subsecciones en Studio, edición completa de Trivia, El gran dilema, Cuatro momentos + Collage, El mensaje secreto y Gran final con pruebas reales aisladas, banco determinístico para las 6 celebraciones, importación CSV/XLSX con validación previa, validador real de preparación, bloqueo competitivo durante partida activa, modalidad independiente (`Standalone`) y centro de entrega QR + plantillas de WhatsApp.
     - **Seguridad y validación visual:** respuestas y frase secreta ordenadas ocultas en la proyección pública antes de su revelación; tokens verificados por rol sin permitir paso de sesiones anónimas; recorrido obligatorio de 27 pasos y 2 iteraciones validados en `360px`, `390px`, `768px`, `1440px` y `1920×1080` sobre `Valeria & Alejandro` (`Romantic Ivory`) con `0` errores de consola.
  2. **Rediseño Estratégico del Showroom `/experiencias` (`EXPERIENCIAS_SHOWROOM_COMPARISON.md`):**
     - Recorrido comercial en 7 etapas con precios al final, 18 estilos reales de Studio con visor interactivo y cotizador persistente.
  3. **Aurevia Play V2 — Signature Experience Redesign (`AUREVIA_PLAY_SIGNATURE_REPORT.md`):**
     - Experiencia de lujo en `/demo/play`, `/demo/play/control` y `/demo/play/tv`.
- **Limitaciones reales actuales:**
  - El ecosistema multi-evento de prueba de Aurevia Play V2 opera sobre persistencia local aislada (`localStorage` + `BroadcastChannel`); la migración de referencia con tablas, RLS y bloqueo de edición en vivo quedó documentada en `supabase/local_only/20261128000019_aurevia_play_v2.sql` pendiente de aprobación antes de tocar Supabase remoto.
- **Build y Typecheck:** `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Servidor local LAN activo (`0.0.0.0:5173`):**
  - Studio local (`Valeria & Alejandro`): `http://localhost:5173/local/studio/local-valeria-alejandro`
  - Portal cliente «Mi celebración»: `http://localhost:5173/mi-celebracion/valeria-alejandro?k=cl_valeria_alejandro_2027`
  - Invitación integrada: `http://localhost:5173/local/invitacion/valeria-alejandro`
  - Aurevia Play / Control / TV: `http://localhost:5173/play/valeria-alejandro`, `/control?dj=dj_valeria_alejandro_2027`, `/tv?tv=tv_valeria_alejandro_2027`
  - Showroom `/experiencias`: `http://localhost:5173/experiencias`
