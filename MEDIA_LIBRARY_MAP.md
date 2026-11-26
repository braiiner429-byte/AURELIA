# AUREVIA — Mapa de Media Library y Almacenamiento Real

## 1. Ubicación Exacta en Supabase Storage
- **Bucket privado principal:** `aurevia-private` (`PRIVATE_STORAGE_BUCKET` en `src/lib/supabase.ts`).
- **Políticas:** Acceso privado por propietario del evento (`is_event_owner(event_id)`) y URLs firmadas temporales (`createSignedUrl`) para invitados autorizados.

| Tipo de recurso | Ruta en `aurevia-private` | Tabla / Referencia en DB | Formatos / Límite |
| :--- | :--- | :--- | :--- |
| **Portada (`hero_cover`)** | `{event_id}/hero_cover/{uuid}.{ext}` | `event_assets` + `draft_config.heroPhotoPath` | JPEG, PNG, WebP (máx. 10 MB, optimizado a 1280px) |
| **Logotipo (`brand_logo`)** | `{event_id}/brand_logo/{uuid}.{ext}` | `event_assets` + `draft_config.logoPath` | JPEG, PNG, WebP (máx. 10 MB, optimizado a 600px) |
| **Galería (`gallery_image`)** | `{event_id}/gallery_image/{uuid}.{ext}` | `event_assets` + `draft_config.galleryPhotos[]` | JPEG, PNG, WebP (máx. 10 MB, optimizado a 960px) |
| **Música propia** | `{event_id}/audio/{uuid}.{ext}` | `draft_config.audio.customTrackPath` | MP3, OGG, WAV (máx. 8 MB) |
| **Fotos colaborativas (Memories)** | `{event_id}/memories/...` | `media_items` (original + miniatura) | Gestionado por `AdminStorageManagerPage.tsx` |

## 2. Recursos Editoriales Compartidos (`public/images/`)
- `public/images/editorial/`: Portadas editoriales de alta calidad reutilizadas en el sitio comercial, showroom y catálogo de Media Library.
- `public/images/steps/`: Fotografías del flujo de 5 pasos en la página comercial.

## 3. Respaldo y Limpieza
- Desde **Storage Manager** (`/admin/storage`) el administrador puede consultar el consumo en MB/GB por evento, limpiar archivos huérfanos y descargar paquetes ZIP de fotografías antes del vencimiento del plan.
- Ninguna fotografía ni pista de audio se almacena como binario dentro de PostgreSQL.
