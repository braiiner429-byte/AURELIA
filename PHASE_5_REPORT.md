# AUREVIA — Informe de Ejecución Fase 5: AUREVIA PLAY

> **Estado:** Completada y Verificada en rama `feat/phase5-aurevia-play`  
> **Fecha:** 26 de Noviembre de 2026  
> **Proyecto Supabase:** `aurevia-platform` (`xaqlpbtobdnqpooostfd`)  

---

## 1. Arquitectura Implementada (Game Engine Centralizado)

Se implementó **AUREVIA PLAY** como un motor universal y reutilizable multi-evento sobre PostgreSQL 17, Supabase Realtime y React + TypeScript, sin crear aplicaciones independientes por juego:

- **Tablas y Esquema (`supabase/migrations/20261126000010_phase5_aurevia_play.sql`):**
  - `game_teams`: Equipos vinculados a `event_tables` (Fase 3) mediante `sync_game_teams_from_tables`.
  - `activity_participants`: Sesión ligera por `(event_id, user_id)` vinculada a Auth anónimo/autenticado y grupo/mesa validados en servidor.
  - `activities`: Catálogo configurable con estados `draft`, `ready`, `active`, `paused`, `closed`, `cancelled` y reglas particulares (`config_json`, `scoring_mode`, `duration_seconds`).
  - `activity_rounds`: Rondas con referencias temporales del servidor (`started_at`, `ends_at = NOW() + interval`).
  - `activity_live_state`: Estado único en vivo por evento publicado en `supabase_realtime`.
  - `score_transactions`: Libro mayor transaccional con `idempotency_key` UNIQUE e historial auditado.
  - Entidades por experiencia: `activity_questions`, `activity_options`, `activity_responses`, `photo_challenges`, `challenge_submissions`, `raffle_prizes`, `raffle_results`, `song_requests`, `song_votes`, `buzzer_entries`, `qr_stations`, `qr_station_claims`.

- **RPCs Transaccionales (`011` y `012`):**
  - `join_play_event`, `transition_activity_status`, `start_activity_round`, `close_activity_round`, `admin_adjust_score`, `get_event_rankings`.
  - `get_trivia_round_view`, `submit_trivia_answer`, `draw_raffle_winner`, `get_raffle_view`.
  - `get_bingo_board_view`, `submit_bingo_photo`, `review_bingo_submission`.
  - `submit_song_request`, `toggle_song_vote`.
  - `get_buzzer_round_view`, `press_live_buzzer`, `admin_resolve_buzzer`.
  - `get_qr_hunter_view`, `claim_qr_station`, `send_live_reaction`.

---

## 2. Juegos y Experiencias Funcionales

1. **Trivia Live (`TriviaLiveView.tsx`):** Temporizador sincronizado al servidor (`useServerCountdown`), opciones táctiles, bloqueo anti-duplicado y ocultación de `is_correct` hasta el cierre de ronda.
2. **Batalla de Mesas (`TableBattleView.tsx`):** Reutiliza mesas de Fase 3, con dos modos: `total` (puntos acumulados) y `average_eligible` (promedio por participante activo para evitar ventajas por tamaño de mesa).
3. **Bingo Fotográfico 3×3 (`PhotoBingoView.tsx`):** Reutiliza fotos subidas en `media` (AUREVIA Memories) sin duplicar archivos, con moderación `submitted/approved/rejected` y detección automática en servidor de líneas horizontales, verticales, diagonales y tablero completo.
4. **Ruleta VIP (`VipRaffleView.tsx`):** Sorteos gratuitos con aleatoriedad en servidor (`gen_random_uuid()`), exclusión opcional de ganadores previos y animación sincronizada al resultado real.
5. **Cabina DJ Interactiva (`DjBoothView.tsx`):** Solicitudes (máx. 3 por participante) y votos (máx. 10) sin streaming externo, con moderación y control de estado por el DJ.
6. **Live Buzzer (`LiveBuzzerView.tsx`):** Pulsador digital con orden de llegada (`server_seq`) en servidor y validación manual del animador.
7. **QR Hunter (`QrHunterView.tsx`):** Estaciones con tokens opacos, pistas, orden libre o secuencial y bloqueo contra reclamos repetidos.
8. **Reacciones Live (`LiveReactionsBar.tsx`):** Contadores agregados en `activity_live_state` con rate-limit de 1 segundo por participante en servidor.

---

## 3. Políticas RLS y Seguridad

- Todas las tablas de Fase 5 tienen **RLS habilitado** con aislamiento estricto por `is_event_owner(event_id)`.
- `score_transactions` no permite `INSERT`/`UPDATE`/`DELETE` desde el cliente público; solo los RPCs `SECURITY DEFINER` insertan movimientos verificando `idempotency_key`.
- `activity_options` y `qr_stations` no tienen `SELECT` público directo: las respuestas correctas (`is_correct`) y los `station_token` se protegen mediante RPCs.
- Las rutas administrativas `/admin/events/:eventId/play*` están protegidas por `ProtectedRoute`.

---

## 4. Configuración Realtime

- Publicación `supabase_realtime` habilitada únicamente para `activity_live_state` y `song_requests`, reduciendo el tráfico y consumo de cuotas.
- Hook `usePlayRealtime` (`src/features/play/hooks/usePlayRealtime.ts`) con suscripción filtrada por `event_id=eq.<id>`, desuscripción automática al desmontar y resincronización al reconectar.

---

## 5. Resultados de Pruebas (Verificados)

### A. Compilación de Producción
- `tsc --noEmit && vite build`: **Exitoso** (`✓ 2219 modules transformed`, 0 errores TypeScript).

### B. Seguridad y Concurrencia Controlada (Script `phase5_e2e_verify.mjs` contra `xaqlpbtobdnqpooostfd`)
- **Bloqueo de evento en borrador (`draftEventBlocked`):** `true`
- **Bloqueo de inserción directa en `score_transactions` (`directScoreInsertBlocked`):** `true`
- **Protección directa de `activity_options.is_correct` (`directOptionsProtected`):** `true`
- **Rate limit de Reacciones Live < 1s (`reactionRateLimitActive`):** `true`
- **Unión de participante y recuperación de sesión al recargar:** `true` (latencia inicial `135 ms`)
- **Concurrencia 10 participantes simultáneos:** `10/10` exitosos, `0` errores, promedio `586 ms`, p95 `769 ms`.
- **Concurrencia 25 participantes simultáneos:** `19/25` exitosos, `6` errores por rate-limit de `signInAnonymously()` simultáneo desde una misma IP en el plan Free de Supabase Auth (promedio `659 ms`, p95 `931 ms`).

### C. Pruebas Emuladas en Navegador (`http://localhost:5173`)
- **Centro de Demostración (`/demo`):** Tarjeta `Fase 5 · AUREVIA PLAY` renderizada bajo pestaña 2, `0` errores de consola y `0` fallos de red.
- **Portal PLAY móvil (`390×844` en `/e/test-boda-valeria-alejandro/play`):** Registro ligero funcional (`Camila QA`), badge Realtime `"En Vivo"`, reacción `"Amor"` incrementada en vivo (`1` → `2`).
- **Ranking Universal (`/e/test-boda-valeria-alejandro/ranking`):** Pestañas Individual y Mesas operativas.
- *Diferencia simuladas vs físicas:* Las pruebas anteriores corresponden a emulación en Chromium y script Node.js; las pruebas en dispositivos físicos (iPad/iPhone) quedan habilitadas en la red local (`192.168.80.28:5173`) y en la rama de desarrollo antes de promover a producción Netlify.

---

## 6. Archivos Nuevos y Modificados

- **Migraciones:** `20261126000010_phase5_aurevia_play.sql`, `20261126000011_phase5_aurevia_play_rpcs.sql`, `20261126000012_phase5_play_read_rpcs.sql`
- **Tipos y API:** `src/types/play.types.ts`, `src/features/play/api/playApi.ts`, `src/features/play/hooks/usePlayRealtime.ts`
- **Componentes de Juego:** `src/features/play/components/{TriviaLiveView,TableBattleView,VipRaffleView,PhotoBingoView,DjBoothView,LiveBuzzerView,QrHunterView,LiveReactionsBar}.tsx`
- **Páginas Públicas y Admin:** `src/features/play/pages/{PlayPortalPage,EventRankingPage,AdminPlayHubPage,AdminPlayActivityPage,AdminPlayRankingPage}.tsx`
- **Rutas y Demo:** `src/app/router.tsx`, `src/features/events/pages/EventDirectorPage.tsx`, `src/features/public/DemoHubPage.tsx`, `src/features/memories/pages/MemoriesPortalPage.tsx`

---

## 7. Limitaciones Conocidas y Pendientes

1. **Live Buzzer:** La latencia Wi-Fi/móvil de cada invitado influye en el orden de llegada al servidor; no equivale a pulsadores físicos cableados profesionales.
2. **QR Hunter:** Un código QR físico puede ser fotografiado y compartido; sirve para dinamización recreativa, no como prueba infalible de presencia física.
3. **Concurrencia de Auth Anónimo por IP:** En pruebas de ráfaga desde una única IP (25+ logins anónimos simultáneos en <1s), Supabase Free aplica throttling; en eventos reales los asistentes acceden desde distintas IPs o con sesión ya iniciada.
4. **Despliegue Netlify:** La versión estable actual en `https://aurevia-demo-8cr5.netlify.app/demo` corresponde a `master` (Fases 1–4) y no se sobrescribió durante el desarrollo de esta rama.
