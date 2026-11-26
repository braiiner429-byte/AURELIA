# AUREVIA — Mapa Real de Almacenamiento (Supabase Storage)

## 1. Buckets Existentes en Supabase (`xaqlpbtobdnqpooostfd`)

| Bucket | Acceso | Qué almacena | Límite por archivo | Tipos permitidos |
| :--- | :--- | :--- | :--- | :--- |
| **`aurevia-private`** | **Privado** (`public = false`) | Portadas, logotipos y galería del editor (`event_assets`) | 10 MB | `image/jpeg`, `image/png`, `image/webp` |
| **`aurevia-memories`** | **Privado** (`public = false`) | Fotografías colaborativas de invitados y miniaturas (`media`, `media_variants`) | 10 MB (`10485760` bytes) | `image/jpeg`, `image/png`, `image/webp` |

> **Nota importante:** Las firmas manuscritas del libro de dedicatorias se guardan comprimidas como `data:image/png;base64,...` dentro de la columna `signature_data_url` (máx. 256 KB) de la tabla `messages`, no como archivos en Storage.

---

## 2. Estructura de Carpetas y Versiones Conservadas
- **En `aurevia-memories`:** Por cada foto que sube un invitado se conservan **dos versiones** procesadas en el navegador antes de subir (para ahorrar espacio y corregir orientación/HEIC):
  1. Versión optimizada principal (máx. 1920 px): `<event_id>/<media_id>/original.<ext>`
  2. Miniatura rápida WebP: `<event_id>/<media_id>/thumb.webp`
- **En `aurevia-private`:** `<event_id>/<asset_kind>/<uuid>-<nombre>`

---

## 3. Trazabilidad Real Verificada de una Fotografía (Prueba Ejecutada el 26/11/2026)
Prueba ejecutada mediante `phase75_photo_trace.mjs` contra Supabase real:
1. **Selección y procesamiento:** Imagen PNG (`87 bytes`, SHA-256 `60adf226...`).
2. **Inicio transaccional (`initiate_media_upload`):** Creó `upload_id = 18b271d2-cf96-4d10-bc41-e83e2c6c4d32` en `media_uploads` y asignó `media_id = 93d403d5-a881-471c-970a-9d0363a1091d`.
3. **Subida a Storage:** Subida al bucket privado `aurevia-memories` en:
   - Original: `fffc51b1-2010-47e4-afe5-0ea4de519532/93d403d5-a881-471c-970a-9d0363a1091d/original.png`
   - Miniatura: `fffc51b1-2010-47e4-afe5-0ea4de519532/93d403d5-a881-471c-970a-9d0363a1091d/thumb.webp`
4. **Confirmación en BD (`complete_media_upload`):** Insertó en `media` con `moderation_status = 'pending'` y sumó `87 bytes` a `event_storage_usage`.
5. **Visualización y Descarga:** `createSignedUrl(..., 120)` generó una URL firmada temporal que devolvió **HTTP 200** con exactamente `87 bytes`.
6. **Si falla la conexión durante la subida:** El registro en `media_uploads` queda en estado `initiated` y expira a los 30 minutos sin contaminar la galería pública (`media`). Puede auditarse en **Storage Manager** (`/admin/storage`).

---

## 4. Datos Temporales de Demostración (NO son almacenamiento permanente)
- En el Showroom (`/demo/:demoSlug`), las fotografías de prueba que suba un visitante se guardan **únicamente en `localStorage` del navegador** (máximo 5 fotos, expiración de 4 horas) y nunca ocupan espacio en `aurevia-memories` ni afectan eventos reales.
