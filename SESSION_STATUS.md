# SESSION STATUS — 2026-11-28

- **Rama activa:** `feat/aurevia-play-v2` (desarrollo exclusivamente local — NO publicado en Netlify, NO fusionado a `master`).
- **Punto de recuperación previo al rediseño:** Tag `backup-play-v2-pre-signature` (sobre commit `544f09d`).
- **Producción actual (intacta, Fase A):** `https://aurevia-signature-preview.netlify.app/` (Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Supabase remoto (`xaqlpbtobdnqpooostfd`):** Intacto en migraciones `001`–`018`; ninguna migración de Play V2 ejecutada en producción.
- **Fase completada hoy:** **Aurevia Play V2 — Signature Experience Redesign**:
  - Sistema de diseño *Signature* (`themeAdapter.ts`, `SignaturePrimitives.tsx`, tokens de animación en `index.css`) con herencia automática de todas las plantillas de Aurevia Studio (*Royal Emerald*, *Romantic Ivory / Luxury Classic*, *Golden Night*, *Executive Black*, *Sweet Bloom*, *Golden Achievement*, etc.).
  - Portada cinematográfica con intro breve omitible, registro editorial sin fricción, *Experience Hub* jerárquico y navegación inferior vectorial con áreas seguras móviles.
  - Rediseño artístico independiente de los 4 juegos (*¿Cuánto me conoces?*, *El gran dilema*, *Cuatro momentos* + collage `1080×1080` y `1080×1920`, y *El mensaje secreto* con apertura solemne de carta).
  - Ceremonia *Signature Podium* (`3° → 2° → 1°`) con desempate criptográfico sincronizado entre Invitado, Control y Pantalla Gigante.
  - **Play TV 16:9 Broadcast (`/demo/play/tv`)** con código QR real escaneable (`qrcode`), composiciones 16:9 de un único punto focal y recuperación automática de estado.
  - **Play Control (`/demo/play/control`)** rediseñado como cabina profesional *Preview / Program* para iPad y escritorio, con confirmaciones de seguridad y cajón aislado de simulación acelerada.
  - Integración en **Aurevia Studio** (`EventVisualEditor.tsx` → pestaña `Aurevia Play`).
- **Build y Typecheck:** `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Servidor local LAN activo (`0.0.0.0:5173`):**
  - PC: `http://localhost:5173/demo/play`, `/demo/play/control`, `/demo/play/tv`
  - Red local (iPad / Celular): `http://192.168.80.28:5173/demo/play`, `/demo/play/control`, `/demo/play/tv`
