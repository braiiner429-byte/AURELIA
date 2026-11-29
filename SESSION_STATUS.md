# SESSION STATUS — 2026-11-28

- **Rama activa:** `feat/aurevia-play-v2` (desarrollo exclusivamente local — **NO** publicado en Netlify, **NO** fusionado a `master`).
- **Puntos de recuperación locales:**
  - `backup-play-v2-pre-signature`
  - `backup-experiencias-pre-redesign`
  - `backup-play-v2-pre-studio-client`
  - `backup-pre-play-v2-unification`
- **Producción actual (intacta):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto en migraciones `001`–`018`; sin modificaciones en producción ni en el evento publicado de referencia `ANDRES PEREZ` (`71c18615-d819-431d-a50f-bc2009bdf3ad`).
- **Avances locales completados hoy:**
  1. **Unificación Definitiva de Aurevia Play V2 e Integración Comercial (`AUREVIA_UNIFICATION_REPORT.md`):**
     - **Aurevia Play V2 como versión oficial única y módulo opcional:** desactivado por defecto (`enabled: false`) en toda nueva invitación, controlado exclusivamente por el administrador autorizado de Aurevia, conservando borradores al desactivar antes de iniciar y exigiendo cierre seguro si hay sesión en vivo activa.
     - **Retiro comercial de Play V1:** eliminadas pantallas y enlaces duplicados de Bingo/Ruleta/Cabina DJ antigua del flujo comercial, con redirecciones compatibles hacia Aurevia Play V2 y servicio centralizado `buildEventPlayAccessLinks` en `src/lib/publicLinks.ts`.
     - **Reorganización de Studio en 7 subsecciones:** `1. Configuración general`, `2. Editor de preguntas y juegos`, `3. Banco de preguntas`, `4. Horarios y desbloqueos`, `5. Premios y podio`, `6. Vista previa` y `7. Accesos del evento`.
     - **Prueba A (sin Play) y Prueba B (con Play) verificadas de extremo a extremo:** herencia visual real (`Golden Night`, `Royal Sapphire`), acreditación continua desde RSVP, bloqueo de acceso público cuando Play está deshabilitado, aislamiento entre eventos y sincronización móvil/iPad/TV 1920×1080/LAN.
  2. **Reparación de Accesos, Sincronización LAN y Laboratorio Aurevia Play (`/demo/play/lab`):**
     - `eventResolver.ts` (`useResolvedPlayEvent`) con soporte por `slug` y `UUID`, puente LAN de desarrollo (`vite.config.ts` + `lanSyncClient.ts`) y Laboratorio interactivo en `/demo/play/lab`.
  3. **Aurevia Play V2 — Studio, Game Editor & Client Experience (`AUREVIA_PLAY_STUDIO_CLIENT_REPORT.md`).**
  4. **Rediseño Estratégico del Showroom `/experiencias` (`EXPERIENCIAS_SHOWROOM_COMPARISON.md`).**
- **Build y Typecheck:** `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Servidor local LAN activo (`0.0.0.0:5173`, IP real `192.168.80.28`):**
  - Aurevia Studio Local: `http://localhost:5173/local/studio` · LAN: `http://192.168.80.28:5173/local/studio`
  - Laboratorio Aurevia Play: `http://localhost:5173/demo/play/lab` · LAN: `http://192.168.80.28:5173/demo/play/lab`
  - Evento Demo Aislado (`Valeria & Alejandro`): `http://localhost:5173/play/valeria-alejandro` · LAN: `http://192.168.80.28:5173/play/valeria-alejandro`
  - Play Control (`Valeria & Alejandro`): `http://localhost:5173/play/valeria-alejandro/control?dj=dj_valeria_alejandro_2027`
  - Play TV 16:9 (`Valeria & Alejandro`): `http://localhost:5173/play/valeria-alejandro/tv?tv=tv_valeria_alejandro_2027`
  - Portal Cliente («Mi celebración»): `http://localhost:5173/mi-celebracion/valeria-alejandro?k=cl_valeria_alejandro_2027`
