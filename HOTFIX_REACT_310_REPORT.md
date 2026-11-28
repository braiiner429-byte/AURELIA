# HOTFIX P0 — REACT ERROR #310 (`Rendered more hooks than during the previous render`)

**Fecha:** 2026-11-27  
**Prioridad:** P0  
**Sitio afectado:** `https://aurevia-signature-preview.netlify.app/`

## 1. Causa Exacta del Error

Se identificaron **dos violaciones de las Reglas de Hooks de React** (`react-hooks/rules-of-hooks`):

1. **`src/features/public/PublicEventGatePage.tsx` (líneas 175–210 antes del hotfix)**:
   - Los hooks `useQuery` (`galleryQuery`), `useQuery` (`framesQuery`) y `useEffect` (suscripción Realtime a `public.media` y evento `online`) estaban ubicados **después de cuatro retornos condicionales tempranos** (`!isSupabaseConfigured`, `loading`, `!payload`, `payload.require_guest_pin && !payload.access_granted`).
   - Al pasar de `loading = true` a `loading = false` (o tras validar acceso), el componente ejecutaba 3 hooks adicionales respecto al renderizado anterior, disparando **Minified React error #310**.

2. **`src/features/templates/components/UniversalInvitationRenderer.tsx` (líneas 77–92 antes del hotfix)**:
   - El retorno temprano `if (config.templateId === 'xv_glam') return <XvGlamInvitationView ... />` estaba ubicado **antes** de `useState` (`introVisible`, `audioPlaying`, `activeIntegratedSection`, `cameraModalOpen`) y de los dos `useEffect` del renderizador.
   - Al cambiar de plantilla hacia/desde `xv_glam` dentro de Aurevia Studio (`EventVisualEditor`), cambiaba la cantidad de hooks ejecutados entre renderizados.

## 2. Archivos y Líneas Corregidas

- [PublicEventGatePage.tsx](file:///C:/Users/braiiner/.gemini/antigravity/scratch/aurevia/src/features/public/PublicEventGatePage.tsx):
  - Se movieron `galleryQuery`, `framesQuery` y `useEffect` (Realtime + `online`) antes de todos los `return` condicionales (líneas 103–153), controlando su activación mediante `enabled` y guardas internas del `useEffect`.
- [UniversalInvitationRenderer.tsx](file:///C:/Users/braiiner/.gemini/antigravity/scratch/aurevia/src/features/templates/components/UniversalInvitationRenderer.tsx):
  - Se movió el retorno condicional de `isXvGlam` después de todos los `useState` y `useEffect` (líneas 136–150), protegiendo los efectos con `if (isXvGlam) return;`.

## 3. Auditoría Preventiva en Aurevia Studio

- Se inspeccionaron todos los componentes de `src/features/editor/`, `src/features/events/`, `src/features/templates/` y `src/features/photo-live/` (`EventDirectorPage`, `EventVisualEditor`, `EventPrivatePreviewPage`, `PhotoFrameEditor`, `PhotoBoothExperience`, `DemoEventPortalPage`, `CheckInTab`, `TablesManagerTab`).
- No se detectaron otros hooks después de retornos condicionales ni dentro de bloques `if` o ciclos.

## 4. Validación y Despliegue

- `tsc --noEmit && vite build`: ejecutado tras el hotfix con código de salida `0`.
- Publicación consolidada en `aurevia-signature-preview.netlify.app` y verificación en vivo posterior al despliegue.
