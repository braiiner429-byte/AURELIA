# AUREVIA — Documento Maestro de Contexto y Continuidad

> **Propósito:** Archivo de traspaso completo para iniciar una nueva conversación enfocada exclusivamente en cambios, operación y mejoras de **AUREVIA**, sin perder historial técnico ni decisiones de arquitectura.

---

## 1. Ubicación y Entorno Técnico
- **Proyecto local:** `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia`
- **Repositorio GitHub:** `https://github.com/braiiner429-byte/AURELIA.git`
- **Rama principal estable (Fases 1–5):** `master`
- **Rama actual completa (Fases 1–7.5 + Showroom):** `feat/phase7-aurevia-signature` (último código verificado y compilado sin errores)
- **Supabase:** Proyecto `aurevia-platform` (`xaqlpbtobdnqpooostfd`, región `us-east-1`, Plan Free)
  - 15 migraciones aplicadas (`20261126000001` a `20261126000015`)
  - Buckets Storage privados: `aurevia-private` (editor/portadas) y `aurevia-memories` (fotos de invitados + miniaturas WebP)
- **Netlify:** Equipo `braiiner-stk` (Plan Free, 300 créditos/mes)
  - **Estable (`master` Fases 1–5):** `https://aurevia-demo-8cr5.netlify.app` (`siteId: 988649e4-b6ec-46ac-aaa4-22120c58b765`)
  - **Vista Previa Completa (Fase 7.5 + Showroom):** `https://aurevia-signature-preview.netlify.app` (`siteId: dbf7c024-7382-4ca1-aa6b-980fa61200ff`)
- **Red Local (iPad / Móvil en Wi-Fi):** `http://192.168.80.28:5173/` (`npm run dev -- --port 5173 --host`)

---

## 2. Módulos y Rutas Implementadas (Fases 1 a 7.5)
- **Sitio Comercial & Legal:** `/` (editorial, 5 productos, paquetes desde BD, cotizador verificado + PDF + WhatsApp), `/privacidad`, `/terminos`.
- **Showroom Editorial (Sesiones aisladas):** `/demo`, `/demo/:demoSlug` (`boda-valeria-alejandro`, `xv-isabella`, `cumpleanos-golden-night`), `/demo/:demoSlug/screen`.
- **Invitación y Experiencia Invitado Real:** `/e/:slug` (opcional `?t=<token>`), `/e/:slug/memories`, `/e/:slug/gallery`, `/e/:slug/messages`, `/e/:slug/play`, `/e/:slug/ranking`, `/e/:slug/dj`, `/e/:slug/dj-live`.
- **Pantalla Gigante & Vinculación:** `/screen`, `/screen/:slug`.
- **Panel Administrativo (`ProtectedRoute` + `noindex`):**
  - `/admin/login`, `/admin`, `/admin/events/new`, `/admin/events/:eventId` (Director: Editor visual, Invitados/RSVP, Mesas, Check-in, Memories & QR, Seguridad, Storage, Versiones)
  - `/admin/events/:eventId/checkin`, `/media`, `/messages`, `/album`, `/printables`
  - `/admin/events/:eventId/play`, `/play/ranking`, `/play/:activityId`
  - `/admin/events/:eventId/live` (Control Center PREVIEW/PROGRAM)
  - `/admin/commercial` (Paquetes, CRM, Pedidos, Pagos manuales, Entitlements, Costos)
  - `/admin/storage` (Storage Manager real con ZIP y eliminación controlada)
  - `/admin/help` (Centro de Ayuda interno)

---

## 3. Documentación y Manuales Disponibles en la Raíz
- `MANUAL_DE_USUARIO.md` y `MANUAL_DE_USUARIO_AUREVIA.pdf` (PDF con índice y capturas reales)
- `ARQUITECTURA_EXPLICADA.md` · `INVENTARIO_DE_DATOS.md` · `STORAGE_MAP.md`
- `BACKUP_AND_RECOVERY.md` · `COSTOS_Y_LIMITES.md` · `INVENTARIO_FUNCIONAL.md`
- `DESIGN_SYSTEM.md` · `SECURITY_AUDIT.md` · `COMMERCIAL_MODEL.md` · `PILOT_EVENT_CHECKLIST.md`
- `PHASE_1_REPORT.md` .. `PHASE_7_5_REPORT.md` y `SESSION_STATUS.md`

---

## 4. Prompt Listo para Copiar en tu Nueva Conversación

```text
Hola. Vamos a trabajar únicamente en cambios, ajustes y funcionamiento de mi proyecto AUREVIA ubicado en:
C:\Users\braiiner\.gemini\antigravity\scratch\aurevia

Antes de responder o modificar algo, lee estos archivos de contexto:
- AUREVIA_HANDOFF.md
- SESSION_STATUS.md
- PHASE_7_5_REPORT.md

Ten en cuenta:
- La rama con todo el desarrollo completo (Fases 1 a 7.5) es feat/phase7-aurevia-signature.
- La rama master estable está en https://aurevia-demo-8cr5.netlify.app y la vista previa Fase 7.5 está en https://aurevia-signature-preview.netlify.app.
- El proyecto Supabase es xaqlpbtobdnqpooostfd (aurevia-platform).
- No borres tablas ni datos existentes, no agregues n8n/IA/pasarelas de pago sin autorización, y mantén las políticas RLS.

Hoy quiero revisar/cambiar lo siguiente:
[ESCRIBE AQUÍ TU CAMBIO O PREGUNTA]
```
