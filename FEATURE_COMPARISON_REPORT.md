# AUREVIA — Reporte Comparativo de Funcionalidades e Integración

**Fecha:** 27 de noviembre de 2026  
**Referencia inspeccionada:** `https://boda-valeria-alejandro.netlify.app/` y `/proyector`  
**Plataforma Aurevia:** `https://aurevia-signature-preview.netlify.app/`

---

## 1. Auditoría Comparativa (Referencia vs. Aurevia)

| Funcionalidad | Referencia (`boda-valeria-alejandro`) | Estado en Aurevia (Antes) | Estado en Aurevia (Después) | Notas Técnicas |
| :--- | :--- | :--- | :--- | :--- |
| **Invitación Single-Page Integral** | Todas las experiencias en una sola página con anclas | Implementada parcialmente (invitación separada de subpáginas) | **Implementada** | `IntegratedExperiencesHub` + `UniversalInvitationRenderer` integran galería, cámara, voz, dedicatorias, juegos y DJ sin salir de la invitación. |
| **Navegación Móvil Integrada** | Barra superior horizontal (sin barra inferior) | Implementada parcialmente (pestañas solo en demos) | **Implementada** | Nueva barra inferior `InvitationBottomNav` (`Inicio`, `Fotografías`, `Cámara`, `Juegos`, `Más`) configurable por módulos y etapa (`before`, `during`, `after`). |
| **Asistente de Invitados (Sin IA)** | Widget flotante con 4 botones fijos | Pendiente | **Implementada** | `EventAssistantWidget` con 13 accesos rápidos conectados a `InvitationConfig` + FAQs editables desde Creative Studio. No inventa datos faltantes. |
| **Voice Memories (Audio Guestbook)** | Grabadora local con saludo y lista de muestra | Pendiente | **Implementada** | `VoiceMemoriesSection`, `voiceMemoriesApi.ts`, MediaRecorder API con detección MIME, onda `<canvas>`, Storage privado (`aurevia-private`), moderación y export ZIP. |
| **Photo Live (Cabina + Marcos)** | Photobooth con 1 marco dorado (CORS error en preview por defecto) | Implementada en `/camara` y `/memories` | **Implementada e Integrada** | Integrada dentro de la invitación real y las 3 demos con marcos PNG configurables, Canvas API, cola offline IndexedDB y Supabase Realtime. |
| **Galería en Vivo + Realtime** | Cuadrícula local en memoria (sin backend) | Implementada (Aurevia Memories) | **Implementada e Integrada** | Reutiliza `CollaborativeGallerySection`, `media` table y bucket `aurevia-memories` con actualización Realtime. |
| **RSVP Avanzado Protegido** | Nombre, cupo (1-3) y campo único de alergias | Implementada parcialmente (cupos + nota alimentaria única) | **Implementada** | 5 campos configurables (`allergies`, `dietary_restrictions`, `special_menu`, `accessibility_needs`, `observations`) protegidos con RLS de mínimo privilegio. |
| **Consulta de Mesa y Pase QR** | No existe en la referencia | Implementada (Aurevia Guests + Check-in) | **Implementada** | Búsqueda de mesa y pase QR personal dentro de `EventRSVP` y las 3 demos. |
| **Dedicatorias y Firmas** | Formulario texto local | Implementada (texto + firma manuscrita) | **Implementada** | `GuestbookSection` + `SignatureCanvas` + moderación + exportación CSV/PDF. |
| **Juegos y Cabina DJ** | Trivia 3 preguntas local + lista DJ local | Implementada (Aurevia Play: Trivia, Bingo, Ruleta, Buzzer, Batalla de Mesas, DJ) | **Implementada** | Conectado con Supabase Realtime y ranking por mesas/invitados. |
| **Mural Audiovisual en Pantalla** | Carrusel alternado (Foto o Cita) + QR | Implementada como escenas separadas | **Implementada** | Nueva escena `audiovisual_mural` en `SceneRenderer` y `DemoBigScreenPage`: foto destacada + mosaico + dedicatorias + top mesas + QR simultáneos; voz solo bajo control del operador. |

---

## 2. Nuevas Funcionalidades y Mejoras Implementadas

1. **Migración SQL (`20261127000017_phase8_voice_memories_rsvp_assistant.sql`):**
   - Tabla `voice_messages` aislada por `event_id` con RLS estricto (sin Base64 en PostgreSQL).
   - Columnas `voice_enabled`, `voice_max_duration_seconds`, `voice_moderation_required`, `host_welcome_audio_*` en `event_media_settings`.
   - Contadores `voice_bytes` y `voice_count` en `event_storage_usage` integrados en `AdminStorageManagerPage.tsx`.
   - RPCs seguras: `create_voice_message`, `list_public_voice_messages`, `moderate_voice_message`, `set_host_welcome_audio`, `submit_guest_rsvp_details`.
   - Restricción `live_scenes_scene_type_check` ampliada con `audiovisual_mural`.
2. **Voice Memories (`src/features/voice-memories/`):**
   - Grabación con `MediaRecorder` y detección automática de formatos (`audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, `audio/ogg`).
   - Solicitud de micrófono únicamente al presionar grabar, con pausa/reanudar, cancelar, vista previa y consentimiento explícito.
   - Saludo de bienvenida de anfitriones y moderación completa (escuchar, aprobar, rechazar, destacar, descargar individual y exportar ZIP) en `AdminMessagesModerationPage.tsx`.
3. **Asistente sin IA (`EventAssistantWidget.tsx`) y Editor (`AssistantAndRsvpEditor.tsx`):**
   - Accesos rápidos para Horarios, Ubicación, Google Maps, Waze, Vestuario, Regalos, Confirmación, Mesa, Fotografías, Cámara, Juegos, Música y Ayuda.
   - Configurable desde Creative Studio (`Asistente & RSVP`).
4. **Mural Audiovisual y Correcciones en Demos (`/boda`, `/xv`, `/cumpleanos`, `/boda/pantalla`):**
   - Corregido ordenamiento real de ranking de mesas en `DemoBigScreenPage.tsx` (sumando puntos de sesión) y margen inferior para evitar solapamiento del badge de Netlify.
   - Integradas todas las experiencias en las 3 demos completas con datos aislados en sesión.

---

## 3. Ubicación Real de Almacenamiento (Supabase Storage)

Se inspeccionaron los buckets existentes y **no se crearon buckets nuevos**; se reutilizaron los dos buckets existentes manteniendo aislamiento estricto por `events/{eventId}/...`:

| Recurso | Bucket | Ruta Exacta |
| :--- | :--- | :--- |
| Fotografías originales | `aurevia-memories` | `events/{eventId}/originals/{mediaId}.{ext}` |
| Miniaturas WebP | `aurevia-memories` | `events/{eventId}/thumbs/{mediaId}.webp` |
| Fotos con marcos (Photo Live) | `aurevia-memories` | `events/{eventId}/originals/{mediaId}.{ext}` + `thumbs/{mediaId}.webp` |
| Marcos PNG personalizados | `aurevia-private` | `events/{eventId}/frames/frame-{timestamp}.png` |
| Mensajes de voz de invitados | `aurevia-private` | `events/{eventId}/voice/guests/{messageId}.{ext}` |
| Saludo de bienvenida anfitriones | `aurevia-private` | `events/{eventId}/voice/welcome/host-welcome-{timestamp}.{ext}` |

---

## 4. Pruebas Realizadas y Limitaciones

### Pruebas Ejecutadas
- **Inspección visual y funcional en navegador (Antigravity Browser):**
  - Referencia: `https://boda-valeria-alejandro.netlify.app/` (desktop y móvil `390x844`) y `/proyector` (`1280x800`).
  - Aurevia Preview (antes): `/`, `/boda` (todas las pestañas y etapas), `/boda/pantalla` (las 9 escenas).
- **Verificación de compilación estática y empaquetado:**
  - `npm run build` (`tsc --noEmit && vite build`) ejecutado tras las ediciones finales.

### Pruebas Físicas Pendientes (Diferenciadas de Emulación)
- Pruebas físicas en dispositivos reales (iPhone Safari / Android Chrome / navegador interno de WhatsApp) para validar permisos de micrófono/cámara, reproducción de audio en iOS, descarga de archivos y pruebas de carga concurrente contra Supabase en producción.
- Aplicación de la migración `20261127000017_phase8_voice_memories_rsvp_assistant.sql` en la instancia remota de Supabase si aún no se ha ejecutado `supabase db push`.

---

## 5. Capturas de Referencia ("Antes")
- Home (`/`): `browser_evidence/68d84ae4-61fe-4bfa-b397-20e7a9c5a50c/step_2_shot_1_home_full.png`
- Invitación `/boda`: `browser_evidence/68d84ae4-61fe-4bfa-b397-20e7a9c5a50c/step_8_shot_1_boda_antes_full.png`
- Pantalla `/boda/pantalla`: `browser_evidence/68d84ae4-61fe-4bfa-b397-20e7a9c5a50c/step_14_shot_1_boda_pantalla.png`
- Referencia (`boda-valeria-alejandro`): `browser_evidence/e5b5e4fb-7692-4820-95c4-a26d6a155288/step_4_shot_1.png` y `step_18_shot_1.png`
