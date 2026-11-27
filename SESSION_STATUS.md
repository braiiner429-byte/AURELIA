# AUREVIA — Estado de Sesión (Actualizado 27/11/2026)

- **Rama activa:** `feat/aurevia-photo-live` (`09f7859`, tag `v2.0-estable`)
- **Último deploy en Netlify:** `6b09c2d4c6b8a6bad8957dc0` (commit `b53392a`) en `https://aurevia-signature-preview.netlify.app/`
- **Build local:** `npm run typecheck` y `npm run build` pasando con código `0`.
- **Pendientes inmediatos (P0):**
  1. Push a GitHub (`git push -u origin feat/aurevia-photo-live && git push origin v2.0-estable --force`).
  2. Aplicar migraciones `016` y `017` en Supabase remoto (`npx supabase db push`).
  3. Publicar Deploy Preview autorizado en Netlify Personal para desplegar `ff20bfc`–`09f7859`.
- **Detalle completo:** Ver [AUREVIA_MASTER_STATUS.md](./AUREVIA_MASTER_STATUS.md) y [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md).
