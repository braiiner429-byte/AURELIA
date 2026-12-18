-- ==============================================================================
-- AUREVIA — Permitir música ambiental autorizada (MP3, OGG, WAV) en 'aurevia-private'
-- ==============================================================================
-- Causa raíz corregida:
--   El bucket privado 'aurevia-private' fue creado en Fase 1 únicamente con
--   ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], por lo que
--   Supabase Storage rechazaba pistas de audio con:
--   "mime type audio/mpeg is not supported".
--
-- Seguridad preservada:
--   - Bucket se mantiene privado (public = FALSE).
--   - Límite de bucket intacto en 10 MB (límite de 8 MB validado en frontend para audio).
--   - Políticas RLS por <event_id>/... en storage.objects permanecen intactas.
-- ==============================================================================

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave'
]::text[]
WHERE id = 'aurevia-private';
