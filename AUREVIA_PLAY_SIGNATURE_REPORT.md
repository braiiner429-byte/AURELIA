# AUREVIA PLAY V2 — SIGNATURE EXPERIENCE REPORT

**Fecha:** 2026-11-28  
**Rama local:** `feat/aurevia-play-v2`  
**Tag de respaldo previo:** `backup-play-v2-pre-signature`  
**Estado de publicación:** **Exclusivamente local** (NO publicado en Netlify, NO modificado Supabase de producción, NO fusionado a `master`).

---

## 1. Problemas Originales Detectados en la Auditoría Visual ("Antes")
Al inspeccionar la versión previa renderizada en navegador real (`390×844`, `1440×900`, `1920×1080`), se identificaron fallos estructurales y visuales críticos:
1. **Ausencia de portada cinematográfica:** La aplicación abría directamente en un formulario blanco de aspecto corporativo/administrativo sobre fondo crema plano.
2. **Estética SaaS y exceso de emojis nativos:** Barra inferior con emojis del sistema (`🏠`, `🎮`, `🏆`, `👤`), pestañas de control con emojis multicolor, medallas caricaturescas (`🥇🥈🥉`) y tarjetas blancas clonadas sin dirección artística por juego.
3. **Controles técnicos filtrados a invitados:** Checkboxes de QA (`Demo: Auto-aprobar fotos`, `Simulación local: validar fotografía al instante`) y textos internos (`REUTILIZA PHOTO LIVE`) visibles en la interfaz pública.
4. **QR falso y bajo contraste en Play TV (`1920×1080`):** El lobby dibujaba tres cuadrados vacíos en vez de un QR escaneable, mostraba el título en blanco sobre crema (ilegible) y desperdiciaba más del 75% de la pantalla.
5. **Desincronización crítica en el Podio:** Tras un desempate criptográfico, `/demo/play` y `/demo/play/tv` podían mostrar distinto ganador en el 1.° puesto porque TV ordenaba por puntos crudos en lugar de usar la evaluación oficial del podio.
6. **Inconsistencias de contenido y estado:** Fotografía nupcial en un dilema de XV años, estado `#1 en el podio` mostrado falsamente con `0 pts`, y abuso de mayúsculas continuas en bloques largos de preguntas.

---

## 2. Decisiones de Diseño y Sistema Visual (*Signature Experience*)
- **Arquitectura de Herencia Dinámica (`themeAdapter.ts`):** Aurevia Play hereda automáticamente colores, tipografías, estilo de ornamento (`classic`, `botanical`, `geometric`, `minimal`) y monograma desde cualquier plantilla de **Aurevia Studio** (*Royal Emerald*, *Luxury Classic / Romantic Ivory*, *Golden Night*, *Executive Black*, *Sweet Bloom*, *Golden Achievement*), usando la paleta corporativa (`#193B32`, `#162C24`, `#B99A61`, `#FAF8F3`, `#EDE5D8`) únicamente como respaldo.
- **Doble Jerarquía Tipográfica + Cifras Tabulares:** Se reservó la tipografía monumental (`Cinzel` / `Playfair Display`) para monogramas, numeración romana (`I · II · III · IV`) y emblemas, combinada con `Cormorant Garamond` en caja mixta para preguntas, duelos y la carta de gratitud, `Manrope` para controles táctiles y `.play-tabular` (`tabular-nums`) para puntuaciones, porcentajes y relojes.
- **Primitivas Vectoriales Exclusivas (`SignaturePrimitives.tsx`):** Cero emojis del sistema. Se diseñaron escudos adaptables al estilo de plantilla, divisores con filigrana, medallones metálicos vectoriales (`I`, `II`, `III`), partículas doradas aceleradas por GPU (`transform` + `opacity`, compatibles con `prefers-reduced-motion`) y generación real de códigos QR con `qrcode`.

---

## 3. Mejoras Implementadas por Módulo
- **Portada & Registro (`/demo/play`):** Entrada teatral con iluminación ambiental, fotografía sutil del evento, escudo con monograma, lema *"Cuatro desafíos. Una celebración. Un campeón."*, intro breve omitible (no repetitiva al recargar) y acreditación editorial de mínima fricción con pase persistente.
- **Inicio — Experience Hub:** Jerarquía editorial en 8 niveles con protagonismo absoluto del desafío activo, progreso por capítulos, puntuación/posición reales, indicador de elegibilidad (`4/4` obligatorio para podio), próximo capítulo velado con cuenta regresiva solo cuando existe horario confirmado, y barra inferior vectorial con `safe-area-inset-bottom`.
- **Capítulo I — *¿Cuánto me conoces?* (Concurso Televisivo Premium):** Pregunta protagonista, barra y contador sincronizados con pulso en últimos 5 s, flujo táctil **Selección → Confirmación** (con auto-envío al expirar si había opción marcada), estados claros de acierto/error no dependientes solo del color, racha activa y tratamiento dorado especial en la **Pregunta Final (×2)**.
- **Capítulo II — *El gran dilema* (Duelo Cinematográfico):** Dos opciones enfrentadas con emblema `VS`, retratos a sangre con viñeta editorial, voto sellado en suspenso, barras animadas de porcentajes exclusivamente tras el cierre de votación y revelación del veredicto oficial de los anfitriones.
- **Capítulo III — *Cuatro momentos* + Hora Loca + Collage:** Hoja de contacto 2×2 que anticipa el recuerdo final, reutilización limpia de `PhotoBoothExperience` (*Photo Live*), 4.ª misión reservada hasta la activación elegante de la **Hora Loca** (sin estrobos) y generador Canvas renovado en formatos **Post (`1080 × 1080`)** y **Story (`1080 × 1920`)** con paspartú editorial, vista previa y botón de descarga/compartir.
- **Capítulo IV — *El mensaje secreto* (Carta de Gratitud):** Composición táctil sobre papelería digital con intentos libres durante el reloj y **apertura solemne de la carta** para todos los invitados con cita editorial, firma de anfitriones, monograma y acorde sonoro opcional.
- **Gran Final — *Signature Podium* & Desempate:** Ceremonia progresiva (`3° → 2° → 1°`), anuncio obligatorio literal de empate, animación de suspenso sobre los dispositivos elegibles empatados (con ganador ya persistido criptográficamente en el motor, sin posibilidad de repetir sorteo) y tarjeta de felicitación personalizada en el teléfono ganador.
- **Play TV 16:9 (`/demo/play/tv`):** Pantalla broadcast independiente a `1920 × 1080` con márgenes seguros, un único punto focal por escena, QR escaneable real y sincronización total del podio con los dispositivos móviles.
- **Play Control (`/demo/play/control`) + Aurevia Studio:** Consola oscura profesional para DJ/presentador en iPad y PC con separación **Vista Previa (Cue)** vs **Programa en Emisión (ON AIR)**, confirmaciones anti-error, selector de plantillas en vivo, cajón aislado de simulación acelerada y nueva sub-pestaña **`Aurevia Play`** en `EventVisualEditor.tsx`.

---

## 4. Componentes Reutilizados
- `src/features/photo-live/components/PhotoBoothExperience.tsx` (captura, marcos y composición fotográfica).
- `src/lib/stylePresets.ts` (`UNIVERSAL_STYLE_PRESETS` de Aurevia Studio).
- `qrcode` (ya instalado en `package.json`, sin añadir dependencias nuevas).

---

## 5. Pruebas Realizadas y Validación Visual (2 Iteraciones)
- **Compilación y tipado:** `npm run build` (`tsc --noEmit && vite build`) aprobado con código `0` (`2.291` módulos).
- **5 Resoluciones comprobadas en navegador real (`0` errores de consola):**
  - Móvil compacto: `360 × 800`
  - Móvil estándar: `390 × 844`
  - iPad: `768 × 1024`
  - Escritorio: `1440 × 900`
  - Pantalla gigante 16:9: `1920 × 1080`
- **3 Identidades visuales contrastantes validadas:** *Royal Emerald* (`royal_emerald`), *Luxury Classic* (`romantic_ivory`) y *Golden Night* (`golden_night`).
- **Segunda iteración de pulido aplicada:** Se eliminó la barra gris nativa de scroll horizontal, se refinaron los divisores verticales de métricas en temas oscuros, se ajustó el monograma `V&A` en una sola línea dentro del escudo y se tradujeron al español todas las etiquetas de estado en Play Control.

---

## 6. Estado Funcional de Cada Juego y Limitaciones Reales
- **Trivia (`¿Cuánto me conoces?`):** 100% operativo en motor local sincronizado.
- **Duelo (`El gran dilema`):** 100% operativo con bloqueo estricto de porcentajes hasta cierre.
- **Fotografía (`Cuatro momentos` + Hora Loca + Collage):** 100% operativo con cámara/archivo, cola de validación en Control y exportación `1080×1080` / `1080×1920`.
- **Dedicatoria (`El mensaje secreto`):** 100% operativo con banco determinístico y revelación global.
- **Gran Final y Desempate:** 100% operativo y sincronizado entre Invitado, Control y TV.
- **Limitación actual (intencional por alcance local):** En esta fase local, la sincronización en tiempo real opera entre pestañas del mismo navegador vía `BroadcastChannel` + `localStorage`. Para sincronizar teléfonos físicos independientes contra el iPad/TV en un evento real, el siguiente paso técnico será conectar `usePlayV2LocalSession` a las tablas/RPCs de Supabase Realtime (sin alterar ninguna interfaz visual ya construida).

---

## 7. Rutas Locales e Instrucciones para Probar en Celular e iPad
El servidor Vite está activo escuchando en red local (`--host 0.0.0.0 --port 5173`):

### En tu Computador:
- **Invitado:** `http://localhost:5173/demo/play`
- **Play Control (DJ / Organizador):** `http://localhost:5173/demo/play/control`
- **Play TV (Pantalla 16:9):** `http://localhost:5173/demo/play/tv`
- **Probar identidades directo por URL:**
  - `http://localhost:5173/demo/play?preset=royal_emerald`
  - `http://localhost:5173/demo/play?preset=romantic_ivory`
  - `http://localhost:5173/demo/play?preset=golden_night`

### Desde tu iPad y Celular (conectados a la misma red Wi-Fi):
- **Celular (Vista Invitado):** `http://192.168.80.28:5173/demo/play`
- **iPad (Play Control):** `http://192.168.80.28:5173/demo/play/control`
- **Smart TV / Monitor 16:9:** `http://192.168.80.28:5173/demo/play/tv`

> **Nota para recorrido rápido de los 45 min:** En `/demo/play/control`, abre el bloque inferior ámbar **"Simulación Acelerada (Solo Demo Local)"** en la columna derecha para adelantar `+45 min`, subir la velocidad del reloj hasta `300×` o cargar el escenario de empate en 1 clic.
