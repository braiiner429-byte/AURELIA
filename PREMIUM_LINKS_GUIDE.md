# AUREVIA — Guía de Premium Links, Link Studio y Open Graph Dinámico

> **Ampliación Fase 7.7** · Enlaces cortos, personalizados, códigos QR, portadas Open Graph 1200×630 y compatibilidad con WhatsApp.

---

## 1. Cómo personalizar el enlace de tu evento
1. Ingresa al **Panel Administrativo** → abre tu evento → pestaña **Editor Visual** → sub-pestaña **Enlaces & QR** (*Link Studio*).
2. Escribe el enlace deseado (ej. `valeria-y-alejandro` o `xv-isabella`).
3. Haz clic en **Verificar y Aplicar**:
   - Se normalizan caracteres especiales y espacios.
   - Se bloquean nombres reservados del sistema (`admin`, `demo`, `screen`, `e`, `privacidad`, etc.).
   - Se valida en Supabase que otro evento no esté usando el mismo enlace.
4. Guarda tu borrador y haz clic en **Publicar** para activar el nuevo enlace.

### Rutas amigables generadas automáticamente
| Propósito | Enlace amigable | Retrocompatibilidad |
| :--- | :--- | :--- |
| Invitación principal | `/{slug}` | `/e/{slug}` |
| Confirmar asistencia | `/{slug}/confirmar` | `/e/{slug}?t=...` |
| Consulta de mesa | `/{slug}/mesa` | `/e/{slug}` |
| Fotografías colaborativas | `/{slug}/fotos` | `/e/{slug}/memories` |
| Libro de dedicatorias | `/{slug}/recuerdos` | `/e/{slug}/messages` |
| Álbum final | `/{slug}/galeria` | `/e/{slug}/gallery` |
| Juegos interactivos | `/{slug}/juegos` | `/e/{slug}/play` |
| Cabina DJ | `/{slug}/musica` | `/e/{slug}/dj` |
| Ranking por mesas | `/{slug}/ranking` | `/e/{slug}/ranking` |
| Pantalla gigante | `/{slug}/pantalla` | `/screen/{slug}` |

---

## 2. Cómo cambiar el dominio comercial en el futuro
- Todos los enlaces públicos se construyen de forma centralizada en `src/lib/publicLinks.ts` (`getPublicOrigin()`).
- Para usar un dominio propio (por ejemplo `https://aurevia.co`):
  1. Configura tu dominio personalizado en Netlify.
  2. Añade la variable de entorno `VITE_PUBLIC_DOMAIN=https://aurevia.co` en Netlify (**Site configuration → Environment variables**) y vuelve a desplegar.
  3. No es necesario editar componentes ni modificar cada evento manualmente.

---

## 3. Cómo modificar las imágenes y vista previa de WhatsApp (Open Graph)
1. En **Enlaces & QR**, dentro de **Vista Previa para WhatsApp y Redes (Open Graph 1200×630)**:
   - Personaliza el **Título al compartir** y la **Descripción breve**.
   - Haz clic en **Generar Portada 1200×630** para crear automáticamente una composición editorial con los colores, monograma, nombre de anfitriones y foto autorizada del evento, **o** sube tu propia imagen con **Subir imagen propia**.
   - Si el evento es privado y no deseas revelar nombres o fotos en la vista previa, activa **Portada genérica (evento privado)**.
2. **Cómo funciona en el HTML inicial:**
   - La Edge Function `netlify/edge-functions/og-meta.ts` (configurada en `netlify.toml`) detecta peticiones de WhatsApp, Telegram, Facebook y Twitter antes de ejecutar React.
   - Consulta de forma segura la metadata pública mínima vía RPC `validate_guest_event_access` y la inyecta en el `<head>` inicial (`og:title`, `og:description`, `og:image`, `og:image:width=1200`, `og:image:height=630`, `twitter:card`).
   - Los eventos privados con PIN o marcados como genéricos siempre devuelven una vista previa neutra y `noindex, nofollow`.
   - *Nota:* WhatsApp almacena temporalmente vistas previas anteriores en caché; si cambias la imagen o título, puede tardar unas horas en refrescarse en chats previos.

---

## 4. Dónde se almacenan las configuraciones
- **Slug actual:** Columna `events.slug` en PostgreSQL (Supabase).
- **Historial de enlaces anteriores, textos OG y mensajes editables de WhatsApp:** Objeto `linkSettings` dentro de `events.draft_config` y `events.published_config`.
- **Portadas Open Graph generadas (1200×630):** Bucket privado `aurevia-private` en Supabase Storage bajo la ruta `{event_id}/og_share/{uuid}.jpg`.

---

## 5. Cómo funcionan los enlaces antiguos y códigos QR
- Si cambias el slug del evento desde Link Studio, el slug anterior se guarda en `linkSettings.previousSlugs`.
- Todas las rutas clásicas (`/e/{slug}/...` y `/screen/{slug}`) siguen activas indefinidamente para no invalidar códigos QR ya impresos.
- Desde el **Centro de Distribución** en Link Studio puedes copiar cualquier enlace habilitado, editar su mensaje para WhatsApp o descargar el código QR en **PNG** (512 px) y **SVG** vectorial.

---

## 6. Costos adicionales
- **Ninguno.** Todo funciona sobre la arquitectura existente de Netlify (incluye Netlify Edge Functions en el plan estándar) y Supabase Storage/Postgres ya configurados.
