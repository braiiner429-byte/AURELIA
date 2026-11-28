# PHOTO LIVE — INTEGRATION REPORT

## Alcance Implementado
1. **Portada (`EventCover.tsx`)**: Bloque `CAPTURA EL MOMENTO` con `Tomar una foto` y `Ver recuerdos en vivo`, respetando permisos del paquete y configuración del evento.
2. **Cámara (`CameraCapture.tsx` + `PhotoBoothExperience.tsx`)**: Modal adaptable con cambio frontal/trasera, temporizador (`Off/3s/5s/10s`), selector visual de marcos, subida de foto existente, liberación de `MediaStream` al cerrar y barra de progreso real.
3. **Marcos (`defaultFrames.ts` + `PhotoFrameEditor.tsx` + `photoFramesApi.ts`)**: 4 familias adaptables (`Signature`, `Botanical`, `Editorial`, `Golden Night`), PNG transparente (Canva), persistencia en `public.photo_frames` (exclusivos y reutilizables) y vista previa en `/demo/marcos-studio`.
4. **Galería y Realtime (`EventGallery.tsx` + `PublicEventGatePage.tsx`)**: Mosaico `NUESTRA NOCHE, TUS RECUERDOS.`, estado vacío elegante, visor lateral, descarga autorizada y canal Realtime por evento sobre `public.media`.
5. **Moderación y Aurevia Live (`AdminMediaModerationPage.tsx` + `20261127000018`)**: Aprobar, rechazar, ocultar (`hidden`), destacar, descargar y autorizar para pantalla gigante (`allow_big_screen`).

## Estado de Pruebas
- **Automatizadas / Compilación**: `tsc --noEmit && vite build` OK; verificación visual en navegador local (`http://localhost:5173/xv` y `http://localhost:5173/demo/marcos-studio`) sin errores de consola JS.
- **Pruebas físicas pendientes (celular + iPad en HTTPS)**: Cámara trasera/frontal física, subida real entre dos dispositivos y aparición en vivo vía Realtime.
