# AUREVIA — Matriz de Funcionalidades y Permisos por Plan

| Funcionalidad | Invita | Recuerda | Celebra | Impresiona | Estado Real | Permiso (`PlanPermissions`) |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| Invitación digital + apertura + música | ✓ | ✓ | ✓ | ✓ | **Operativa** | Incluido base |
| Confirmación de asistencia (RSVP) | ✓ | ✓ | ✓ | ✓ | **Operativa** | `rsvp` |
| Cabina fotográfica con marcos (0 / 3 / 5 / 8) | — | ✓ (3) | ✓ (5) | ✓ (8) | **Operativa** | `photoBooth` |
| Galería colaborativa en vivo (Realtime) | — | ✓ | ✓ | ✓ | **Operativa** | `liveGallery` |
| Mensajes de voz (Voice Memories) | — | ✓ | ✓ | ✓ | **Operativa** | `voiceMemories` |
| Libro de dedicatorias y firmas | — | ✓ | ✓ | ✓ | **Operativa** | `guestbook` |
| Consulta de mesa y registro QR | — | — | ✓ | ✓ | **Operativa** | `tables`, `checkIn` |
| Juegos (Trivia, Batalla, Bingo, Ruleta, Rapidez, Tesoro QR) | — | — | ✓ | ✓ | **Operativa** | `games` |
| Votaciones musicales (Cabina DJ) | — | — | ✓ | ✓ | **Operativa** | `djBooth` |
| Pantalla gigante sincronizada y mural en vivo | — | — | — | ✓ | **Operativa** | `bigScreen` |

## Aclaraciones y Pendientes
- Las pruebas en dispositivos físicos (iPhone/Android/iPad) para permisos de cámara/micrófono y carga multiusuario simultánea en salón quedan pendientes de validación manual en hardware real.
- La migración `20261127000017_phase8_voice_memories_rsvp_assistant.sql` debe aplicarse en la instancia remota de Supabase para persistencia de `voice_messages` y campos extendidos de `rsvp_responses` en producción.
