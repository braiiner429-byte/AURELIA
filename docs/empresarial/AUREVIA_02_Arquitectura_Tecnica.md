# AUREVIA EVENTOS — ARQUITECTURA TECNOLÓGICA, BASE DE DATOS Y SEGURIDAD

**Documento 02 de 04 · Anexo Técnico de Ingeniería e Infraestructura**  
**Fecha de auditoría:** 16 de diciembre de 2026  
**Repositorio auditado:** `integration/aurevia-signature` (commit `6d3b459`)  
**Producción verificada:** `https://aureviaeventos.netlify.app` (deploy `6b206d0eda09cb17f91a39e5`)

---

## Índice

1. Arquitectura tecnológica real y pila de software
2. Flujo de comunicación extremo a extremo
3. Auditoría de base de datos Supabase (71 tablas, 37 migraciones, RLS y Realtime)
4. Almacenamiento de archivos, Edge Functions y control de versiones
5. Seguridad, privacidad y continuidad del negocio
6. Debilidades reales identificadas y recomendaciones priorizadas

---

## 1. Arquitectura tecnológica real y pila de software

La plataforma está construida como una **Aplicación de Página Única (SPA)** moderna con compilación estática distribuida por CDN global (Netlify), una función de borde para metadatos sociales (`og-meta`) y un backend gestionado en **Supabase** (PostgreSQL 17, Auth, Storage y Realtime).

### 1.1 Inventario tecnológico verificado en `package.json` y configuración

| Capa | Tecnología real | Versión verificada | Propósito dentro de Aurevia |
| --- | --- | --- | --- |
| **Framework Frontend** | React + React DOM | `18.3.1` | Construcción modular de interfaces interactivas (pública, invitaciones, Social, Play, Live y Admin) |
| **Lenguaje** | TypeScript | `5.6.3` | Tipado estático estricto (`tsc --noEmit` sin errores) para reducir fallos en producción |
| **Empaquetador** | Vite + `@vitejs/plugin-react` | `6.4.6` / `4.3.3` | Compilación rápida, *code splitting* por rutas y entrada dual (`index.html` + `lite.html`) |
| **Estilos** | Tailwind CSS + PostCSS + Autoprefixer | `3.4.15` | Sistema de diseño editorial consistente (Carbón, Marfil, Dorado champaña) y diseño *mobile-first* |
| **Enrutamiento** | React Router DOM | `7.18.7` | Más de 70 rutas públicas, demostrativas, operativas y administrativas con carga diferida (`lazy`) |
| **Estado servidor** | TanStack React Query | `5.60.2` | Caché, revalidación y sincronización eficiente de consultas hacia Supabase |
| **Validación de esquemas** | Zod | `4.6.7` | Validación estricta de configuraciones de invitaciones (`InvitationConfig`), moción y payloads |
| **Animaciones y 3D** | GSAP (`@gsap/react`) + Three.js | `3.15.1` / `0.187.0` | Coreografías de scroll, aperturas de invitación, carruseles 3D y galería esférica |
| **Backend y BD** | Supabase (`@supabase/supabase-js`) | `2.46.1` (PostgreSQL 17) | Base de datos relacional, autenticación JWT, almacenamiento privado, RPCs SQL y WebSockets Realtime |
| **Utilidades de medios/QR** | `qrcode`, `jsqr`, `jszip`, `jspdf`, `html2canvas`, `heic2any`, `xlsx`, `@noble/hashes` | Verificadas en `package.json` | Generación/lectura de QR, imprimibles PDF, exportación ZIP/Excel en admin y conversión HEIC móvil |
| **Despliegue y Edge** | Netlify + Edge Function Deno (`og-meta.ts`) | `netlify.toml` activo | CDN global HTTPS, redirección SPA `/* -> /index.html`, cabeceras de seguridad y vista previa WhatsApp |
| **Control de versiones** | Git + GitHub | Repositorio `AURELIA` | Historial auditable con ramas aisladas, tags de respaldo (`pre-prod-audit-2026-12-14`) y trazabilidad |

### 1.2 Entornos y conexiones externas verificadas
- **Entorno de producción:** `https://aureviaeventos.netlify.app` conectado a las variables de entorno de producción configuradas en Netlify (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PUBLIC_DOMAIN`, `VITE_PUBLIC_SITE_URL`).
- **Entorno de desarrollo local:** servidor Vite (`localhost:5178` / `5174`) conectado a una instancia independiente de Supabase de desarrollo (`aurevia-dev`) mediante `.env.local` excluido de Git.
- **Conexiones externas:** API REST/Auth/Storage/Realtime de Supabase sobre HTTPS/WSS y descarga de fuentes web configuradas. No existen microservicios propios adicionales ni servidores intermedios que generen costos fijos ocultos.

---

## 2. Flujo de comunicación extremo a extremo

1. **Dispositivo del invitado / anfitrión / pantalla LED** solicita una ruta de Aurevia por HTTPS al CDN de **Netlify**.
2. **Netlify Edge Function (`netlify/edge-functions/og-meta.ts`)** intercepta rastreadores de WhatsApp y redes sociales para inyectar metadatos dinámicos (`og:title`, `og:description`, `og:image`) de cada celebración.
3. **Aplicación React + Vite** carga únicamente los chunks necesarios para la ruta solicitada (las invitaciones no descargan el panel administrativo ni el CRM).
4. **Cliente Supabase (`src/lib/supabase.ts`)** autentica la sesión (anónima con token/PIN para invitados o JWT de correo/contraseña para administradores), ejecuta consultas o funciones RPC SQL validadas por **Row Level Security (RLS)** y mantiene canales WebSocket (**Realtime**) para Social, Play y Live.
5. **Supabase Storage** sirve fotografías y pistas musicales desde buckets privados (`aurevia-private` y `aurevia-memories`) exclusivamente mediante **URLs firmadas temporales** (*Signed URLs*).

---

## 3. Auditoría de base de datos Supabase

La inspección directa de las **37 migraciones SQL** en `supabase/migrations/` (`20261126000001` a `20261203000037`) verifica:

- **71 tablas** en el esquema `public`.
- **94 declaraciones de políticas RLS (`CREATE POLICY`)** que garantizan el aislamiento por evento y por rol.
- **127 funciones SQL / RPC** (incluyendo funciones `SECURITY DEFINER` para validaciones de negocio, cálculo de puntajes, moderación, publicación y prevención de manipulación de precios).
- **2 buckets privados en Supabase Storage:** `aurevia-private` (recursos de diseño y audio ambiental) y `aurevia-memories` (fotografías de invitados, marcos y notas de voz).
- **6 tablas publicadas en `supabase_realtime`:** `media`, `messages`, `activity_live_state`, `song_requests`, `live_program_state`, `live_commands`.

### 3.1 Catálogo agrupado de las 71 tablas verificadas

| Dominio funcional | Cantidad | Tablas verificadas | Relaciones clave (PK/FK) |
| --- | :---: | --- | --- |
| **Núcleo, Usuarios y Eventos** | 7 | `profiles`, `events`, `event_security_settings`, `event_guest_access`, `event_assets`, `event_config_versions`, `event_client_access` | `profiles.id -> auth.users`; todas las tablas de evento referencian `events(id)` como eje multi-tenant |
| **Invitados, RSVP, Mesas y Check-in** | 10 | `invitation_groups`, `guests`, `invitation_tokens`, `rsvp_responses`, `simple_rsvp_identities`, `event_tables`, `table_assignments`, `check_ins`, `check_in_audit_logs`, `guest_token_attempts` | `guests -> invitation_groups -> events`; `table_assignments -> event_tables + guests`; control de intentos por token |
| **Aurevia Social, Memories y Audio** | 12 | `event_media_settings`, `event_storage_usage`, `media_uploads`, `media`, `media_variants`, `media_moderation_logs`, `messages`, `album_favorites`, `voice_messages`, `photo_frames`, `media_reactions`, `media_comments` | `media -> media_uploads + events`; `media_reactions` y `media_comments -> media + events`; cuotas de almacenamiento por evento |
| **Aurevia Play (Grupal e Individual)** | 26 | `game_teams`, `activity_participants`, `activities`, `activity_rounds`, `activity_live_state`, `score_transactions`, `activity_questions`, `activity_options`, `activity_responses`, `photo_challenges`, `challenge_submissions`, `raffle_prizes`, `raffle_results`, `song_requests`, `song_votes`, `buzzer_entries`, `qr_stations`, `qr_station_claims`, `play_v2_sessions`, `play_individual_events`, `play_individual_participants`, `play_individual_answers`, `play_individual_moments`, `play_individual_prize_claims`, `play_individual_awards`, `play_event_access_handoffs` | Todas las actividades, rondas, respuestas, premios y transacciones de puntaje se vinculan a `events(id)` y/o `play_individual_events(id)` |
| **Aurevia Live (Proyección)** | 8 | `live_scenes`, `live_program_state`, `display_devices`, `display_pairing_tokens`, `live_timelines`, `live_timeline_items`, `live_commands`, `live_audit_logs` | `live_program_state -> events + live_scenes`; `display_pairing_tokens -> display_devices + events` |
| **Comercial, CRM y Permisos** | 8 | `commercial_packages`, `commercial_addons`, `customers`, `quotes`, `quote_items`, `orders`, `payments`, `event_entitlements` | `orders -> customers + quotes + events + commercial_packages`; `event_entitlements -> events + commercial_packages` |

### 3.2 Estado de migraciones y punto de atención en producción
- Las 37 migraciones están versionadas secuencialmente en `supabase/migrations/`.
- **Observación verificada:** La migración `20261203000037_allow_ambient_audio_in_private_bucket.sql` (que habilita tipos MIME `audio/mpeg`, `audio/mp3`, `audio/ogg`, `audio/wav` en el bucket `aurevia-private`) fue aplicada en la base de desarrollo, pero **no fue ejecutada automáticamente en producción** por política de seguridad. Debe confirmarse o aplicarse en el SQL Editor de producción con autorización expresa antes de subir pistas MP3 para clientes reales.

---

## 4. Almacenamiento de archivos, Edge Functions y control de versiones

- **Buckets privados:** Ningún bucket de clientes es público. El acceso a imágenes y audio se autoriza mediante políticas de Storage basadas en `storage_event_id_from_path()` y `storage_media_id_from_path()`, entregando URLs firmadas con caducidad.
- **Optimización de carga:** Las librerías pesadas (`heic2any`, `jspdf`, `html2canvas`, `jszip`, `jsQR`, `three.module`) están separadas en chunks diferidos que solo se descargan cuando el usuario abre la funcionalidad específica.
- **Control de versiones:** El código reside en Git (rama consolidada `integration/aurevia-signature`, remoto `github.com/braiiner429-byte/AURELIA.git`) con punto de restauración etiquetado `pre-prod-audit-2026-12-14` y rollback instantáneo en Netlify al deploy `6b1f0df1252c8ab8c115a738`.

---

## 5. Seguridad, privacidad y continuidad del negocio

### 5.1 Controles verificados
- **Aislamiento multi-evento:** Cada consulta sobre tablas operativas exige coincidencia de `event_id` y verificación de propiedad (`is_event_owner`), superadministrador (`is_superadmin`) o acceso de invitado autorizado (`has_event_guest_access`).
- **Prevención de escalamiento y manipulación comercial:** Existen funciones SQL `prevent_role_escalation`, `prevent_event_owner_change` y `create_verified_quote` (recalcula precios en servidor ignorando alteraciones del cliente).
- **Gestión de credenciales:** 0 claves `service_role`, tokens privados o contraseñas en `src/`, `public/` o Git. `.env*` y `.netlify` están excluidos en `.gitignore`.
- **Cabeceras HTTP y privacidad SEO:** `netlify.toml` aplica `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y `Permissions-Policy`. Las rutas `/admin/`, `/e/` y `/screen/` bloquean indexación en buscadores.
- **Dependencias actualizadas:** `react-router-dom` (`7.18.7`), `zod` (`4.6.7`) y `xlsx` (`0.20.3` restringido exclusivamente al panel administrativo autenticado).

### 5.2 Rendimiento móvil y capacidad simultánea
- En pruebas controladas de producción (`https://aureviaeventos.netlify.app`), el sitio cargó en `2,46 s` en móvil (`390×844`) y `0,75–0,97 s` en invitaciones demo, con **0 px de desbordamiento horizontal** y **0 errores de consola**.
- **Capacidad concurrente:** El plan gratuito actual de Supabase soporta ~200 conexiones Realtime simultáneas y **1 GB de Storage total**, suficiente para piloto o 1–2 eventos activos, pero insuficiente para operación comercial recurrente.

---

## 6. Debilidades reales identificadas y recomendaciones priorizadas

| Prioridad | Riesgo / Debilidad real verificada | Impacto operativo | Recomendación concreta |
| :---: | --- | --- | --- |
| **P0 · Crítica** | Supabase en **Plan Free** (sin backups automáticos, pausa automática tras 7 días de inactividad y límite de 1 GB de Storage) | Pérdida de disponibilidad o fotografías en eventos pagos | Migrar a **Supabase Pro ($25 USD/mes)** antes de operar más de 2 eventos pagos simultáneos |
| **P0 · Crítica** | Migración `20261203000037` (audio MP3) pendiente de verificación/aplicación en Supabase de producción | Error `mime type audio/mpeg is not supported` al cargar música en Studio de producción | Ejecutar la migración en el SQL Editor de producción con respaldo previo |
| **P1 · Alta** | Propiedad técnica concentrada en cuentas personales (GitHub, Netlify, Supabase) sin formalización societaria | Riesgo de continuidad y gobernanza entre socios | Transferir repositorio, organizaciones Netlify/Supabase y dominio a cuentas corporativas de la futura S.A.S. |
| **P1 · Alta** | Convivencia de 3 implementaciones históricas de juegos (`play`, `play-individual`, `play-v2`) y ruta heredada `/local/studio` | Mayor costo de mantenimiento técnico | Congelar el motor oficial elegido y planificar limpieza gradual sin afectar eventos activos |
| **P2 · Media** | Ausencia de dominio corporativo propio (opera actualmente en `aureviaeventos.netlify.app`) | Menor posicionamiento de marca frente a clientes y aliados B2B | Adquirir dominio oficial (ej. `aureviaeventos.com` / `.co`) y vincularlo a Netlify con SSL automático |
| **P2 · Media** | Pruebas realizadas únicamente en navegador emulado Chromium | Posibles matices en Safari iOS nativo o cámaras de gama baja | Ejecutar ensayo en dispositivos físicos reales (iPhone y Android) antes del primer evento comercial masivo |
