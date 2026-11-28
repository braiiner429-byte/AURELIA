# AUREVIA PHOTO LIVE — Arquitectura de Almacenamiento, Marcos y Tiempo Real

## 1. Buckets Privados y Rutas Reales en Supabase Storage

- **Bucket de fotografías de invitados (`aurevia-memories`)**:
  - Fotografía final con marco (JPEG optimizado hasta 1920px o 2560px, sin metadatos EXIF/GPS):
    `{event_id}/{media_id}/original.jpg`
  - Miniatura editorial para galería (WebP 600px):
    `{event_id}/{media_id}/thumb.webp`
  - Versión sin marco (opcional cuando está autorizada y existe cuota disponible):
    `{event_id}/{media_id}/unframed.jpg`
- **Bucket de recursos privados del evento (`aurevia-private`)**:
  - Marcos PNG transparentes (Canva / Photoshop):
    `{event_id}/photo_frames/{uuid}.png`

> Todas las rutas se entregan exclusivamente mediante URLs firmadas temporales (`createSignedUrl` / `createSignedUrls`) aisladas por evento. No se almacena Base64 en PostgreSQL ni se utiliza `localStorage` como almacenamiento definitivo.

## 2. Tablas y Metadatos en PostgreSQL

- **`public.photo_frames`**:
  - Separa marcos exclusivos del evento (`event_id`, `is_reusable = false`) de marcos reutilizables del organizador (`event_id = null`, `is_reusable = true`, `owner_user_id`).
  - Guarda familia (`signature`, `botanical`, `editorial`, `golden_night`), formato, dimensiones, ruta PNG transparente, texto editable, fecha/subtítulo, monograma, colores, posición, área segura, orden, estado activo, marco predeterminado y `version`.
- **`public.media`**:
  - Registra `id`, `event_id`, `upload_id`, `uploader_user_id`, `invitation_group_id`, `table_id`, `participant_name`, `moderation_status` (`pending` | `approved` | `hidden` | `rejected`), `is_featured`, `allow_big_screen`, `frame_id`, `frame_version`, `unframed_path`, `original_path`, `thumb_path`, dimensiones, tamaño en bytes y `file_sha256` (deduplicación idempotente).
  - Editar o actualizar un marco nunca modifica fotografías capturadas previamente (`frame_id` y `frame_version` quedan inmutables en `public.media`, y el marco ya está compuesto en `original.jpg`).

## 3. Flujo de Subida Seguro y Cola Temporal

1. Confirmación explícita del invitado en `PhotoPreview`.
2. Validación de sesión anónima/invitado, permisos del evento, cuota y frecuencia en `initiate_media_upload`.
3. Composición local en Canvas API (`composeFramedPhoto`) + cálculo de SHA-256.
4. Subida directa a `aurevia-memories` (`original` y `thumb`) con barra de progreso.
5. Verificación y registro transaccional en `complete_media_upload` + `record_media_frame_metadata` (con `abort_media_upload` en caso de fallo).
6. Si falla la red, la cola temporal en IndexedDB (`offlinePhotoQueue.ts`) permite reintentar sin duplicar registros.

## 4. Sincronización en Tiempo Real

- La invitación (`/e/:slug` en `PublicEventGatePage.tsx`) y la galería colaborativa (`CollaborativeGallerySection.tsx`) se suscriben a `postgres_changes` sobre `public.media` filtrado por `event_id=eq.{event_id}`.
- Solo se transmiten eventos de cambio de estado; al aprobar o destacar una fotografía, React Query invalida y actualiza el mosaico y el contador sin recargar la página, sin reiniciar la música y sin mover el scroll.
