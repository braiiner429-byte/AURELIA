# AUREVIA — Informe de Ejecución Fase 6: AUREVIA LIVE

> **Estado:** Completada y Verificada en rama `feat/phase6-aurevia-live`  
> **Fecha:** 26 de Noviembre de 2026  
> **Proyecto Supabase:** `aurevia-platform` (`xaqlpbtobdnqpooostfd`)  

---

## 1. Arquitectura Implementada (Control Center & Pantalla Gigante)

- **Migraciones aplicadas (`013` y `014`):**
  - `live_scenes`: Biblioteca de 15 tipos de escenas (`welcome`, `photo_slideshow`, `photo_mosaic`, `trivia`, `leaderboard`, `raffle`, `winner`, `countdown`, `guest_messages`, `dj_poll`, `qr_display`, `announcement`, `media`, `black_screen`, `closing`).
  - `live_program_state`: Estado maestro con separación estricta entre **PREVIEW** y **PROGRAM**, `revision` incremental contra eventos obsoletos, `is_black_screen`, `is_rehearsal_mode`, `audio_muted` y temporizadores de servidor (`active_timer_ends_at`).
  - `display_devices` y `display_pairing_tokens`: Vinculación segura por código temporal de 6 caracteres (caducidad 10 min, límite de 5 intentos y revocación inmediata).
  - `live_timelines` y `live_timeline_items`: Programador con modos `MANUAL` y `AUTOMÁTICO`.
  - `live_commands` y `live_audit_logs`: Comunicación DJ/Animador → Director y bitácora de auditoría.

---

## 2. Módulos y Rutas Implementadas

- **Control Center (`AdminLiveControlCenterPage.tsx` — `/admin/events/:eventId/live`):**
  - Interfaz oscura para salón/iPad con doble monitor **PREVIEW** vs **PROGRAM**, biblioteca de 13 escenas preconfiguradas, creador rápido de anuncios, botón de **Pantalla Negra** y **Volver a Bienvenida**, controles de temporizador (**Hora Loca**), modo ensayo, vinculación de pantallas, programador y avisos del DJ.
- **Pantalla Gigante (`BigScreenPage.tsx` — `/screen/:slug` y `ScreenPairingPage.tsx` — `/screen`):**
  - Vista sin navegación administrativa optimizada para 1080p/4K/LED con modo pantalla completa estándar, control de silencio, márgenes seguros, precarga selectiva de fotos aprobadas (máx. 30 recientes) y mensajes aprobados (máx. 20).
- **Motor Universal de Escenas (`SceneRenderer.tsx`):**
  - Reutilizado tanto en los monitores PREVIEW/PROGRAM del Control Center como en la Pantalla Gigante pública, integrando AUREVIA Memories, AUREVIA PLAY y códigos QR de alta visibilidad.
- **Panel Auxiliar DJ / Animador (`DjAuxiliaryPanelPage.tsx` — `/e/:slug/dj-live`):**
  - Vista de coordinación con permisos limitados para consultar la escena en vivo y enviar avisos o solicitudes de escena al Director sin acceso al administrador principal.

---

## 3. Resultados de Pruebas (Verificados)

- **Compilación (`tsc --noEmit && vite build`):** Exitosa (`✓ 2227 modules transformed`, 0 errores).
- **Seguridad y Aislamiento (`phase6_e2e_verify.mjs`):**
  - `draftScreenBlocked: true`, `directProgramTamperBlocked: true`, `directSceneInsertBlocked: true`, `invalidPairingSecretRejected: true`.
  - `bigScreenLoaded: true`, `onlyApprovedPhotos: true`, `onlyApprovedMessages: true`, `pairingCodeGenerated: true`, `pairingPendingVerified: true`, `djCommandSent: true`.
- **Navegador en vivo (`http://localhost:5173`, `1280×720`):**
  - `/screen`, `/screen/test-boda-valeria-alejandro`, `/e/test-boda-valeria-alejandro/dj-live` y `/admin/events/fffc51b1-2010-47e4-afe5-0ea4de519532/live` verificados con **0 errores de consola** y **0 peticiones HTTP >= 400**, confirmando recepción en vivo de avisos del DJ en el Control Center.

---

## 4. Limitaciones Reales Documentadas

1. **Programador en Modo AUTOMÁTICO:** Al no utilizar n8n ni un worker externo en esta fase, las transiciones automáticas dependen de que la sesión del Director permanezca abierta y conectada en el navegador; si el Director cierra la pestaña o pierde conexión, la automatización se pausa hasta su reconexión.
2. **Contingencia ante fallos de internet:** Si una pantalla pierde internet temporalmente, conserva la última escena segura en memoria y se resincroniza al volver la conexión; no existe operación 100% offline independiente de Supabase.
3. **Audio opcional en navegador:** Los navegadores modernos requieren una interacción previa del usuario en la pestaña de la pantalla para permitir reproducción sonora; se incluye botón de silencio inmediato.
