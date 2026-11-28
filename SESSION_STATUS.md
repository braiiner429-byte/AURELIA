# SESSION STATUS — 2026-11-27

- **Rama activa:** `feat/aurevia-photo-live` (commit `863c820`).
- **Migraciones aplicadas hoy en remoto (`xaqlpbtobdnqpooostfd`):**
  - `20261127000016_commercial_restructure_seed.sql`
  - `20261127000017_phase8_voice_memories_rsvp_assistant.sql`
  - `20261127000018_phase9_photo_live_frames_and_media.sql` (corregida con `public.is_event_owner`).
- **Build local:** `tsc --noEmit && vite build` aprobado (código `0`, `10.27s`).
- **Bloqueos externos detectados:**
  - `git push` en shell desatendida espera autenticación interactiva de GitHub (`credential.helper = manager`).
  - `netlify` CLI local no tiene sesión iniciada (`Not logged in`), y el conector MCP `netlify_netlify` solo expone `deploy-site` directo a producción (sin flag de Deploy Preview / borrador).
- **Servidor local LAN activo:** `http://localhost:5173/` y `http://192.168.80.28:5173/`.
