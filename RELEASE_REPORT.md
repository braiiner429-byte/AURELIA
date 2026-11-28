# RELEASE REPORT — AUREVIA (PRE-PRODUCCIÓN)

## Estado Actual
- **Base de datos Supabase (`aurevia-platform`)**: Migraciones `001` a `018` aplicadas y verificadas.
- **Compilación de producción**: `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Respaldo Git**: Tag `v2.1-pre-release-backup` creado sobre `feat/aurevia-photo-live`.
- **Producción actual (`https://aurevia-signature-preview.netlify.app/`)**: Conservada intacta en el deploy estable `6b0a0176199fe5c25e5c2455` hasta completar el Deploy Preview HTTPS y las pruebas físicas en celular + iPad.

## Procedimiento de Recuperación (Rollback)
1. Código: `git checkout v2.1-pre-release-backup` (o restaurar deploy `6b0a0176199fe5c25e5c2455` desde Netlify Dashboard).
2. Base de datos: las migraciones `016`, `017` y `018` son aditivas y no destructivas; restaurar un deploy de Netlify no revierte migraciones SQL.
