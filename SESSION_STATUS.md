# SESSION STATUS — 2026-11-29 (PRODUCCIÓN PUBLICADA)

- **Rama activa:** `feat/aurevia-play-v2` (commit publicado: `7638a77`).
- **Puntos de recuperación locales:**
  - `backup-pre-final-netlify-publish` (previo al despliegue final)
  - `backup-play-v2-pre-signature`
  - `backup-experiencias-pre-redesign`
  - `backup-play-v2-pre-studio-client`
  - `backup-pre-play-v2-unification`
- **Producción activa (Netlify):** `https://aurevia-signature-preview.netlify.app/`
  - **Site ID:** `dbf7c024-7382-4ca1-aa6b-980fa61200ff`
  - **Deploy ID consolidado:** `6b0cc1f02246414da1e6a38f` (`ready` / publicado)
- **Supabase producción (`xaqlpbtobdnqpooostfd`):**
  - **Migración aplicada:** `20261129000019_aurevia_social.sql` (`media_reactions`, `media_comments`, RLS, privilegios mínimos `anon`/`authenticated` y RPCs `toggle_media_reaction`, `add_media_comment`, `delete_own_media_comment`).
  - Datos existentes, eventos de clientes, fotografías, invitados, dedicatorias, plantillas, usuarios, configuraciones, RLS y bucket `aurevia-memories` preservados intactos.
- **Alcance consolidado publicado:**
  1. **Página principal Signature (`/`)** y navegación flotante animada (*Inicio / Experiencias / Diseños / Planes* + *Cotizar mi celebración*).
  2. **Rediseño premium de `/experiencias`** en 4 secciones (*Portada*, *Colecciones Aurevia* con portadas uniformes `4:5`, *Experiencias Exclusivas* y *Planes y Precios* con cotización integrada por WhatsApp).
  3. **Demostraciones unificadas** sobre los componentes oficiales actuales para los 4 planes (`Invita`, `Recuerda`, `Celebra`, `Impresiona`) y las 6 celebraciones (`Bodas`, `XV años`, `Cumpleaños`, `Baby Shower`, `Graduaciones`, `Corporativos`).
  4. **Aurevia Social completo:** Historias agrupadas por invitado, Muro social estable (sin parpadeo), Gran Galería móvil de 3 columnas, Favoritas, Reacciones, Comentarios, Dedicatorias (*Palabras que se quedan*), Moderación e integración de Cámara + Marcos fotográficos dentro de Social.
  5. **Eliminación comercial de Aurevia Memories** y retiro definitivo del antiguo bloque fotográfico descartado en invitaciones, plantillas, demostraciones y editor.
  6. **Aurevia Play V2 como única versión oficial:** editor de preguntas y respuestas, 4 juegos, Hora loca, ranking, desempates, podio y pantalla gigante 16:9 integrada con **Aurevia Live**.
  7. **Aurevia Studio dinámico:** selección de plan y módulos al crear eventos y organización dinámica en 3 grupos (*Diseño y contenido*, *Módulos habilitados*, *Entrega del evento*) con activación independiente de Guest, Social, Play y Live.
- **Estado de compilación:** `npm run build` (`tsc --noEmit && vite build`) aprobado con `0` errores tanto en local como en el sistema de build de Netlify.
- **Pendientes:** Pruebas visuales y funcionales manuales del propietario sobre producción (`https://aurevia-signature-preview.netlify.app/`).
