# AUREVIA PHOTO LIVE — Mapa de Almacenamiento Real

| Recurso | Bucket Supabase | Ruta exacta | Tabla / Referencia DB | Retención y Respaldo |
| :--- | :--- | :--- | :--- | :--- |
| **Marco PNG transparente** | `aurevia-private` | `{event_id}/photo_frames/{uuid}.png` | `draft_config.photoLive.frames[]` | Privado por evento |
| **Fotografía final con marco** | `aurevia-memories` | `{event_id}/originals/{media_id}.jpg` | `public.media` + `media_variants` | Según vigencia del plan (30/60/90 días) |
| **Miniatura optimizada WebP** | `aurevia-memories` | `{event_id}/thumbs/{media_id}.webp` | `public.media` + `media_variants` | Eliminada junto con `media` al expirar/borrar |
| **Cola temporal sin internet** | Navegador (IndexedDB) | `aurevia_photo_live_queue_db` | Temporal local hasta confirmar subida | Se borra automáticamente al completar subida |

> **Nota de seguridad:** No se guardan imágenes en Base64 en PostgreSQL ni en `localStorage`, ni se expone `service_role` en el cliente. Los enlaces firmados (`createSignedUrl`) tienen duración limitada (1800–3600 s); una vez descargado un archivo por un usuario autorizado o mientras un enlace firmado siga dentro de su ventana temporal, la revocación aplica a futuras solicitudes de URL.
