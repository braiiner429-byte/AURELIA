# PHOTO LIVE — STORAGE MAP

## Buckets Privados (Supabase Storage)
1. **`aurevia-memories`** (fotografías de invitados):
   - Fotografía con marco: `{event_id}/{media_id}/original.jpg`
   - Miniatura WebP (600 px): `{event_id}/{media_id}/thumb.webp`
   - Copia sin marco (opcional): `{event_id}/{media_id}/unframed.jpg`
2. **`aurevia-private`** (recursos del organizador):
   - Marcos PNG transparentes: `{event_id}/photo_frames/{uuid}.png`

## Tablas PostgreSQL Relacionadas
- `public.photo_frames`: configuraciones de marcos (exclusivos de evento y reutilizables), con RLS `public.is_event_owner(event_id)` y lectura pública solo para marcos activos de eventos publicados.
- `public.media`: registro de cada foto (`id`, `event_id`, `frame_id`, `frame_version`, `unframed_path`, `allow_big_screen`, `moderation_status`, `file_size_bytes`, `file_sha256`).
- `public.media_uploads` y `public.event_storage_usage`: control transaccional de cuotas, deduplicación y limpieza de huérfanos.

> No se almacena Base64 en PostgreSQL ni se utiliza `localStorage` como almacenamiento definitivo. Las descargas utilizan URLs firmadas temporales.
