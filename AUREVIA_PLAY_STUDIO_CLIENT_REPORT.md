# AUREVIA PLAY V2 — STUDIO, GAME EDITOR & CLIENT EXPERIENCE REPORT

**Fecha:** 2026-11-28  
**Rama local activa:** `feat/aurevia-play-v2` (100 % local — **NO** publicado en Netlify, **NO** fusionado a `master`, **NO** aplicado a Supabase de producción)  
**Punto de recuperación previo:** etiqueta Git `backup-play-v2-pre-studio-client`

---

## 1. Estado Original

Antes de esta fase, Aurevia contaba con:
- El motor local y la interfaz *Signature Experience* de **Aurevia Play V2** operando sobre rutas de demostración (`/demo/play`, `/demo/play/control`, `/demo/play/tv`).
- Un panel básico en `PlayV2StudioPanel.tsx` dentro de Aurevia Studio que permitía ajustar parámetros superficiales (frase secreta, premios e intervalo), pero carecía de editor completo de preguntas y respuestas, banco por celebración, importación masiva, validación real de preparación, portal privado del cliente, modalidad independiente, centro de entrega comercial y rutas reales por evento con control de acceso por rol.

---

## 2. Componentes Reutilizados (Cero Duplicación de Motores)

- **Motor y vistas reales de juegos:** `playV2LocalEngine.ts`, `usePlayV2LocalSession.ts`, `PlayV2GameViews.tsx` (`PlayV2TriviaGame`, `PlayV2DilemmaGame`, `PlayV2FourMomentsGame`, `PlayV2SecretMessageGame`, `PlayV2PodiumDisplay`) reutilizados directamente tanto en el evento en vivo como en las vistas previas aisladas del editor (`Probar esta pregunta`, `Probar este dilema`, `Ordenar palabras`, `Revelación cinematográfica` y `Simulación de empate`).
- **Cabina fotográfica y collage:** `PhotoBoothExperience.tsx` (Photo Live / Memories) y `collageGenerator.ts` (`1080 × 1080` y `1080 × 1920`).
- **Importación tabular y códigos QR:** biblioteca `xlsx` existente (mismo patrón de `excelCsv.ts`) y generador `qrcode` existente en el proyecto, sin añadir dependencias nuevas.
- **Identidad visual y plantillas:** `UNIVERSAL_STYLE_PRESETS` (18 estilos de Studio), `themeAdapter.ts` y `UniversalInvitationRenderer.tsx`.
- **Autenticación y roles:** `AuthContext.tsx` (`isAdminAuthorized` para `organizer` / `superadmin`, diferenciando sesiones autenticadas reales de sesiones anónimas de invitados).

---

## 3. Editor Compartido Implementado

Se reorganizó `PlayV2StudioPanel.tsx` junto con tres módulos especializados en `src/features/play-v2/components/editor/`:
1. **`PlayEditorGamesHubAndEditors.tsx`**:
   - Hub editorial de las 5 experiencias (`01. ¿Cuánto me conoces?`, `02. El gran dilema`, `03. Cuatro momentos`, `04. El mensaje secreto`, `05. Gran final`) con estado real, conteo e indicadores de pendientes.
   - **Trivia (`01`)**: lista numerada, alta de preguntas en estado pendiente (`correctConfirmed: false`, sin preseleccionar automáticamente la opción A como confirmada), edición de enunciado y opciones A–D, selector circular con borde verde + icono de confirmación + etiqueta explícita `Respuesta oficial`, reordenamiento, duplicación, eliminación, tiempos generales (`20s` / `30s` final ×2), reglas de puntuación inmutables y sandbox real `Probar esta pregunta`.
   - **El gran dilema (`02`)**: lista numerada, opciones A y B con carga opcional de fotografías enfrentadas, respuesta oficial predefinida (nunca por mayoría), explicación opcional, tiempos (`15s`, `500 pts`) y sandbox real `Probar este dilema` con porcentajes claramente identificados como datos simulados de demostración.
   - **Cuatro momentos (`03`)**: personalización de las 4 misiones (título, descripción, instrucciones, icono y marco de Photo Live), bloqueo de la 4.ª misión hasta Hora Loca o momento equivalente configurable, y previsualizador real de collage (`1080 × 1080` y `1080 × 1920`).
   - **El mensaje secreto (`04`)**: frase de agradecimiento con contador vivo de palabras (recomendación 5–10 palabras y soporte de palabras repetidas), firma, monograma, estilo de sobre y dos vistas previas reales (*Ordenar palabras* y *Revelación cinematográfica*).
   - **Premios y Gran Final (`05`)**: configuración de 1 a 3 posiciones premiadas, instrucciones de reclamo, bloque permanente de reglas oficiales de elegibilidad (4/4 juegos) y desempate, más simulación de ceremonia de empate con participantes ficticios identificados.
2. **`PlayEditorBankAndImport.tsx`**:
   - **Banco reutilizable determinístico** (sin IA ni servicios externos) clasificado en las **6 categorías oficiales** (*Bodas, XV Años, Cumpleaños, Baby Shower, Graduaciones, Corporativos*) y 5 temáticas, separado entre Trivia y Dilemas, con búsqueda, selección múltiple, prevención de duplicados, creación de plantillas propias reutilizables e inserción en estado pendiente.
   - **Importación masiva** mediante archivos `.csv`, `.xlsx` o texto pegado directo, con plantillas descargables y tabla interactiva de validación previa a guardar (válidas, pendientes de respuesta, incompletas, duplicadas o con respuesta inválida) editable en línea.
3. **`PlayEditorDeliveryAndSchedule.tsx` y `playV2Validator.ts`**:
   - Navegación interna de **8 subsecciones** en escritorio (barra lateral) y adaptable en móvil/iPad.
   - Validador automático real (`validatePlayV2Configuration`) con porcentaje genuino, lista de verificación de 7 puntos, mensajes accionables concretos (`Resolver ahora`), advertencia `beforeunload` ante cambios sin guardar y estados (`Borrador`, `Pendiente de revisión`, `Preparado`, `En celebración`, `Finalizado`).
   - Línea temporal visual (`00:00`, `+45m`, `+90m`, `+135m`, `Hora Loca`, `Gran Final`) y controles sincronizados.

---

## 4. Portal Privado del Cliente («Mi celebración»)

Implementado en `src/features/play-v2/pages/ClientCelebrationPortalPage.tsx` (`/mi-celebracion/:eventSlug?k=<clientToken>`):
- **Estética diferenciada *Quiet Luxury*:** paleta cálida editorial (`#FAF8F3`, `#EDE5D8`, `#193B32`, `#B99A61`), sin apariencia administrativa ni acceso global a Aurevia Studio.
- **Módulos según contratación:** muestra únicamente las experiencias incluidas en el evento (*Mis juegos*, *Mi invitación*, *Mis invitados*, *Mis recuerdos*, *Control de la fiesta*, *Pantalla gigante*, *Mis códigos QR*), ocultando *Mi invitación* y *Mis invitados* en eventos independientes.
- **Editor compartido en `mode="client"`:** reutiliza exactamente `PlayV2StudioPanel` con lenguaje cercano (*«Escribe una pregunta sobre los protagonistas de la celebración»*, *«Marca la respuesta correcta»*), ocultando tiempos técnicos, reglas globales y tokens administrativos.
- **Flujo de revisión con Studio:** si el evento ya estaba aprobado (`Preparado`) y el cliente modifica contenido competitivo o pulsa `Enviar para revisión`, pasa automáticamente a `Pendiente de revisión` hasta que Studio pulse `Aprobar cambios del cliente`.

---

## 5. Integración con Invitaciones y Modalidad Independiente

- **Integración en invitaciones digitales (`InvitationPlayV2Section.tsx` + `UniversalInvitationRenderer.tsx`):** hereda colores, tipografía y monograma de la plantilla activa, presenta *«Cuatro desafíos. Una celebración. Un campeón.»* con el botón *«Entrar a los juegos»*, adapta su contenido automáticamente **Antes**, **Durante** y **Después** del evento, y transfiere el nombre/mesa del invitado autorizado sin pedir doble registro.
- **Modalidad Independiente (`LocalStudioWorkspacePage.tsx` + `localEventStore.ts`):** permite crear y operar celebraciones exclusivamente de Aurevia Play sin invitación digital (`standaloneMode: true`), reutilizando el mismo motor, editor, QR, Play Control y Play TV.

---

## 6. Accesos, Códigos QR y Entrega Comercial

Integrado tanto en la subsección `8. Accesos y entrega` como en la pestaña superior `Entrega del evento` de Studio (`EventDirectorPage.tsx` y `LocalStudioWorkspacePage.tsx`):
- Diferenciación explícita entre **Enlaces Públicos** (Invitación y Aurevia Play con descarga de QR PNG en alta resolución), **Enlace Privado del Cliente** (`Mi celebración`), **Accesos Operativos** (`Play Control` para DJ y `Play TV` 16:9) y demostraciones comerciales (`/demo/play`).
- Rotación y revocación individual de tokens (`clientToken`, `djToken`, `tvToken`) y bloqueo opcional de edición del cliente.
- Mensajes comerciales dinámicos listos para copiar manualmente a WhatsApp para **Entrega al cliente** y **Entrega al DJ**.

---

## 7. Seguridad y Protección de Respuestas

- **Proyección pública blindada (`projectPublicPlayConfig`):** en las vistas de invitado (`/play/:eventSlug`) y pantalla gigante (`/play/:eventSlug/tv`), las opciones correctas de Trivia y Dilemas no revelados se enmascaran, los tokens administrativos se eliminan y `secretMessage.phrase` se envía vacío (`""`) entregando únicamente `scrambledTokens` hasta que la carta es revelada oficialmente.
- **Verificación estricta por rol y evento:** `/mi-celebracion/:eventSlug`, `/play/:eventSlug/control` y `/play/:eventSlug/tv` verifican coincidencia exacta del token de ese evento (`?k=`, `?dj=`, `?tv=`) o sesión administrativa real (`isAdminAuthorized`), rechazando sesiones anónimas de invitados y tokens de otros eventos.
- **Bloqueo competitivo en vivo:** mientras la partida está en estado `running` o `paused`, Studio y `Mi celebración` congelan preguntas, respuestas oficiales, tiempos competitivos y puntuaciones, e impiden iniciar una partida si existen errores críticos de validación.
- **Desempate criptográfico único:** `window.crypto.getRandomValues` persistido de forma inmutable por posición de podio, deshabilitando re-sorteos.

---

## 8. Pruebas Realizadas (Recorrido de 27 Pasos + 2 Iteraciones)

1. **Compilación y tipado estricto:** `npm run build` (`tsc --noEmit && vite build`) superado con **0 errores**.
2. **Recorrido funcional de 27 pasos en navegador real** sobre el evento aislado **`Valeria & Alejandro` (`Romantic Ivory`)**:
   - Apertura en Studio → banco de bodas → alta pendiente → edición de 4 opciones y respuesta oficial → validación CSV con detección de errores → configuración y pruebas reales de los 4 juegos y premios → guardado y persistencia tras recarga → confirmación `Preparado · 100%` → acceso cliente `Mi celebración` → edición y paso a `Pendiente de revisión` → aprobación en Studio → generación de QR reales → acceso desde invitación digital como `Mariana López (Mesa 4)` → inicio en `Play Control` → verificación de bloqueo competitivo en Studio → sincronización en `Play TV` → activación de Hora Loca → revelación de Carta Solemne → simulación de empate → sorteo criptográfico único → coincidencia exacta del Podio Oficial en móvil y TV.
3. **Segunda iteración de pulido verificada en 5 resoluciones (`360×800`, `390×844`, `768×1024`, `1440×900`, `1920×1080`):**
   - Verificado bloqueo efectivo ante `?k=token_invalido`, `?dj=invalido` y `?tv=invalido`.
   - Verificada creación de evento en Modalidad Independiente (`Cumbre Ejecutiva Aurevia`) sin invitación pública.
   - Verificada ausencia total de scroll horizontal en `360px` y `390px`, textos localizados al español y alto contraste marfil/dorado en el Podio Oficial móvil (`0` errores de consola).

---

## 9. Limitaciones Actuales y Migraciones Locales

- **Persistencia local aislada:** para cumplir estrictamente la restricción de no tocar Supabase de producción ni eventos reales de clientes, el almacén multi-evento de prueba y el motor en vivo operan localmente mediante `localStorage` + `BroadcastChannel` (`localEventStore.ts` y `playV2LocalEngine.ts`).
- **Migración SQL local de referencia (no ejecutada en remoto):** `supabase/local_only/20261128000019_aurevia_play_v2.sql` documenta las tablas `play_v2_sessions`, `play_v2_access_tokens`, `play_v2_participants`, `play_v2_submissions`, `play_v2_photo_missions`, `play_v2_tiebreaks`, políticas RLS por `is_event_owner(event_id)` y el trigger `prevent_play_v2_competitive_edit_while_live` que congela `authoritative_config` durante partidas activas.

---

## 10. Rutas Reales de Prueba Local (`http://localhost:5173`)

- **Aurevia Studio (evento aislado `Valeria & Alejandro` + creación independiente):**  
  `http://localhost:5173/local/studio/local-valeria-alejandro`
- **Invitación digital integrada (`Romantic Ivory`):**  
  `http://localhost:5173/local/invitacion/valeria-alejandro`
- **Portal privado del cliente («Mi celebración»):**  
  `http://localhost:5173/mi-celebracion/valeria-alejandro?k=cl_valeria_alejandro_2027`
- **Aurevia Play (experiencia pública de invitados):**  
  `http://localhost:5173/play/valeria-alejandro`
- **Play Control (consola autorizada DJ / iPad):**  
  `http://localhost:5173/play/valeria-alejandro/control?dj=dj_valeria_alejandro_2027`
- **Play TV (pantalla gigante 16:9 vinculada):**  
  `http://localhost:5173/play/valeria-alejandro/tv?tv=tv_valeria_alejandro_2027`

---

## 11. Próximo Paso Recomendado

Cuando autorices pasar a integración de base de datos en un entorno de staging/producción:
1. Revisar y aplicar la migración `supabase/local_only/20261128000019_aurevia_play_v2.sql` junto con las funciones RPC `SECURITY DEFINER` de proyección pública, envío idempotente de respuestas y sorteo criptográfico en PostgreSQL.
2. Conectar el adaptador de `usePlayV2LocalSession` a Supabase Realtime conservando intactas las cinco interfaces ya validadas.
