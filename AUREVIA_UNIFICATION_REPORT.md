# AUREVIA — UNIFICACIÓN DEFINITIVA DE PLAY V2 E INTEGRACIÓN COMERCIAL

**Fecha:** 2026-11-28  
**Rama local activa:** `feat/aurevia-play-v2` (100 % local — **NO** publicado en Netlify, **NO** fusionado a `master`)  
**Punto de recuperación Git previo:** `backup-pre-play-v2-unification`  
**Producción intacta:** `https://aurevia-signature-preview.netlify.app/` (`dbf7c024-7382-4ca1-aa6b-980fa61200ff`)  
**Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto (0 mutaciones, 0 eventos reales alterados)

---

## 1. Inspección del Evento de Referencia (`71c18615-d819-431d-a50f-bc2009bdf3ad`)

- **Evento inspeccionado en modo solo lectura:** `ANDRES PEREZ` (`/e/andres-perez`), estado **`Publicado v1`** sin insignia `TEST`.
- **Protección aplicada:** Al tratarse de un evento publicado en Supabase remoto, no se ejecutó ninguna escritura ni modificación sobre su registro. Todas las pruebas de creación y edición se ejecutaron sobre copias aisladas en Aurevia Studio Local (`/local/studio`).
- **Hallazgos detectados y corregidos a partir de la inspección:**
  1. El botón `AUREVIA PLAY` en `EventDirectorPage` apuntaba a `/admin/events/:eventId/play` (antiguo Play V1 con Bingo/Ruleta). Ahora abre directamente el módulo oficial unificado **Aurevia Play** dentro del editor del evento, y `/admin/events/:eventId/play*` redirige automáticamente a `/admin/events/:eventId?tab=play`.
  2. El esquema `playV2ConfigSchema` y `createDefaultPlayV2Config` tenían `enabled: true` por defecto, provocando que eventos con `enabled_modules.games === false` mostraran Aurevia Play activo en la invitación y el editor. Ahora el estado inicial por defecto es **`enabled: false`** y respeta `enabled_modules.games === false` tanto en `EventDirectorPage` como en `PublicEventGatePage` y `eventResolver`.
  3. Se eliminó la consulta directa innecesaria a `photo_frames` para visitantes anónimos en `PublicEventGatePage` (ya resuelta desde `published_config`), corrigiendo el `HTTP 403` detectado en red.

---

## 2. Duplicidades Eliminadas y Retiro Comercial de Play V1

1. **Versión oficial única:** **Aurevia Play V2** es la única experiencia interactiva comercial en todo el ecosistema (`01. ¿Cuánto me conoces?`, `02. El gran dilema`, `03. Cuatro momentos`, `04. El mensaje secreto` y `Gran final`).
2. **Retiro del flujo comercial de Play V1:**
   - Retirados del enrutador comercial activo `AdminPlayHubPage`, `AdminPlayActivityPage`, `AdminPlayRankingPage`, `PlayPortalPage` y `EventRankingPage` (Bingo fotográfico, Ruletas, Boletos dorados, Rifas y Cabina DJ antigua).
   - Añadida capa ligera de redirección compatible (`LegacyAdminPlayRedirect` y `LegacyGuestPlayRedirect` en `src/app/router.tsx`) hacia `/admin/events/:eventId?tab=play` y `/play/:slug`, conservando los archivos históricos en disco sin romper referencias antiguas.
3. **Interruptor comercial único (exclusivo del administrador):**
   - Eliminada la casilla duplicada `Juegos` / `Cabina DJ` en `AssistantAndRsvpEditor.tsx`.
   - Sincronización directa entre **`Habilitar Aurevia Play en este evento`** (`config.playV2.enabled`) y `enabled_modules.games` al guardar borrador o publicar en `EventDirectorPage.tsx` y `localEventStore.ts`.
   - El portal del cliente (`Mi celebración`) nunca permite activar ni desactivar Aurevia Play.

---

## 3. Organización Oficial en Aurevia Studio (7 Subsecciones)

En `src/features/play-v2/components/PlayV2StudioPanel.tsx`:

1. **`1. Configuración general`** — Interruptor maestro `Habilitar Aurevia Play en este evento` (desactivado por defecto en nuevas invitaciones), modalidad integrada o independiente, herencia o personalización de identidad visual, Hora Loca, lista de verificación real y elementos pendientes.
2. **`2. Editor de preguntas y juegos`** — Hub y editores individuales de los 4 desafíos oficiales, exigiendo confirmación explícita de respuesta oficial en preguntas nuevas o importadas.
3. **`3. Banco de preguntas`** — Banco curado determinístico para las 6 categorías de celebración e importación CSV/XLSX con validación.
4. **`4. Horarios y desbloqueos`** — Escaleta `00:00`, `00:45`, `01:30`, `02:15`, `Hora loca` y `Gran final` (45 min por defecto), sin auto-iniciar partidas al habilitar el módulo en Studio.
5. **`5. Premios y podio`** — Configuración de 1 a 3 puestos premiados e instrucciones de entrega.
6. **`6. Vista previa`** — Simulación sincronizada en marcos móvil (`390px`) e iPad (`768px`).
7. **`7. Accesos del evento`** — Generación centralizada (`buildEventPlayAccessLinks` en `src/lib/publicLinks.ts`) de enlaces públicos, cliente, consola DJ, TV 16:9 y códigos QR sobre el slug real del evento y la IP LAN activa en desarrollo.

**Protecciones de estado implementadas:**
- **Cuando está desactivado:** Se ocultan las subsecciones `2` a `7`, se suspenden temporizadores y suscripciones (`pausedPolling: true`), se conserva intacto cualquier borrador previo y desaparece todo rastro en invitación, barra inferior, asistente, portal cliente y enlaces públicos.
- **Durante partida en vivo:** Intentar desactivar `Habilitar Aurevia Play en este evento` exige confirmación explícita (`Confirmación de cierre seguro requerida`) antes de cerrar la sesión activa.

---

## 4. Integración con Invitaciones Digitales y Resolución de Eventos

- **Sección integrada (`InvitationPlayV2Section.tsx`, soportada en todas las plantillas incluyendo `XvGlamInvitationView`):**
  - Título: **`Aurevia Play`**
  - Subtítulo: **`Cuatro desafíos. Una celebración. Un campeón.`**
  - Antes del inicio: **`Prepárate para una experiencia especial durante nuestra celebración.`**
  - Botón: **`Entrar a los juegos`** (conservando acreditación `?guest=...&table=...` sin pedir registro doble).
- **Resolución unificada (`src/features/play-v2/eventResolver.ts`):**
  - Resuelve por `slug` público y por `UUID` (para previsualización privada del propietario autenticado), diferenciando explícitamente entre *Evento inexistente*, *Evento aún no disponible*, *Aurevia Play no habilitado*, *Falta de autorización* y *Error de conexión*.

---

## 5. Resultados de Verificación Obligatoria en Navegador Real

| Bloque de Prueba | Escenario Validado | Resultado |
| :--- | :--- | :--- |
| **Evento de referencia (`ANDRES PEREZ`)** | Inspección solo lectura en `/admin/events/71c18615-...`, redirección `/play` legacy, ausencia total de Play en `/e/andres-perez` (0 errores 403) y bloqueo en `/play/andres-perez`. | **PASS** |
| **Prueba A — Invitación SIN Aurevia Play** | Evento nuevo `Camila & Mateo` (`Golden Night`): inicia **Desactivado por defecto**, invitación limpia sin sección ni botones de juegos, RSVP operativo (`Laura Gómez · Mesa 3`), portal cliente sin `Mis juegos`, y `/play/camila-mateo` bloqueado con `Aurevia Play no habilitado`. | **PASS** |
| **Prueba B — Invitación CON Aurevia Play** | Evento nuevo `Lucía & Santiago` (`Royal Sapphire`): activación en Studio con las 7 subsecciones, nueva pregunta (`Santorini`) con validación de respuesta oficial, frase secreta y premio (`Escapada Boutique Santorini`) persistidos tras recarga. | **PASS** |
| **Conservación de borrador (OFF → ON)** | Desactivar y reactivar Aurevia Play antes de iniciar partida conserva intactos las 11 preguntas, 5 dilemas, 4 misiones y 3 premios. | **PASS** |
| **Protección con partida en vivo** | Con sesión activa en `Play Control`, desmarcar el interruptor exige diálogo `Confirmación de cierre seguro requerida`. | **PASS** |
| **Ciclo completo y multipantalla** | Acreditación automática (`Sofía Londoño · Mesa 7`), pantalla de espera previa, sincronización en vivo entre móvil (`390×844`), iPad DJ (`768×1024`) y `Play TV` (`1920×1080`), recarga en vivo sin perder participante, Hora Loca, sorteo de desempate y Podio Oficial. | **PASS** |
| **Aislamiento y red local (LAN)** | Rechazo de token cruzado (`?dj=dj_valeria_alejandro_2027` en `lucia-santiago`), separación estricta de rankings entre eventos y acceso LAN verificado en `http://192.168.80.28:5173/play/lucia-santiago`. | **PASS** |
| **Compilación y consola** | `npm run build` (`tsc --noEmit && vite build`) con `0` errores y `0` errores críticos de consola JS. | **PASS** |
