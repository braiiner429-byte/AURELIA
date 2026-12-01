# Traspaso visual de Aurevia Play para Gemini

## Estado funcional

- El administrador confirmó visualmente que la sección de Aurevia Play está integrada en la invitación de ensayo.
- El motor individual de Supabase es la única autoridad de disponibilidad y progreso. `enabled_modules.games` y `published_config.playV2` son campos heredados; no habilitan ni bloquean Play Individual.
- El cliente real edita el contenido mediante `PlayContentEditor`. `PlayAutoClientEditor` queda limitado al sandbox demostrativo antiguo.
- El participante solo inicia Auth/Play al confirmar su participación. El estado previo se consulta mediante RPC de lectura.
- La premiación se limita a completados con pase individual válido; el registro anónimo por navegador no demuestra identidad civil ni impide compartir dispositivos.

## Componentes que Gemini puede mejorar visualmente

Se permiten cambios de JSX visual, CSS/Tailwind, iconografía, jerarquía tipográfica, espaciado y transiciones respetando `prefers-reduced-motion`:

- `src/features/play-v2/components/InvitationPlayV2Section.tsx` — teaser de invitación; conservar los cuatro estados y descripciones sin preguntas ni frase secreta.
- `src/features/play-individual/PlayInvitationTheme.tsx` — tema heredado y marco de la experiencia.
- `src/features/play-individual/PlayIndividualPage.tsx` — presentación móvil de bloques/juegos.
- `src/features/play-individual/PlayOperations.tsx` — presentación de Studio y del editor Mi celebración.
- `src/features/play-individual/PlayAutomaticLive.tsx` — escenas 16:9 y presentación de QR, Social, estadísticas y premiación.

## Interfaces y lógica protegidas

No cambiar nombres, parámetros, semántica, secuencia ni condiciones de estas interfaces:

- `readInvitationPlayStatus(eventId, supabase?)` → `{ enabled, state: scheduled | available | finished, startsAt, closesAt } | null`.
- `joinPlay(eventId, name)` → llamada únicamente después de que el invitado confirme jugar; la RPC valida el inicio.
- `readPlayProgress`, `savePlayAnswer`, `readPlaySummary` → lecturas/escrituras oficiales del progreso y resultados.
- RPC admin: `play_individual_settings`, `play_individual_configure`, `play_individual_rehearsal`, `play_individual_simulate`.
- RPC cliente: `play_individual_save_settings`; autosave con revisión optimista y bloqueo al inicio.

No modificar sin coordinación:

- `src/features/public/PublicEventGatePage.tsx`, `src/features/templates/components/UniversalInvitationRenderer.tsx` y `XvGlamInvitationView.tsx` — autorización, estado y montaje del teaser.
- `src/features/play-individual/playIndividualApi.ts`, `useInvitationPlayStatus.ts`, autenticación y llamadas RPC dentro de los cinco componentes visuales.
- `supabase/migrations/**`, `supabase/tests/**`, RLS, permisos, puntuación, elegibilidad y cierre.
- `src/lib/supabase.ts`, RSVP, Social, Photo Live, almacenamiento y moderación.

## Límites de datos

- No solicitar Auth de Play ni llamar `joinPlay` en estado `scheduled`.
- `PlayAutomaticLive` usa el cliente general antes del inicio; solo abre Play Auth para leer resultados en estado disponible/finalizado.
- El QR público permite jugar, pero no ganar el premio automáticamente: se reclama con token individual de invitación. Una invitación familiar permite una sola reclamación; compartir navegador o invitación no acredita una persona única.
- Fotos y mensajes se leen desde los módulos aprobados existentes; no crear nuevas tablas, buckets, APIs ni galerías.
- Mantener contraste, tamaños táctiles, legibilidad 16:9 y todos los textos en español de Colombia.

## Validación antes de integrar el acabado

- En esta entrega: `npm.cmd run build` aprobado. La suite SQL de premiación existente ya había pasado; se amplió con la prueba del bloqueo de configuración al inicio.
- Ejecutar TypeScript y build tras cada bloque visual. No aplicar migraciones en Supabase remoto.
- Migración local pendiente de despliegue autorizado: `20261201000027_play_configuration_lock.sql`.
