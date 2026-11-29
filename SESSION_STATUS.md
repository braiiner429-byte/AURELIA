# SESSION STATUS — 2026-11-28

- **Rama activa:** `feat/aurevia-play-v2` (desarrollo exclusivamente local — **NO** publicado en Netlify, **NO** fusionado a `master`).
- **Puntos de recuperación locales:**
  - `backup-play-v2-pre-signature`
  - `backup-experiencias-pre-redesign`
  - `backup-play-v2-pre-studio-client`
- **Producción actual (intacta):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto en migraciones `001`–`018`; sin modificaciones en producción.
- **Avances locales completados hoy:**
  1. **Reparación de Accesos, Sincronización LAN y Laboratorio Aurevia Play (`/demo/play/lab`):**
     - **Diagnóstico resuelto de `Celebración no encontrada`:** se añadió `eventResolver.ts` (`useResolvedPlayEvent`) que resuelve tanto eventos locales aislados (`localEventStore.ts`) como eventos publicados de Supabase (`validateGuestEventAccess`), diferenciando explícitamente entre *Evento inexistente*, *Evento en borrador (no publicado)*, *Aurevia Play deshabilitado*, *Falta de autorización*, *Error de conexión* y *Ruta incorrecta*.
     - **Puente LAN local exclusivo de desarrollo (`vite.config.ts` + `lanSyncClient.ts`):** sincroniza configuraciones editadas en Studio y sesiones activas entre PC, iPad y celular en la red local (`http://192.168.80.28:5173`), y genera códigos QR apuntando a la IP LAN real (nunca `localhost`).
     - **Laboratorio Aurevia Play (`/demo/play/lab`, `PlayV2LabPage.tsx`):** pruebas individuales de los 4 juegos, Hora Loca y Gran Final sobre `Valeria & Alejandro` (`Romantic Ivory`), modo acelerado (`10s`, `30s`, `manual` y `45m`), simulación de 5 / 10 / 20 participantes `[SIM]` con triple empate en 1° puesto (y empates en 2° y 3°), sorteo criptográfico único persistido tras recarga y verificación en vivo de preguntas editadas desde Studio.
  2. **Aurevia Play V2 — Studio, Game Editor & Client Experience (`AUREVIA_PLAY_STUDIO_CLIENT_REPORT.md`):**
     - Las 5 interfaces conectadas (Studio, *Mi celebración*, Aurevia Play, Play Control y Play TV 16:9), banco determinístico para 6 celebraciones, importación CSV/XLSX, validación automática y centro de entrega QR.
  3. **Rediseño Estratégico del Showroom `/experiencias` (`EXPERIENCIAS_SHOWROOM_COMPARISON.md`).**
- **Build y Typecheck:** `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Servidor local LAN activo (`0.0.0.0:5173`, IP real `192.168.80.28`):**
  - Laboratorio Aurevia Play: `http://localhost:5173/demo/play/lab` · LAN: `http://192.168.80.28:5173/demo/play/lab`
  - Editor de preguntas (Studio): `http://localhost:5173/local/studio/local-valeria-alejandro` · LAN: `http://192.168.80.28:5173/local/studio/local-valeria-alejandro`
  - Invitado Aurevia Play: `http://localhost:5173/play/valeria-alejandro` · LAN: `http://192.168.80.28:5173/play/valeria-alejandro`
  - Play Control (iPad/PC): `http://localhost:5173/play/valeria-alejandro/control?dj=dj_valeria_alejandro_2027` · LAN: `http://192.168.80.28:5173/play/valeria-alejandro/control?dj=dj_valeria_alejandro_2027`
  - Play TV (16:9): `http://localhost:5173/play/valeria-alejandro/tv?tv=tv_valeria_alejandro_2027` · LAN: `http://192.168.80.28:5173/play/valeria-alejandro/tv?tv=tv_valeria_alejandro_2027`
  - Portal Cliente («Mi celebración»): `http://localhost:5173/mi-celebracion/valeria-alejandro?k=cl_valeria_alejandro_2027` · LAN: `http://192.168.80.28:5173/mi-celebracion/valeria-alejandro?k=cl_valeria_alejandro_2027`
