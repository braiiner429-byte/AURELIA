# AUREVIA — Sistema de Audio (`AudioManager` y Audio Studio)

## 1. AudioManager Centralizado (`src/lib/audioManager.ts`)
- Singleton único que garantiza que **nunca suenen dos pistas simultáneamente**.
- Soporta reproducción con **fade-in** gradual, pausa con **fade-out**, bucle (`loop`), ajuste de volumen y limpieza inmediata al abandonar el evento (`stopImmediate()`).
- **Regla de consentimiento:** Nunca inicia audio automáticamente sin interacción previa del invitado.

## 2. Configuración por Evento (`InvitationConfig.audio`)
Cada evento almacena en su configuración JSONB:
- `enabled`: Activa o desactiva la música en la invitación.
- `customTrackPath` / `customTrackName`: Ruta privada en Supabase Storage (`aurevia-private`) y nombre del archivo.
- `volume`, `loop`, `fadeIn`, `fadeOut`.
- `introSoundEnabled`, `awardSoundEnabled`, `countdownSoundEnabled`.

## 3. Almacenamiento Real de Audio
- Función `uploadPrivateAudioAsset(eventId, file)` en `src/features/events/api/eventsApi.ts`.
- Bucket: `aurevia-private`.
- Ruta exacta: `{event_id}/audio/{uuid}.{ext}`.
- Formatos aceptados: `audio/mpeg`, `audio/mp3`, `audio/ogg`, `audio/wav`.
- Tamaño máximo: **8 MB**.
- Acceso mediante URL firmada temporal (`createSignedUrls` / `createSignedUrl`) válida por 3600 segundos.
