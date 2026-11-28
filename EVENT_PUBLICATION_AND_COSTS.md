# AUREVIA — Auditoría de Publicación de Eventos y Consumo de Créditos

**Fecha:** 2026-11-27  
**Proyecto auditado:** `https://aurevia-signature-preview.netlify.app/` (Netlify site `dbf7c024-7382-4ca1-aa6b-980fa61200ff`)  
**Base de datos y almacenamiento:** Supabase `aurevia-platform` (`xaqlpbtobdnqpooostfd`)

---

## Conclusión Ejecutiva

**Sí puedes crear, publicar y editar 100, 500 o más invitaciones desde Aurevia Studio sin realizar despliegues en Netlify y sin consumir créditos de build.**

Publicar o editar un evento **solo escribe en PostgreSQL (Supabase)**. La aplicación en Netlify es una SPA (Single Page Application) con rutas dinámicas (`/e/:slug`) que consulta en tiempo real la configuración publicada y descarga las fotos/audios directamente desde Supabase Storage mediante URLs firmadas.

---

## 1. ¿Qué sucede cuando presionas «Publicar Invitación»?

### Recorrido técnico completo
1. **En Aurevia Studio (`EventDirectorPage.tsx`)**: al guardar borrador, `saveEventDraft()` ejecuta la función SQL `public.save_event_draft`, guardando el diseño en `public.events.draft_config` y registrando una versión en `public.event_config_versions`.
2. **Al presionar «Publicar Invitación» (`eventsApi.ts` → `publishEvent`)**: se ejecuta la función SQL `public.publish_event(p_event_id)` en Supabase (`20261126000006_phase2_templates_and_versioning.sql`).
3. **Efecto en base de datos**:
   - Copia `draft_config` hacia `published_config` en `public.events`.
   - Incrementa `published_version` y actualiza `published_at = NOW()`.
   - Cambia `status` a `'published'` (o mantiene `'live'`).
   - Inserta una instantánea histórica en `public.event_config_versions` (`action = 'publish'`).
4. **Enlace público dinámico**: se genera automáticamente con la ruta dinámica `/e/:slug` (y enlaces personalizados `/e/:slug?t=<token>`) definida en `src/app/router.tsx`.
5. **Cuando el invitado abre el enlace**: `PublicEventGatePage.tsx` llama a `validate_and_grant_guest_access(slug, pin)` en Supabase, recibe `published_config` y firma las URLs temporales directamente contra Supabase Storage.

### Respuestas clave
- **¿Genera un nuevo despliegue de Netlify?** **No.** No existe ningún webhook ni llamada de build hacia Netlify.
- **¿Editar una invitación publicada requiere desplegar de nuevo?** **No.** Solo requiere guardar borrador y presionar **Publicar Cambios** en Aurevia Studio.
- **¿Puedo crear 100 eventos sin 100 despliegues?** **Sí.** Todos los eventos comparten el mismo despliegue estático de Netlify.

---

## 2. Mapa Exacto de Almacenamiento (Supabase)

| Recurso | Tabla PostgreSQL | Bucket Supabase Storage | Ruta de almacenamiento |
| :--- | :--- | :--- | :--- |
| **Fotografía de portada / logo / recursos** | `public.event_assets`, `public.events` (`published_config`) | `aurevia-private` | `{eventId}/{kind}/{uuid}.{ext}` (ej. `hero_cover`, `brand_logo`) |
| **Fotografías de invitados (con marco)** | `public.media`, `public.media_uploads`, `public.media_variants` | `aurevia-memories` | `{eventId}/{mediaId}/original.jpg` |
| **Miniaturas de galería** | `public.media`, `public.media_variants` | `aurevia-memories` | `{eventId}/{mediaId}/thumb.webp` |
| **Copia sin marco (opcional)** | `public.media` (`unframed_path`) | `aurevia-memories` | `{eventId}/{mediaId}/unframed.jpg` |
| **Música personalizada del evento** | `public.events` (`published_config.audio`) | `aurevia-private` | `{eventId}/audio/{uuid}.{ext}` |
| **Audios / Mensajes de voz (Voice Memories)** | `public.voice_messages`, `public.event_media_settings` | `aurevia-private` | `events/{eventId}/voice/guests/{messageId}.{ext}` y `events/{eventId}/voice/welcome/host-welcome-{ts}.{ext}` |
| **Marcos personalizados (PNG Canva)** | `public.photo_frames` | `aurevia-private` | `{eventId}/photo_frames/{uuid}.png` |
| **Configuración de invitaciones y versiones** | `public.events`, `public.event_config_versions` | — (JSONB en PostgreSQL) | — |
| **Invitados, grupos y tokens** | `public.invitation_groups`, `public.guests`, `public.invitation_tokens` | — | — |
| **Confirmaciones (RSVP) y mesas/check-in** | `public.rsvp_responses`, `public.event_tables`, `public.table_assignments`, `public.check_ins` | — | — |
| **Juegos, votaciones DJ y resultados** | `public.activities`, `public.activity_questions`, `public.activity_options`, `public.activity_responses`, `public.game_teams`, `public.score_transactions`, `public.photo_challenges`, `public.challenge_submissions`, `public.raffle_prizes`, `public.raffle_results`, `public.song_requests`, `public.song_votes`, `public.buzzer_entries`, `public.qr_stations`, `public.qr_station_claims` | — | — |

---

## 3. Consumo de Netlify vs. Supabase

### ¿Por dónde pasan las fotos y archivos?
- **Todas las fotografías de invitados, portadas, marcos y audios privados se descargan directamente desde Supabase Storage** (`https://xaqlpbtobdnqpooostfd.supabase.co/storage/v1/object/sign/...`), **sin pasar por Netlify**.
- **Qué consume transferencia de Netlify:** únicamente el cascarón estático de la aplicación (HTML, CSS, JS de Vite, fuentes/imágenes estáticas en `/public/images` y pistas base en `/public/audio`).
- **Qué consume transferencia de Supabase:** las consultas REST/RPC (`validate_and_grant_guest_access`, `list_approved_gallery_media`, RSVP) y las descargas de imágenes/audios desde `aurevia-private` y `aurevia-memories`.

### Función de servidor (Edge Function)
- **Única función desplegada:** `netlify/edge-functions/og-meta.ts` (mapeada a `/*`).
- **Comportamiento (`og-meta.ts` línea 108):** verifica el `User-Agent`. Para **invitados reales** (Chrome, Safari, iPhone, Android) ejecuta inmediatamente `return context.next()` sin consultar Supabase; únicamente consulta metadatos OG cuando detecta bots de vista previa (WhatsApp, Facebook, Telegram, etc.).

### Tamaño medido de carga inicial (compilación `dist/` actual, gzip)
- `index.html`: **0.96 kB**
- `index-*.css`: **13.92 kB**
- `index-*.js` (núcleo React/Router/Supabase): **166.51 kB**
- `PublicEventGatePage-*.js`: **2.96 kB**
- `UniversalInvitationRenderer-*.js`: **17.76 kB**
- **Total cascarón inicial desde Netlify (primera visita sin caché):** **~202 kB (~0.20 MB)**. En visitas posteriores del mismo invitado, los `.js` y `.css` quedan en caché del navegador.

### Consumo aproximado de ancho de banda en Netlify por evento
*(Calculado sobre primera visita de cada invitado ~0.20 MB + posibles activos estáticos/audio base ~0.3–1.0 MB si aplica):*
- **100 invitados:** ~20 MB (solo cascarón) hasta ~120 MB (si todos cargan audio/activos estáticos).
- **200 invitados:** ~40 MB hasta ~240 MB.
- **300 invitados:** ~60 MB hasta ~360 MB.
- **Créditos de build de Netlify por crear/publicar estos eventos:** **0 créditos.**

---

## 4. Prueba Real Verificada en Producción

Se ejecutó una prueba de punta a punta en `https://aurevia-signature-preview.netlify.app/admin` con un evento ficticio marcado como `is_test_data = true`:

1. **Creación y publicación (v1):**
   - **UUID:** `5e3f84e4-4cc1-4106-9d7c-1c4e5ab378ad`
   - **Slug:** `auditoria-prueba-2026`
   - **URL pública real:** `https://aurevia-signature-preview.netlify.app/e/auditoria-prueba-2026`
   - Al presionar **Publicar Invitación**, pasó a `Publicado v1` y cargó en `/e/auditoria-prueba-2026` con HTTP `200`.
2. **Edición en vivo y republicación (v2):**
   - Se editó el título a `"Evento Auditoría Editado"`, se guardó borrador y se presionó **Publicar Cambios** (`Publicado v2`).
   - Al recargar `https://aurevia-signature-preview.netlify.app/e/auditoria-prueba-2026`, la invitación mostró inmediatamente `"EVENTO AUDITORÍA EDITADO"` sin recompilar Aurevia.
3. **Verificación en Netlify:**
   - Se consultó el estado del proyecto `aurevia-signature-preview` (`dbf7c024-7382-4ca1-aa6b-980fa61200ff`) tras la prueba: **no se creó ningún sitio nuevo** y el despliegue activo continuó siendo exactamente el mismo (`6b0a4e9c6b1d509d6b83ee22`).

### Hallazgo menor observado en la prueba
- En la carga pública `/e/auditoria-prueba-2026`, la consulta `GET .../rest/v1/photo_frames` devolvió HTTP `403` en segundo plano (sin afectar la renderización de la invitación), debido a que el rol `anon` / invitado requiere permiso `SELECT` o política ajustada si se desea que cargue marcos desde `photo_frames` antes de iniciar sesión anónima.
