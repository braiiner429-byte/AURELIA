# AUREVIA — Reporte de Verificación de Fase 3 (`PHASE_3_REPORT.md`)

**Fecha de ejecución:** 2026-11-26  
**Proyecto Supabase:** `aurevia-platform` (`xaqlpbtobdnqpooostfd`)  
**Respaldo previo a Fase 3:** Commit `b555964` · Tag `phase2-verified-backup`

---

## 1. Resumen Ejecutivo

Se implementó y verificó de extremo a extremo la **Fase 3 de AUREVIA** manteniendo una única aplicación React + TypeScript + Vite y una sola base PostgreSQL multi-evento en Supabase con aislamiento estricto por `event_id` y `owner_id`. Todas las funcionalidades solicitadas operan contra datos reales en Supabase (sin integraciones simuladas, sin WhatsApp Business API, sin n8n, sin IA ni pasarelas de pago).

---

## 2. Esquema SQL, Migraciones y Seguridad Aplicadas

### Migraciones ejecutadas en `aurevia-platform`
1. `supabase/migrations/20261126000007_phase3_guests_rsvp_tables_checkin.sql`
   - Columnas añadidas en `public.events`: `rsvp_deadline`, `table_welcome_note`.
   - Tablas creadas con RLS habilitado y privilegios `anon` revocados:
     - `invitation_groups`, `guests` (con trigger `normalize_guest_name_trigger`), `invitation_tokens` (tokens opacos con hash SHA-256), `rsvp_responses`, `event_tables`, `table_assignments`, `check_ins`, `check_in_audit_logs` y `guest_token_attempts`.
   - RPCs `SECURITY DEFINER` transaccionales:
     - `generate_group_invitation_token` / `revoke_group_invitation_token`
     - `get_guest_invitation_by_token` / `submit_guest_rsvp`
     - `assign_guest_to_table` (bloqueo `FOR UPDATE` contra sobreasignación)
     - `perform_guest_check_in` / `revert_guest_check_in` / `resolve_check_in_by_token`
2. `supabase/migrations/20261126000008_phase3_fix_token_rate_limit.sql`
   - Corrección detectada durante las pruebas reales: en PostgreSQL, `RAISE EXCEPTION` revierte los `INSERT` ejecutados en la misma invocación; se ajustó `get_guest_invitation_by_token` para registrar el intento fallido en `guest_token_attempts` y retornar `{ "ok": false, "error": "..." }` antes de alcanzar el umbral de 15 intentos cada 5 minutos (momento en que bloquea con `RAISE EXCEPTION`).

---

## 3. Archivos Creados / Modificados en Fase 3

- **Tipos y Esquemas Zod:** `src/types/rsvp.types.ts`, `src/types/event.types.ts`, `src/types/database.types.ts`
- **Invitados e Importación/Exportación (`src/features/guests/`):**
  - `api/guestsApi.ts`, `utils/excelCsv.ts`
  - `components/{GuestsManagerTab,GroupFormModal,ImportGuestsModal}.tsx`
- **Mesas (`src/features/tables/`):**
  - `api/tablesApi.ts`, `components/TablesManagerTab.tsx`
- **Check-in Digital (`src/features/checkin/`):**
  - `api/checkinApi.ts`, `components/CheckInTab.tsx`, `pages/ReceptionCheckInPage.tsx`
- **Plantillas, Director y Rutas:**
  - `src/features/templates/components/{EventRSVP,UniversalInvitationRenderer}.tsx`
  - `src/features/events/components/EventQrModal.tsx`
  - `src/features/events/pages/EventDirectorPage.tsx`
  - `src/features/public/PublicEventGatePage.tsx`
  - `src/app/router.tsx`
- **Dependencias añadidas:** `xlsx`, `jsqr`

---

## 4. Pruebas Reales Ejecutadas y Resultados

### A. Verificación RLS, Rate Limit y Validaciones de Servidor (contra Supabase remoto)
| Prueba | Resultado Real Observado |
| :--- | :--- |
| Lectura directa REST con rol `anon` en las 9 tablas Fase 3 | **PASS** — HTTP `401` en las 9 tablas (`invitation_groups`, `guests`, `invitation_tokens`, `rsvp_responses`, `event_tables`, `table_assignments`, `check_ins`, `check_in_audit_logs`, `guest_token_attempts`). |
| Lectura directa REST autenticado como invitado anónimo | **PASS** — `0` filas devueltas en tablas de evento y HTTP `403` en `guest_token_attempts`. |
| Invocación de las 6 RPCs administrativas desde sesión de invitado | **PASS** — Bloqueadas con HTTP `400` (`No autorizado...`). |
| Rate limiting por tokens inválidos consecutivos | **PASS** — Bloqueo automático activado en el intento #16 con HTTP `400` (`Demasiados intentos inválidos. Intenta nuevamente en unos minutos.`). |
| Validaciones de servidor en `submit_guest_rsvp` (token real `Familia Morales Test`) | **PASS** — Rechazó con HTTP `400` tanto el envío sin consentimiento de datos, como exceder el cupo autorizado (`> 3` cupos), como un UUID ajeno al grupo. |

### B. Verificación End-to-End en Navegador (`http://localhost:5173/`)
- **Plantillas Fase 2:** Verificadas las 3 plantillas (`/e/test-p2-luxury-classic`, `/e/test-p2-royal-emerald`, `/e/test-p2-golden-night`) tras activar RSVP en Luxury Classic, sin errores de red ni consola.
- **Invitados & CSV/XLSX:** Creado manualmente `Familia Morales Test` (`is_test_data=true`, cupo 3), importado `invitados_test_p3.csv` detectando 2 filas válidas y bloqueando 1 fila duplicada en vista previa, verificado enlace preconfigurado `https://wa.me/...`, modal QR individual, configuración de fecha límite + nota de bienvenida, y descarga real de exportación CSV y XLSX.
- **Mesas & Sobre-cupo:** Creadas `Mesa #1 Mesa VIP Test` (capacidad 2, alcanzó `2/2` y etiqueta `Mesa llena` deshabilitando nuevas asignaciones a esa mesa) y `Mesa #2 Mesa Amigos` (capacidad 4).
- **Aislamiento Multi-Evento:** Verificado en Evento 2 (`[TEST] XV Royal Emerald`, `879e61dc-3731-4256-8b47-d45bd0d617bd`) que mostraba `0` grupos antes de crear `Invitado XV Aislado Test`.
- **Flujo Invitado (`?t=`), Buscador Privado de Mesas y Revocación:**
  - En `?t=URL_TOKEN_1`, el invitado vio únicamente `Familia Morales Test` y `Mesa #1`; envió confirmación parcial (Andrea + acompañante nuevo `Elena Morales Test` dentro del cupo 3, sin gluten, mensaje y consentimiento), verificándose persistencia tras recarga y pase QR generado.
  - Con más de 2 integrantes, el filtro privado ocultó integrantes ajenos (`Sofia Gomez`) mostrando la nota de privacidad del grupo. (Nota menor: el campo de búsqueda local de integrantes dentro de la tarjeta privada de mesa se muestra cuando el grupo tiene más de 2 integrantes).
  - Al regenerar el token (`URL_TOKEN_2`), `URL_TOKEN_1` fue rechazado (`Este enlace de invitación fue revocado o no es válido.`) y `URL_TOKEN_2` conservó el RSVP intacto.
- **Recepción y Check-in (`/admin/events/:eventId/checkin`):** Validación por token, ingreso QR sin duplicados (`Ya ingresó`), reversión con motivo obligatorio (`Prueba auditoria puerta`), reingreso manual y trazabilidad completa (`Ingreso`, `Reversión`, `Reingreso`) en `Bitácora de auditoría`.

---

## 5. Instrucciones de Uso Rápido (Fase 3)

1. Ingresa al Director del evento (`/admin/events/:eventId`) -> pestaña **Invitados & RSVP** para registrar grupos manualmente o importar planillas CSV/XLSX, configurar `rsvp_deadline` / nota de bienvenida y generar enlaces privados `?t=...`, códigos QR o mensajes de WhatsApp.
2. Usa la pestaña **Mesas** para crear mesas con cupo máximo y ubicar invitados confirmados o pendientes.
3. El día del evento, abre **Check-in / Recepción** (o la consola dedicada `/admin/events/:eventId/checkin`) para validar pases QR con cámara o pegando la URL/token, registrar ingresos y auditar reversiones.
