# AUREVIA — Flujo de Desarrollo, Pruebas Locales y Control de Créditos

Este documento define las reglas permanentes de desarrollo para **AUREVIA** utilizando **Netlify Personal**, desarrollo local, pruebas en red LAN (computador, celular e iPad), respaldo en **GitHub** y **Supabase** como backend.

---

## 1. Reglas Permanentes de Trabajo

1. **Desarrollo local primero:** Realizar todas las modificaciones, pruebas funcionales y validaciones visuales inicialmente en el entorno local (`npm run dev:lan` o `npm run build && npm run preview:lan`).
2. **Pruebas locales en celular e iPad:** Utilizar la red local (Wi-Fi / LAN) sin consumir créditos de Netlify.
3. **Control estricto de publicaciones:**
   - **Prohibido** ejecutar automáticamente `netlify deploy --prod`.
   - **Prohibido** publicar cada modificación individual en Netlify.
   - **Obligatorio** solicitar autorización explícita del propietario antes de publicar en producción.
4. **Ramas en GitHub y Versiones Estables:**
   - Guardar los avances en GitHub mediante ramas de desarrollo (ej. `feat/aurevia-photo-live`, `feat/...`).
   - Agrupar las modificaciones validadas en una sola versión estable (ej. tag `v2.0-estable`) antes de solicitar despliegue.
   - Utilizar **Deploy Previews** y **Branch Deploys** en Netlify Personal únicamente para revisiones puntuales en internet de versiones agrupadas.
5. **Aislamiento de datos de prueba:** Mantener los entornos y datos de demostración (`/demo/*`, `/boda`, `/xv`, `/cumpleanos`) completamente separados de los eventos reales de clientes en Supabase (`is_test_data` y sesiones locales `sessionStorage` / `BroadcastChannel`).
6. **Sin redeploy por nuevas invitaciones:** Crear o editar invitaciones desde el panel administrativo (`/admin`) guarda la configuración y archivos en **Supabase**; las rutas públicas dinámicas (`/:slug`, `/e/:slug`) cargan en tiempo real sin necesidad de recompilar ni redesplegar Netlify.
7. **Optimización y límites:** Optimizar fotografías, música, animaciones y solicitudes; mantener **Supabase** para base de datos y almacenamiento privado; conservar enlaces, plantillas y funcionalidades existentes.
8. **Cero gastos no autorizados:** No contratar servicios adicionales ni activar recargas automáticas. No eliminar los sitios publicados existentes.

---

## 2. Cómo Probar en Computador, Celular e iPad (Red Local)

La configuración en `vite.config.ts` y `package.json` ya expone los puertos en toda la red local (`host: true` / `--host 0.0.0.0`):

- **Modo desarrollo en vivo:**
  ```bash
  npm run dev:lan
  ```
  Abrir desde cualquier dispositivo en la misma red Wi-Fi:
  - Computador: `http://localhost:5173`
  - Celular / iPad: `http://192.168.80.28:5173` *(si cambia la IP del PC, consultar con `ipconfig`)*

- **Modo compilado de producción local:**
  ```bash
  npm run build && npm run preview:lan
  ```
  Abrir desde celular / iPad: `http://192.168.80.28:4173`

> **Nota técnica importante sobre Cámara y Micrófono en LAN:** Los navegadores móviles (iOS Safari y Android Chrome) exigen contexto seguro (`https://` o `localhost`) para `getUserMedia` (Photo Live y Voice Memories). En `http://192.168.80.28:*` se pueden probar libremente todas las invitaciones, diseños, RSVP, galería, mesas, juegos, DJ, pantalla gigante y selector de estilos; para probar cámara/micrófono en vivo en móvil se requiere túnel HTTPS local o revisión en Deploy Preview cuando esté autorizado.

---

## 3. Cambios Locales Listos y Pendientes de Publicación en Netlify

El último deploy publicado en `https://aurevia-signature-preview.netlify.app/` corresponde al commit `b53392a` (`deployId: 6b09c2d4c6b8a6bad8957dc0`).  
Los siguientes commits locales en `feat/aurevia-photo-live` (agrupados en el tag `v2.0-estable`) están listos y **esperan autorización** para publicarse:

1. `ff20bfc` — Corrección de rutas de imágenes de portada en `commercialCatalog.ts` (`/images/editorial/demo-*.jpg`) y visibilidad inmediata de tarjetas en `DemoHubPage.tsx` (`/experiencias`).
2. `3f2b507` — Configuración LAN en `vite.config.ts` y `package.json` (`dev:lan` y `preview:lan`) para pruebas en celular e iPad.
3. `09f7859` — `DEVELOPMENT_WORKFLOW.md` y reglas permanentes en `.gemini/rules/aurevia-workflow.md`.
4. Commit de auditoría — `AUREVIA_MASTER_STATUS.md`, `SESSION_STATUS.md` y enlaces en `README.md`.
