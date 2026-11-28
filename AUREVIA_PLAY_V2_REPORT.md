# AUREVIA PLAY V2 — Reporte Técnico y Funcional (Local)

**Fecha:** 2026-11-28  
**Rama activa:** `feat/aurevia-play-v2` (local, sin push ni merge a `master`)  
**Producción actual (intacta, Fase A):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`)  
**Estado de despliegue Play V2:** **Exclusivamente local** (NO publicado en Netlify, NO ejecutado en Supabase remoto).

---

## 1. Mejoras Publicadas Previamente (Fase A — Verificadas en Producción)
- Catálogo comercial en `/experiencias` con las 6 categorías activas (`Bodas`, `XV años`, `Cumpleaños`, `Baby Shower`, `Graduaciones`, `Corporativos`) + filtro `Todas`.
- Plantillas y demos publicadas: `/demo/baby-shower` (*Sweet Bloom*), `/demo/graduacion` (*Golden Achievement*), `/demo/corporativo` (*Executive Black*).
- Datos comerciales oficiales actualizados en toda la plataforma (`braiiner429@gmail.com`, `+57 302 392 9199`, `https://wa.me/573023929199`).

---

## 2. Funcionalidades Nuevas Desarrolladas (Aurevia Play V2 — Local)

### Motor y Reglas de Negocio
- **4 Juegos Secuenciales** con desbloqueo progresivo configurable (por defecto cada 45 min) o manual desde Control:
  1. `JUEGO 01`: **¿Cuánto me conoces?** (Trivia con racha 1.000 / 1.100 / 1.200 / 1.300 pts y pregunta final ×2).
  2. `JUEGO 02`: **El gran dilema** (Votación A/B, porcentajes ocultos hasta el cierre y revelación oficial de +500 pts).
  3. `JUEGO 03`: **Cuatro momentos** (4 misiones fotográficas, bloqueo de la 4.ª misión hasta activar *Hora Loca*, reutilización de `PhotoBoothExperience` y generación de collage descargable `1080×1080` y `1080×1920`).
  4. `JUEGO 04`: **El mensaje secreto** (Banco de palabras desordenado determinísticamente, intentos ilimitados durante el reloj, +1.000 pts idempotentes y revelación cinematográfica).
- **Desempate criptográfico y Podio:**
  - `resolvePodiumWithTiebreaks()` + `cryptoRandomInt()` usando `window.crypto.getRandomValues` (sin `Math.random` para premios).
  - Congelación de ranking, detección de empates por puesto, sorteo único persistido y anuncio oficial (`TIEBREAK_ANNOUNCEMENT_TEXT`).
- **Herencia automática de identidad visual:** `resolvePlayV2Theme()` hereda automáticamente los colores, tipografías y monograma desde `InvitationConfig` / `stylePresets` (en el demo: *XV de Isabella — Royal Emerald*), con respaldo en la paleta corporativa Aurevia (`#193B32`, `#162C24`, `#B99A61`, `#FAF8F3`).
- **Audio sintético sin archivos externos:** `soundEffects.ts` mediante Web Audio API.
- **Sincronización local en tiempo real:** `BroadcastChannel` + `localStorage` entre Invitado, Control y TV 16:9.

### Tres Interfaces Implementadas
1. **Portal del Invitado (`/demo/play`):** Registro único con recuperación idempotente de sesión, código de dispositivo (`Dispositivo XXX`), barra de estado, los 4 juegos interactivos, ranking general y perfil con desglose de puntos.
2. **Panel de Control del Organizador (`/demo/play/control`):** Inicio/Pausa/Reanudación sin desbloqueos accidentales, activación manual de juegos, botón *Hora Loca*, avance de Trivia y Dilemas, moderación de fotos pendientes, control del Mensaje Secreto, secuencia de Podio/Desempate y pestaña de Simulación local (velocidad `1×–300×`, saltos `+15m/+45m/+90m/+135m`, escenario de empate demo y reinicio).
3. **Pantalla Grande 16:9 (`/demo/play/tv`):** Escena de espera con QR hacia `/demo/play`, animación de desbloqueo de juego, trivia en vivo, dilemas con barras porcentuales, galería de Cuatro Momentos, revelación de Mensaje Secreto, Top 10 con barras, escena de desempate y podio cinematográfico.

---

## 3. Componentes Reutilizados y Archivos Modificados / Creados

### Componentes existentes reutilizados
- `src/features/photo-live/components/PhotoBoothExperience.tsx` (en `PlayV2FourMomentsGame`).
- `src/lib/stylePresets.ts` (en `themeAdapter.ts`).

### Archivos nuevos / modificados
- `src/types/template.types.ts` (campo opcional `playV2: playV2ConfigSchema.optional()`).
- `src/app/router.tsx` (rutas `/demo/play`, `/demo/play/control`, `/demo/play/tv`).
- `src/features/play-v2/types.ts`
- `src/features/play-v2/themeAdapter.ts`
- `src/features/play-v2/playV2LocalEngine.ts`
- `src/features/play-v2/collageGenerator.ts`
- `src/features/play-v2/soundEffects.ts`
- `src/features/play-v2/usePlayV2LocalSession.ts`
- `src/features/play-v2/components/PlayV2GameViews.tsx`
- `src/features/play-v2/pages/PlayV2GuestPortal.tsx`
- `src/features/play-v2/pages/PlayV2ControlPage.tsx`
- `src/features/play-v2/pages/PlayV2TvPage.tsx`

### Migración SQL de referencia (NO aplicada en producción)
- `supabase/local_only/20261128000019_aurevia_play_v2.sql` (esquema de referencia para futura integración en Supabase).

---

## 4. Pruebas Realizadas y Estado del Build
- **TypeScript + Vite Build (`npm run build`):** Aprobado (`tsc --noEmit && vite build`, 2.289 módulos, código `0`).
- **Pruebas en navegador local (`http://localhost:5173`):**
  - `/demo/play`: HTTP 200, registro exitoso (`Lucía · Dispositivo 014`), portal móvil con 4 desafíos y navegación inferior, 0 errores de consola. Se corrigió el contraste del monograma inicial en la pantalla de registro.
  - `/demo/play/control`: HTTP 200, activación de sesión en vivo, todas las pestañas (`Sesión`, `Trivia`, `Dilema`, `Fotos`, `Secreto`, `Podio`, `Sim`) operativas, 0 errores de consola.
  - `/demo/play/tv`: HTTP 200 en viewport `1280×720` (16:9), sincronización instantánea con el panel de control (`● EN VIVO`, pregunta 1 de Trivia visible), 0 errores de consola.

---

## 5. Limitaciones Actuales y Pendientes
- **Persistencia local:** Play V2 opera actualmente con `localStorage` + `BroadcastChannel` para pruebas locales entre pestañas; la persistencia remota en Supabase (`play_v2_*` RPCs y Realtime) queda pendiente para la fase de integración backend.
- **QR en `/demo/play/tv`:** Actualmente muestra un placeholder visual con la URL del evento; para producción puede conectarse con la librería `qrcode` ya instalada en `package.json`.
- **Integración en Aurevia Studio (`EventVisualEditor.tsx`):** La pestaña de configuración visual de Play V2 dentro del editor de eventos aún no se ha agregado (el esquema `playV2` en `InvitationConfig` ya está listo).

---

## 6. Rutas Locales Disponibles
- Invitado: `http://localhost:5173/demo/play`
- Control Organizador: `http://localhost:5173/demo/play/control`
- Pantalla Grande 16:9: `http://localhost:5173/demo/play/tv`

## 7. Siguiente Paso Recomendado
Probar el flujo completo en `http://localhost:5173/demo/play` junto con `/demo/play/control` y `/demo/play/tv` (incluyendo simulación de empate y collage), y cuando apruebes la experiencia visual y funcional, decidir si continuamos con la pestaña de Aurevia Studio y la conexión a Supabase.
