# AUREVIA PHOTO LIVE — Arquitectura del Sistema

## 1. Visión General
**Aurevia Photo Live** se implementa como una extensión modular de **Aurevia Memories**, reutilizando la misma base de datos (`media`, `media_uploads`, `event_media_settings`, `event_storage_usage`), el mismo flujo seguro de subida en 9 pasos (`initiate_media_upload` → Storage → `complete_media_upload`), el mismo sistema de moderación (`AdminMediaModerationPage.tsx`), la misma galería colaborativa con Supabase Realtime (`CollaborativeGallerySection.tsx`) y la proyección en **Aurevia Live** (`SceneRenderer.tsx`).

## 2. Componentes Creados (`src/features/photo-live/`)
| Archivo | Responsabilidad |
| :--- | :--- |
| `types.ts` | Definición de 5 formatos (`9:16`, `3:4`, `1:1`, `4:3`, `16:9`), marcos y configuración por evento |
| `defaultFrames.ts` | Marcos editoriales de referencia para Boda, XV Años y Cumpleaños sin dependencias CORS |
| `photoComposer.ts` | Composición Canvas API en dispositivo (foto + marco PNG + texto), eliminación EXIF/GPS, exportación JPEG + miniatura WebP + SHA-256 |
| `offlinePhotoQueue.ts` | Cola temporal en IndexedDB para reintentar subidas cuando falla internet y limpiar tras confirmar |
| `components/FrameOverlay.tsx` | `FrameOverlay` (capa sobre cámara) y `FrameSelector` |
| `components/CameraCapture.tsx` | Captura `getUserMedia` (`playsInline`, sin micrófono, frontal/trasera, temporizador 3/5/10s, aviso WhatsApp, fallback `<input type="file">`) |
| `components/PhotoPreview.tsx` | Vista previa final con marco, ajuste de escala/posición, descarga, Web Share API y confirmación explícita |
| `components/PhotoBoothExperience.tsx` | Orquestador completo reutilizable en eventos reales (`MemoriesPortalPage`) y demos aisladas (`DemoEventPortalPage`) |
| `components/PhotoFrameEditor.tsx` | Editor administrativo integrado en Creative Studio (`EventVisualEditor.tsx`) |

## 3. Rutas Integradas
- Invitados reales: `/{slug}/camara`, `/{slug}/cabina`, `/e/{slug}/camara`
- Demostraciones: `/boda`, `/xv`, `/cumpleanos` (dentro de la pestaña **Fotografías**)
