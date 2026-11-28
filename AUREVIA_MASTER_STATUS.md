# AUREVIA — MASTER STATUS

**Fecha:** 2026-11-27  
**Rama activa:** `feat/aurevia-photo-live`  
**Último commit local:** `863c820` (`Corregir funcion RLS is_event_owner en migracion 018`)  
**Tag de respaldo:** `v2.1-pre-release-backup`  
**Proyecto Supabase:** `aurevia-platform` (`xaqlpbtobdnqpooostfd`) — Migraciones `001`–`018` aplicadas y verificadas.  
**Proyecto Netlify Producción:** `aurevia-signature-preview` (`https://aurevia-signature-preview.netlify.app/`, deploy estable actual `6b0a0176199fe5c25e5c2455`).

## Estado de Módulos
- **Página comercial (`HomePage.tsx`)**: Simplificada (sin sección repetitiva, sin asesor interactivo, sin tabla comparativa extensa y sin `#cotizador`). Los 4 planes (`Invita $49.900`, `Recuerda $119.900`, `Celebra $199.900`, `Impresiona $349.900`) y `Servicios a Medida` están operativos.
- **Plantilla XV Glam + Demos por plan**: `/demo/invita`, `/demo/recuerda`, `/demo/celebra`, `/demo/impresiona`, `/xv`, `/boda`, `/cumpleanos`.
- **Aurevia Photo Live (Fase 1 + Fase 2)**:
  - Acceso en portada (`CAPTURA EL MOMENTO`), cámara minimalista, 4 familias de marcos (`Signature`, `Botanical`, `Editorial`, `Golden Night`), composición real en Canvas, vista previa limpia, galería editorial (`NUESTRA NOCHE, TUS RECUERDOS.`) con estado vacío, subida segura a `aurevia-memories`, persistencia PostgreSQL en `public.photo_frames`, moderación (`approve`, `reject`, `hide`, `feature`, `allow_screen`) y sincronización vía Supabase Realtime.
- **Compilación**: `npm run build` (`tsc --noEmit && vite build`) exitoso (`0` errores).

## Pendientes para Producción
1. Subir rama `feat/aurevia-photo-live` a GitHub (`git push -u origin feat/aurevia-photo-live`) desde terminal con sesión autenticada.
2. Publicar Deploy Preview HTTPS y completar pruebas físicas simultáneas en celular + iPad.
3. Publicación consolidada final en `https://aurevia-signature-preview.netlify.app/`.
