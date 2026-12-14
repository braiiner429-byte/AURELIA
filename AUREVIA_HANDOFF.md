# AUREVIA_HANDOFF.md — Coordinación Colaborativa (Antigravity + Codex)

**Fecha:** 2026-12-14  
**Commit base común:** `da70e71` (`Consolidar Aurevia Signature Motion, Motion Lab, diferenciación por plan y auditoría SEO`)

---

## 1. Entornos y Ramas Activas

| Agente | Rama | Directorio | Puerto |
|---|---|---|---|
| **Antigravity (original)** | `feat/aurevia-play-individual` | `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia` | `5174` |
| **Codex (creativo / preview)** | `experiment/codex-signature-motion` | `C:\Users\braiiner\AppData\Local\Temp\aurevia-codex-signature-motion` | `5177` |
| **Aurevia Integrada** | `integration/aurevia-signature` | `C:\Users\braiiner\.gemini\antigravity\scratch\aurevia-integration` | `5178` |

---

## 2. Clasificación de Componentes Integrados

- **REUTILIZAR DESDE CODEX:**
  - `SignatureSceneLayer.tsx`, `signatureScene.css`, `signatureScenePresets.ts`, `signatureStudioCatalog.ts`, `useSignatureMotion.ts` (motor de escenas cinematográficas en Studio y renderizador).
  - `SignatureSceneControls.tsx`, `LocalInvitationDesign.tsx` (controles intuitivos de paletas, encuadre horizontal/vertical, composición fotográfica y movimiento por sección).
  - `CommercialRehearsalPanel.tsx` (ensayo comercial en Studio).
  - Mejoras en `LocalStudioWorkspacePage.tsx`, `localEventStore.ts`, `AdminCommercialPage.tsx`, `EventVisualEditor.tsx`.
- **REUTILIZAR DESDE ANTIGRAVITY:**
  - `LightingEffects.tsx` (`GoldenDust` multicapa con orbes difusos, polvo orgánico y destellos 4-puntas).
  - `AmbientSceneLayer.tsx` (halos cálidos `watercolor_motion`).
  - `EventLocation.tsx` (contraste automático `--ev-bg` en botón Google Maps).
  - `ArtisticThemeShowcasePage.tsx` (`/demo/tema/:themeId` con las 3 variantes de Isabella Restrepo y 8 paletas).
  - `newCategoryTemplates.ts` (`sweet_bloom` enriquecido para Baby Emma).
  - `MotionLabPage.tsx` (`/demo/motion-lab`) y diferenciación estricta de planes (`Invita`, `Recuerda`, `Celebra` en `DemoEventPortalPage.tsx` y `EditorialPlans.tsx`).
- **COMBINAR / MEJORAS DE INTEGRACIÓN APLICADAS:**
  - Enlace bidireccional **CRM ↔ Studio**: botón `CRM Comercial` (`/admin/commercial`) en `LocalStudioWorkspacePage.tsx` y botón `Abrir Aurevia Studio` (`/local/studio`) en `AdminCommercialPage.tsx`.
  - Corrección de cabecera móvil en `LocalStudioWorkspacePage.tsx` (`md:sticky md:top-0` para no tapar el contenido al hacer scroll en `390px`).
  - Corrección de contraste en `AureviaSocialStudioPanel.tsx` (gradiente oscuro `#14261F -> #111815` bajo texto claro).
  - Registro conjunto en `router.tsx` de todas las rutas de Codex (`/local/studio/:eventId`, `/demo/signature-motion/...`) y Antigravity (`/demo/tema/:themeId`, `/demo/motion-lab`).

---

## 3. Persistencia y Modelo de Datos
- **Entorno local aislado:** `localEventStore.ts` persiste eventos, diseño, paletas, encuadre (`heroFocusX/Y`), configuración de `Signature Motion`, secciones, Aurevia Play y Aurevia Social en `localStorage` (`aurevia_play_v2_local_events_v1`), manteniéndose tras recargar y cerrar/reabrir Studio.
- **Producción / Supabase:** Los cambios en `EventVisualEditor.tsx` y `CreativeStudioPanels.tsx` utilizan el mismo esquema `InvitationConfig` (`config.theme`, `config.motion`, `config.sections`, `config.social`, `config.playV2`) sin duplicar tablas ni ejecutar migraciones sobre producción.

---

## 4. Bloqueos / Pendientes Reales
- **Pendiente de aprobación:** No realizar `merge` hacia `feat/aurevia-play-individual` / `master` ni publicar en Netlify hasta validación final del usuario sobre el puerto `5178`.
- **Fotografías definitivas:** Reemplazar fotografías provisionales por las definitivas del cliente cuando se entreguen.
- **Próxima acción concreta:** Validar flujo completo CRM → Studio → persistencia tras recarga → vista previa móvil/escritorio en `http://localhost:5178/` y revisar con el usuario antes de consolidar en la rama principal.
