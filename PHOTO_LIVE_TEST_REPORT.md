# AUREVIA PHOTO LIVE — Informe de Pruebas y Limitaciones

## 1. Verificación Ejecutada
- **Compilación TypeScript y Vite (`npm run build`):** Ejecutada después de todas las integraciones de Photo Live.
- **Reutilización verificada en código:**
  - Subida transaccional con cuota y deduplicación SHA-256 vía `uploadProcessedMemoryPhoto` (`memoriesApi.ts`).
  - Limpieza automática de `MediaStream` tracks al desmontar `CameraCapture.tsx`.
  - Validación de transparencia real en marcos PNG (`validateTransparentPngFrame`).
  - Eliminación de metadatos EXIF/GPS al componer en Canvas API (`photoComposer.ts`).

## 2. Limitaciones y Pruebas Pendientes en Dispositivos Físicos
1. **Pruebas físicas de hardware:** Las pruebas reales de cámara frontal/trasera en Safari (iPhone/iPad), Chrome (Android) y navegador integrado de WhatsApp deben validarse físicamente sobre la URL HTTPS desplegada (`https://aurevia-signature-preview.netlify.app/boda`, `/xv`, `/cumpleanos`).
2. **Pruebas de carga simultánea (10, 25 y 50 participantes):** No se ejecutaron pruebas de estrés simultáneo contra Supabase Storage en esta sesión; el flujo transaccional de cuotas (`initiate_media_upload` / `complete_media_upload`) y la cola concurrente (`MAX_CONCURRENT_UPLOADS = 2`) están implementados en el código.
3. **Demos aisladas:** Las fotos capturadas en `/boda`, `/xv` y `/cumpleanos` se guardan exclusivamente en la sesión local del visitante (`demoSessionStore`), evitando mezclar fotos con desconocidos o consumir almacenamiento de clientes reales.
