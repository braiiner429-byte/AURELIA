# AUREVIA EVENTOS — DOCUMENTACIÓN INTEGRAL TÉCNICA, ESTRUCTURAL Y EMPRESARIAL

**Volumen Maestro Consolidado (Documentos 01 al 04)**  
**Fecha de auditoría:** 16 de diciembre de 2026  
**Producción verificada:** `https://aureviaeventos.netlify.app` · Rama `integration/aurevia-signature` (commit `6d3b459`)  
**Propósito:** Documentación oficial de apoyo para futuros socios, gobierno tecnológico y formalización empresarial en Colombia.

---

## Tabla de Contenido General

- **Parte I — Dossier Empresarial y Modelo de Negocio** (`AUREVIA_01_Dossier_Empresarial`)
- **Parte II — Arquitectura Tecnológica, Base de Datos y Seguridad** (`AUREVIA_02_Arquitectura_Tecnica`)
- **Parte III — Inventario de Activos Tecnológicos y Archivos del Proyecto** (`AUREVIA_03_Inventario_de_Activos_y_Archivos`)
- **Parte IV — Formalización en Colombia, Diagnóstico y Hoja de Ruta 30/60/90** (`AUREVIA_04_Hoja_de_Ruta_Empresarial`)

---

<!-- PART_BREAK -->

> **PARTE I DE IV**

# AUREVIA EVENTOS — DOSSIER EMPRESARIAL Y MODELO DE NEGOCIO

**Documento 01 de 04 · Documentación Ejecutiva para Socios y Formalización Empresarial**  
**Fecha de auditoría:** 16 de diciembre de 2026  
**Versión auditada de la plataforma:** Producción en `https://aureviaeventos.netlify.app` (rama `integration/aurevia-signature`, commit `6d3b459`)  
**Clasificación:** Uso interno de socios y asesores de formalización — Sin credenciales ni datos personales confidenciales.

---

## Índice

1. Identidad y visión empresarial
2. Ecosistema de productos y servicios
3. Servicios físicos complementarios (línea proyectada)
4. Funcionamiento completo de un evento (ciclo de vida en 14 etapas)
5. Administración empresarial: capacidades actuales vs. evolución requerida
6. Modelo comercial B2B/B2C y estructura económica

---

## 1. Identidad y visión empresarial

### 1.1 Qué es Aurevia Eventos
**Aurevia Eventos** es una plataforma colombiana de diseño digital y experiencias interactivas para celebraciones sociales y corporativas que integra tecnología web sin instalación de aplicaciones con una línea proyectada de servicios presenciales. Su arquitectura acompaña el ciclo completo de un evento en tres momentos continuos:

- **Antes de la celebración:** invitación digital personalizada con apertura cinematográfica, música ambiental, itinerario, ubicación y confirmación de asistencia desde el teléfono móvil.
- **Durante la celebración:** red social privada del evento accesible mediante códigos QR en mesas (**Aurevia Social**), dinámicas interactivas en grupo desde el celular (**Aurevia Play**) y proyección en tiempo real en pantallas del salón (**Aurevia Live**).
- **Después de la celebración:** organización, conservación y entrega digital de las fotografías recopiladas, además de la producción posterior de un video recordatorio personalizado (**Aurevia Film**) en el plan superior.

### 1.2 Misión y visión propuestas

- **Misión propuesta:** Transformar celebraciones sociales y eventos corporativos en experiencias conectadas, elegantes y memorables, uniendo diseño editorial digital, interacción en tiempo real para invitados y preservación cuidada de los recuerdos.
- **Visión propuesta:** Consolidarse en Colombia como la plataforma de referencia en experiencias digitales e híbridas para celebraciones, operando tanto de forma directa para anfitriones como en alianza estratégica B2B con casas de eventos, salones, organizadores y productoras.

### 1.3 Propuesta de valor y problema que resuelve

Las celebraciones actuales presentan una fragmentación operativa frecuente: invitaciones en PDF estáticos sin seguimiento, listas de asistencia dispersas en chats de WhatsApp, fotografías de los invitados perdidas en cientos de teléfonos privados y momentos muertos durante la recepción sin interacción colectiva.

Aurevia resuelve esta fragmentación en una sola plataforma web responsiva:

| Problema tradicional | Solución verificada en Aurevia |
| --- | --- |
| Invitaciones estáticas o archivos PDF que pierden calidad | Invitaciones web responsivas con 10 aperturas animadas, música sincronizada y modo ligero (`lite.html`) |
| Confirmaciones manuales por WhatsApp difíciles de consolidar | Confirmación de asistencia integrada y consulta estructurada desde el portal del anfitrión y el administrador |
| Fotos tomadas por invitados dispersas y nunca compartidas | **Aurevia Social** con acceso por QR en mesas, cámara web integrada, marcos, historias, reacciones y moderación |
| Falta de interacción estructurada durante el evento | **Aurevia Play** con trivia, dilemas, retos y ranking en vivo desde el navegador del celular |
| Pantallas del salón subutilizadas con imágenes repetitivas | **Aurevia Live** con escenas en tiempo real conectadas a fotos aprobadas, dedicatorias y resultados de juegos |
| Falta de un recuerdo audiovisual curado al cierre | **Aurevia Film** (servicio postevento asociado al plan Impresiona) |

### 1.4 Público objetivo
- **Segmento B2C (anfitriones directos):** parejas (bodas), familias (XV años, cumpleaños, baby showers, graduaciones) y equipos organizadores de eventos empresariales.
- **Segmento B2B (aliados comerciales):** casas de eventos, haciendas, hoteles con salones, *wedding planners*, productoras audiovisuales y organizadores corporativos que buscan diferenciar su paquete de celebración sin desarrollar tecnología propia.

### 1.5 Ventajas competitivas y diferencia frente a una empresa tradicional de invitaciones

Una empresa tradicional de invitaciones digitales entrega una pieza gráfica estática o una página informativa aislada cuyo valor termina el día del evento. **Aurevia Eventos**, en cambio, opera sobre un motor de software propietario con **340 archivos fuente**, **71 tablas en base de datos relacional**, **moderación en tiempo real**, **proyección en pantalla gigante** y **panel administrativo con CRM comercial**, permitiendo escalar de una invitación digital básica a una experiencia completa antes, durante y después de la celebración.

### 1.6 Potencial de expansión
La arquitectura multi-evento (cada celebración aislada por identificador y políticas de seguridad a nivel de fila) permite atender simultáneamente múltiples ciudades de Colombia y mercados hispanohablantes sin replicar código ni crear sitios independientes por cliente.

---

## 2. Ecosistema de productos y servicios

La siguiente tabla resume el estado real verificado en el código fuente y en el despliegue de producción (`https://aureviaeventos.netlify.app`):

| Módulo | Propósito principal | Estado real verificado | Funcionalidades confirmadas | Elementos parciales o pendientes |
| --- | --- | --- | --- | --- |
| **Aurevia Invitaciones** | Invitaciones web responsivas para 6 categorías (Bodas, XV años, Cumpleaños, Baby Shower, Graduaciones, Corporativos) | **Implementado** | Motor compartido (`UniversalInvitationRenderer`), colección Marble Signature y colecciones por categoría, 10 aperturas oficiales, 14 efectos ambientales Motion Pro, música ambiental con sincronización táctil, RSVP simple y por grupo, modo ligero (`lite.html`) | Optimización continua de fotografías definitivas por categoría según curaduría comercial |
| **Aurevia Studio** | Editor centralizado para crear, personalizar y publicar eventos | **Implementado** | Creación desde `/admin/events/new` y edición en `/admin/events/:eventId` (`EventDirectorPage`), selector visual de plantillas, paletas, tipografías, texturas, marcos, ornamentos, aperturas, música MP3/OGG/WAV, ambientaciones, previsualización con el mismo renderizador del cliente y publicación | Verificar aplicación de migración de audio MP3 en el proyecto Supabase de producción; retirar rutas experimentales heredadas (`/local/studio`) cuando dejen de usarse internamente |
| **Aurevia Social** | Red social privada por evento con acceso mediante QR | **Implementado** | Portal `/social/:eventSlug` y experiencia comercial `/social-experience/`, cámara web (frontal/trasera), marcos fotográficos, historias, galería, reacciones, comentarios, dedicatorias, moderación administrativa, actualización en tiempo real y herencia de paleta visual | Paquete de descarga masiva y flujo operativo estandarizado de entrega postevento para clientes con alto volumen de fotos |
| **Aurevia Play** | Juegos interactivos desde el celular con puntajes y rankings | **Implementado** | Motor grupal e individual (`/play/:eventSlug`, `/play/:eventSlug/individual`, `/e/:slug/play`), trivia, dilemas, cuatro momentos, retos fotográficos, sorteos, cabina DJ, puntuaciones, rankings, podio y control operativo | Consolidar una sola interfaz operativa unificada entre `play`, `play-individual` y `play-v2` para simplificar la operación de campo |
| **Aurevia Live** | Proyección en pantalla gigante en tiempo real durante el evento | **Implementado** | Rutas `/live/:eventSlug` y `/screen/:slug`, escenas programables, sincronización Realtime (`live_program_state`, `live_commands`, `media`, `messages`), vinculación de pantallas por código, pantalla completa y modo pantalla negra de seguridad | Pruebas sistemáticas de reconexión prolongada en redes Wi-Fi congestionadas de salones reales |
| **Aurevia Film** | Video recordatorio personalizado producido tras el evento | **Operativo manual / Pendiente de automatización** | Integrado comercialmente al plan **Impresiona** en la página principal, comparativa `/experiencias` y CRM comercial, aclarando que su producción y entrega son posteriores al evento | No existe generación automática de video en la plataforma; se ejecuta mediante edición humana posterior y seguimiento en CRM |

---

## 3. Servicios físicos complementarios (línea empresarial proyectada)

> **Aclaración de auditoría:** Los servicios listados a continuación corresponden a una **línea empresarial proyectada** para complementar el ecosistema digital en modalidad presencial y B2B. No están automatizados en el software actual ni cuentan con inventario físico adquirido confirmado en el repositorio.

1. **Operador presencial de Aurevia Live:** técnico en sitio encargado de conectar el computador o reproductor a la pantalla LED/proyector del salón, moderar fotografías entrantes y alternar escenas entre galería, dedicatorias y podio de Aurevia Play.
2. **Cobertura fotográfica de la hora loca:** fotógrafo o auxiliar presencial que captura los momentos de mayor energía para alimentar el recuerdo final y el material de Aurevia Film.
3. **Stand de momentos divertidos:** estación física estética integrada a la decoración del salón para incentivar la captura de retratos y el escaneo de Aurevia Social.
4. **Accesorios y utilería fotográfica:** elementos curados acordes a la identidad elegante de cada celebración.
5. **Impresión de fotografías en sitio:** impresión inmediata de recuerdos seleccionados durante la fiesta (requiere impresora térmica/fotográfica dedicada e insumos por cotizar).
6. **Señalización física con códigos QR:** habladores de mesa, atriles o tarjetas impresas generadas a partir del módulo de imprimibles (`/admin/events/:eventId/printables`) para facilitar el ingreso instantáneo de invitados a Social y Play.
7. **Entrega digital organizada de recuerdos:** consolidación final de fotografías aprobadas y material capturado en sitio mediante enlace privado o entrega directa al anfitrión.

---

## 4. Funcionamiento completo de un evento (ciclo de vida en 14 etapas)

Cada etapa del ciclo de vida distingue claramente su nivel de automatización actual:

| Etapa | Descripción operativa | Tipo de ejecución actual |
| --- | --- | --- |
| **01. Contratación del servicio** | Selección de plan (Invita, Recuerda, Celebra o Impresiona) vía web/WhatsApp o mediante casa de eventos aliada | **Intervención humana** (cotización y pago manual) |
| **02. Creación del evento en administración** | Alta del cliente, pedido y evento en `/admin/commercial` y `/admin/events/new` | **Semi-automatizado** (panel CRM y Studio activos) |
| **03. Diseño y configuración de la invitación** | Selección de categoría, plantilla, colores, fotos, apertura, música y módulos en Aurevia Studio | **Automatizado en Studio** (operado por diseñador/admin) |
| **04. Publicación** | Validación de permisos del plan y publicación del enlace `/e/:slug` con metadatos Open Graph (`og-meta`) | **Automatizado** (RPC `publish_event`) |
| **05. Distribución de enlaces** | Entrega del enlace oficial y del portal privado `/mi-celebracion/:eventSlug` al anfitrión | **Intervención humana** (WhatsApp / correo) |
| **06. Generación e impresión de códigos QR** | Generación de tarjetas QR en `/admin/events/:eventId/printables` e impresión física para mesas | **Semi-automatizado** (generación digital + impresión física humana) |
| **07. Participación de los invitados** | Apertura de tarjeta, confirmación de asistencia (RSVP), consulta de ubicación e itinerario desde celular | **Automatizado** |
| **08. Subida y moderación de fotografías** | Invitados escanean QR, suben fotos en Aurevia Social; administrador/operador aprueba antes de proyectar | **Automatizado + Moderación humana** |
| **09. Activación de experiencias interactivas** | Apertura de rondas de trivia, dilemas, retos y rankings en Aurevia Play | **Semi-automatizado** (control en vivo por operador/anfitrión) |
| **10. Proyección mediante Aurevia Live** | Visualización en tiempo real de fotos autorizadas, dedicatorias y podio en la pantalla del salón | **Automatizado en pantalla** (+ operador presencial opcional) |
| **11. Cobertura fotográfica presencial** | Captura de hora loca, stand divertido e impresión física en el salón | **Servicio físico futuro / proyectado** |
| **12. Recopilación y organización de recuerdos** | Consolidación del álbum privado de fotos aprobadas en Supabase Storage (`aurevia-memories`) | **Semi-automatizado** (galería y favoritos en admin) |
| **13. Producción y entrega de Aurevia Film** | Edición manual del video recordatorio personalizado (plan Impresiona) y entrega al anfitrión | **Intervención humana** (postevento) |
| **14. Cierre y conservación de archivos** | Fin de vigencia del plan (90 a 180 días), respaldo externo y depuración controlada de almacenamiento | **Intervención humana** (requiere política de archivo) |

---

## 5. Administración empresarial: capacidades actuales vs. evolución requerida

| Área administrativa | Capacidad verificada actualmente en `/admin` | Desarrollo recomendado a futuro |
| --- | --- | --- |
| **Clientes** | Tabla `customers` y pestaña *CRM Clientes* en `/admin/commercial` con datos de contacto y registro de clientes | Historial completo de celebraciones por cliente, segmentación y notas de seguimiento |
| **Casas de eventos asociadas (B2B)** | No existe aún una entidad separada `partners` o portal exclusivo para casas de eventos | Crear módulo de aliados B2B con tarifas preferenciales, comisiones, marca compartida y reportes mensuales |
| **Eventos contratados** | Listado completo en `/admin` (`DashboardPage`), estados borrador/publicado y editor integral `EventDirectorPage` | Calendario operativo multi-evento con alertas de fechas próximas y checklists por evento |
| **Planes y servicios** | Tablas `commercial_packages`, `commercial_addons` y `event_entitlements` activas con los 4 planes oficiales | Integración opcional con pasarela de pagos colombiana (Wompi / PayU / ePayco) y facturación electrónica |
| **Usuarios y roles** | Roles verificados en base de datos (`superadmin`, organizador/propietario de evento, acceso de cliente anfitrión `event_client_access`) | Roles granulares para equipo operativo (diseñador, moderador en sitio, operador Live, comercial) |
| **Personal operativo** | Gestión externa a la plataforma | Módulo de asignación de operadores, turnos y viáticos por evento presencial |
| **Entregables** | Generación de imprimibles QR, previsualización y seguimiento de Aurevia Film en CRM | Flujo formal de aprobación de entregables por parte del cliente y registro de entrega |
| **Seguimiento comercial** | Cotizaciones (`quotes`), pedidos (`orders`) y pagos manuales (`payments`) verificados en base de datos | Embudo comercial con etapas (prospecto, cotizado, anticipo, saldo, postventa) y recordatorios |

---

## 6. Modelo comercial B2B/B2C y estructura económica

### 6.1 Estructura oficial de cuatro planes (verificada en código y producción)

| Plan oficial | Precio verificado (COP) | Alcance funcional verificado | Vigencia de referencia en CRM |
| --- | --- | --- | --- |
| **Invita** | **$60.000 COP** *(confirmado)* | Invitación digital personalizada, animaciones, música ambiental, itinerario, ubicación y confirmación de asistencia | 90 días (hasta 100 invitados ref.) |
| **Recuerda** | **$120.000 COP** *(confirmado)* | Todo Invita + **Aurevia Social** con QR en mesas, cámara, historias, galería privada y entrega de fotografías recopiladas. *No incluye Play ni Live.* | 120 días (hasta 150 invitados ref.) |
| **Celebra** | **Precio por confirmar** *(pendiente de aprobación final)* | Todo Recuerda + **Aurevia Play** + **Aurevia Live** (proyección en tiempo real) + entrega de fotografías | 150 días (hasta 200 invitados ref.) |
| **Impresiona** | **Precio por confirmar** *(pendiente de aprobación final)* | Todo Celebra + **Aurevia Film** (video recordatorio personalizado producido y entregado tras el evento) | 180 días (hasta 300 invitados ref.) |

### 6.2 Modelo B2B mediante alianzas con casas de eventos
En el canal B2B, **Aurevia actúa como proveedor tecnológico y operativo**:
- **La casa de eventos aliada** incorpora la experiencia Aurevia en sus paquetes de boda, XV años o eventos corporativos, define libremente su precio final al cliente y asume la relación comercial principal y la disponibilidad física del salón (energía, pantalla LED/proyector y red eléctrica).
- **Aurevia Eventos** recibe la orden de servicio del aliado con tarifa mayorista o convenio por evento, ejecuta el diseño en Studio, entrega enlaces y artes QR, opera la plataforma tecnológica (y el personal presencial cuando se contrate) y garantiza la privacidad de las fotografías.

### 6.3 Costos tecnológicos verificados vs. estimaciones y rubros por cotizar

| Categoría | Concepto | Valor / Estado | Clasificación |
| --- | --- | --- | --- |
| **Infraestructura actual** | Supabase Plan Free (500 MB DB, 1 GB Storage, 10 GB egress) | **$0 USD/mes** *(pausa tras 7 días inactivo, sin backups automáticos)* | **Verificado** |
| **Infraestructura actual** | Netlify Plan Free (300 créditos/mes) | **$0 USD/mes** | **Verificado** |
| **Escala comercial recomendada** | Supabase Pro (100 GB Storage, sin pausa, backups diarios automáticos) | **~$25 USD/mes** *(tarifa pública de referencia)* | **Estimación de escala** |
| **Escala comercial recomendada** | Netlify Pro (al superar créditos gratuitos o tráfico alto) | **~$19 USD/mes** *(tarifa pública de referencia)* | **Estimación de escala** |
| **Dominio propio** | Dominio `.com` / `.co` anual (actualmente opera en subdominio `.netlify.app`) | **$12 – $25 USD/año** | **Estimación / Pendiente de compra** |
| **Operación presencial** | Operador Live, fotógrafo hora loca, transporte y alimentación por evento | **Pendiente de cotización local** | **Por cotizar** |
| **Equipamiento físico** | Portátil de operación, router/módem 4G/5G de respaldo, impresora fotográfica, insumos, stand y utilería | **Pendiente de cotización** | **Por cotizar** |
| **Formalización y contabilidad** | Matrícula Cámara de Comercio, contabilidad mensual, facturación electrónica, registro DNDA/marca | **Pendiente de cotización profesional** | **Por cotizar** |

---

<!-- PART_BREAK -->

> **PARTE II DE IV**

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

---

<!-- PART_BREAK -->

> **PARTE III DE IV**

# AUREVIA EVENTOS — INVENTARIO DE ACTIVOS TECNOLÓGICOS Y ARCHIVOS DEL PROYECTO

**Documento 03 de 04 · Catálogo Técnico de Archivos Críticos y Patrimonio Tecnológico**  
**Fecha de auditoría:** 16 de diciembre de 2026  
**Directorio auditado:** `aurevia-integration` (rama `integration/aurevia-signature`, commit `6d3b459`)

---

## Índice

1. Estructura real del repositorio y métricas verificadas
2. Inventario clasificado de archivos importantes
3. Archivos protegidos que nunca deben eliminarse sin revisión previa
4. Inventario de activos tecnológicos y titularidad conocida

---

## 1. Estructura real del repositorio y métricas verificadas

El código fuente de Aurevia está organizado por dominios funcionales dentro de `src/features/`, lo que facilita el mantenimiento y la incorporación de nuevos desarrolladores:

| Directorio / Módulo real | Archivos | Líneas de código | Función principal |
| --- | :---: | :---: | --- |
| `src/features/public/` | 84 | 23.345 | Sitio comercial principal, carruseles 3D, showroom de fragmentos y páginas legales |
| `src/features/play-v2/` | 33 | 23.006 | Motor de juegos interactivos V2, portales TV/Control y entorno de pruebas |
| `src/features/templates/` | 40 | 8.527 | Motor universal de invitaciones, Marble Signature, 10 aperturas y 14 efectos Motion Pro |
| `src/features/demo/` | 23 | 8.231 | Portal de demostraciones comerciales (6 categorías × 4 planes) y catálogo `/experiencias` |
| `src/features/social/` | 8 | 5.542 | Red social privada Aurevia Social (feed, historias, cámara, reacciones, comentarios) |
| `src/features/memories/` | 14 | 4.344 | Álbum de recuerdos, moderación de fotografías y dedicatorias |
| `src/features/editor/` | 7 | 4.082 | Aurevia Studio: paneles de diseño, audio, plantillas, moción y configuración |
| `src/features/play/` | 15 | 3.773 | Motor de actividades grupales, trivia, bingo fotográfico, sorteos y DJ |
| `src/features/photo-live/` | 12 | 3.287 | Cámara web con marcos personalizables y composición fotográfica |
| `src/features/events/` | 7 | 3.090 | Creación, edición integral (`EventDirectorPage`) y APIs de eventos |
| `src/lib/` | 14 | 2.938 | Cliente Supabase, temas, presets de estilo, SEO, audio y utilidades compartidas |
| `src/types/` | 7 | 2.810 | Esquemas Zod y contratos TypeScript (`template.types.ts`, `rsvp.types.ts`, etc.) |
| `src/features/live/` | 10 | 2.775 | Proyección Aurevia Live, escenas, temporizadores y vinculación de pantallas |
| `src/features/commercial/` | 9 | 2.771 | Catálogo oficial de 4 planes, precios, cotizador y CRM Comercial |
| `src/features/play-individual/` | 17 | 2.676 | Motor de juego individual sincronizado y pruebas unitarias |
| `src/components/` | 15 | 2.452 | Componentes UI reutilizables, contexto de movimiento y controles base |
| `src/features/guests/` | 5 | 1.894 | Gestión de invitados, grupos familiares y confirmaciones RSVP |
| `src/features/voice-memories/` | 3 | 1.257 | Mensajes y dedicatorias de voz |
| `src/index.css` | 1 | 1.188 | Tokens globales de marca, tipografía editorial y estilos base |
| `src/app/` | 3 | 961 | Enrutador principal (`router.tsx`), proveedores globales y estructura raíz |
| `src/features/checkin/`, `tables/`, `admin/`, `auth/`, `dashboard/` | 13 | 2.884 | Control de ingreso QR, asignación de mesas, autenticación y dashboard administrativo |
| **Total `src/` verificado** | **340** | **111.846** | **Plataforma integral Aurevia** |

Adicionalmente el repositorio contiene **37 migraciones SQL** en `supabase/migrations/`, **1 Edge Function** en `netlify/edge-functions/og-meta.ts`, **89 archivos gráficos** y **1 pista de audio base** en `public/`, además del paquete estático de `/social-experience/`.

---

## 2. Inventario clasificado de archivos importantes

Clasificación de importancia: **Crítico** (su ausencia detiene la plataforma o rompe datos/despliegue), **Operativo** (soporta un módulo comercial o administrativo clave) y **Complementario** (documentación, demostraciones auxiliares o recursos de apoyo).

| Ruta real | Función | Módulo relacionado | Nivel de importancia | Dependencias |
| --- | --- | --- | :---: | --- |
| `index.html` | Documento HTML de entrada de la experiencia principal | Inicialización | **Crítico** | `src/main.tsx`, fuentes web |
| `lite.html` | Entrada independiente del modo ligero para móviles de baja conexión | Inicialización / Accesibilidad | **Operativo** | `vite.config.ts` |
| `src/main.tsx` | Arranque de React 18 y montaje de proveedores globales | Inicialización | **Crítico** | `react-dom`, `src/app/router.tsx` |
| `src/app/router.tsx` | Definición de todas las rutas públicas, demo, operativas y administrativas con carga diferida | Navegación global | **Crítico** | `react-router-dom`, todos los módulos `features/*` |
| `src/lib/supabase.ts` | Instancia única del cliente Supabase y validación de variables de entorno | Infraestructura / Conexión | **Crítico** | `@supabase/supabase-js`, `VITE_SUPABASE_*` |
| `src/types/template.types.ts` | Esquemas Zod y tipos maestros de `InvitationConfig`, moción, audio y módulos | Contratos de datos | **Crítico** | `zod` |
| `src/features/templates/components/UniversalInvitationRenderer.tsx` | Motor único de renderizado para todas las invitaciones (clientes, demos y vista previa Studio) | Motor de invitaciones | **Crítico** | `SignatureMotionPrimitives`, `EventIntroOverlay`, `audioManager` |
| `src/features/templates/components/XvGlamInvitationView.tsx` | Renderizador editorial especializado para la colección XV Glam | Plantillas | **Operativo** | `UniversalInvitationRenderer`, `audioManager` |
| `src/features/templates/components/openings/openingCatalog.ts` | Catálogo oficial de 10 aperturas y selector aleatorio sin repetición para demos | Motor de animaciones | **Operativo** | `CollectionOpeningOverlay.tsx` |
| `src/features/templates/components/openings/OpeningShell.tsx` | Contenedor base de aperturas con bloqueo de scroll, reinicio a portada y sincronización de audio | Motor de animaciones | **Crítico** | `MotionContext`, `CollectionOpeningOverlay` |
| `src/features/templates/components/openings/SobreSignatureOverlay.tsx` | Apertura oficial de sobre 3D con sello metálico centrado y omisión automática de desbordes | Motor de animaciones | **Operativo** | `OpeningShell.tsx`, GSAP |
| `src/features/templates/motion/SignatureMotionPrimitives.tsx` | Coreografía de entrada de portada y animaciones vinculadas al scroll (Motion Pro) | Motor de animaciones | **Operativo** | `gsap`, `@gsap/react` |
| `src/features/templates/components/marble/marblePalettes.ts` | Paletas oficiales de la colección Marble Signature | Plantillas | **Operativo** | `DemoEventPortalPage`, Studio |
| `src/features/events/pages/EventDirectorPage.tsx` | Panel central de **Aurevia Studio** para configurar, previsualizar y publicar cada celebración | Aurevia Studio | **Crítico** | `CreativeStudioPanels`, `UniversalInvitationRenderer`, Supabase |
| `src/features/editor/CreativeStudioPanels.tsx` | Controles visuales de plantillas, colores, aperturas, música MP3 y 14 efectos ambientales | Aurevia Studio | **Operativo** | `EventDirectorPage`, `openingCatalog`, `signatureStudioCatalog` |
| `src/features/commercial/commercialCatalog.ts` | Fuente única de verdad de los 4 planes (Invita, Recuerda, Celebra, Impresiona + Aurevia Film) | Comercial / CRM | **Crítico** | `HomePage`, `DemoEventPortalPage`, `AdminCommercialPage` |
| `src/features/commercial/pages/AdminCommercialPage.tsx` | CRM Comercial: paquetes, precios, clientes, cotizaciones, pedidos, pagos y márgenes | Administración / CRM | **Operativo** | `commercialCatalog.ts`, Supabase |
| `src/features/dashboard/pages/DashboardPage.tsx` | Panel principal `/admin` con listado y gestión de celebraciones activas | Administración | **Crítico** | `eventsApi`, `auth` |
| `src/features/social/pages/AureviaSocialPage.tsx` | Red social privada por evento (feed, historias, cámara, reacciones, comentarios, moderación) | Aurevia Social | **Crítico** | `socialApi.ts`, Supabase Realtime & Storage |
| `src/features/play-v2/pages/PlayV2GuestPortal.tsx` | Portal móvil de participación en juegos interactivos | Aurevia Play | **Operativo** | `usePlayV2LocalSession`, Supabase |
| `src/features/live/pages/AureviaLivePage.tsx` | Pantalla de proyección en vivo para salones de eventos | Aurevia Live | **Operativo** | `useLiveRealtime.ts`, Supabase Realtime |
| `src/features/public/HomePage.tsx` | Página comercial principal de Aurevia con narrativa editorial y carruseles 3D | Sitio público | **Crítico** | `aurevia-next/*`, `commercialCatalog.ts` |
| `src/features/demo/DemoEventPortalPage.tsx` | Portal unificado de demostraciones comerciales (6 categorías × 4 planes) | Sitio público / Ventas | **Operativo** | `UniversalInvitationRenderer`, `openingCatalog.ts`, `commercialCatalog.ts` |
| `src/features/public/aurevia-next/closing-carousel/InvitationFragmentCard.tsx` | Tarjetas de fragmentos reales en el showroom 3D de cierre (`#cierre`) | Sitio público | **Complementario** | `liveFragmentDeck.ts`, `SobreSignatureOverlay` |
| `netlify.toml` | Configuración oficial de compilación, redirecciones SPA, Edge Function y cabeceras HTTP | Despliegue | **Crítico** | Netlify Build |
| `netlify/edge-functions/og-meta.ts` | Generación dinámica de etiquetas Open Graph para compartir invitaciones por WhatsApp | Despliegue / SEO social | **Operativo** | Netlify Edge, Supabase |
| `vite.config.ts` | Configuración de empaquetado Vite, alias `@`, entrada dual y rutas estáticas | Compilación | **Crítico** | `package.json`, `tsconfig.json` |
| `package.json` y `package-lock.json` | Manifiesto exacto de dependencias, scripts de compilación y pruebas unitarias | Compilación | **Crítico** | Node.js / npm |
| `supabase/migrations/20261126000001` a `20261203000037` | Historial completo del esquema relacional (71 tablas, 94 políticas RLS, 127 RPCs y 2 buckets) | Base de datos | **Crítico** | PostgreSQL 17 / Supabase |
| `AUREVIA_PRODUCTION_AUDIT.md` | Informe técnico de la publicación vigente en producción y rollback | Documentación | **Complementario** | Ninguna |

---

## 3. Archivos protegidos que nunca deben eliminarse sin revisión previa

Antes de modificar o depurar el repositorio, el equipo técnico debe proteger estrictamente los siguientes conjuntos de archivos:

1. **Esquema e integridad de datos:** toda la carpeta `supabase/migrations/` (37 archivos SQL). Borrar o alterar migraciones aplicadas rompe la trazabilidad y la recuperación ante desastres.
2. **Despliegue y enrutamiento:** `netlify.toml`, `netlify/edge-functions/og-meta.ts`, `vite.config.ts`, `package.json`, `package-lock.json`, `index.html`, `lite.html` y `src/app/router.tsx`.
3. **Motor compartido y contratos:** `src/lib/supabase.ts`, `src/types/template.types.ts`, `src/features/templates/components/UniversalInvitationRenderer.tsx`, `src/features/templates/components/openings/OpeningShell.tsx` y `src/features/commercial/commercialCatalog.ts`.
4. **Experiencia social independiente:** carpeta `public/social-experience/` (exportación compilada servida en `/social-experience/`).
5. **Control de seguridad:** `.gitignore` (garantiza que `.env.local`, `.env.aurevia-dev.local` y `.netlify` nunca ingresen al repositorio).

---

## 4. Inventario de activos tecnológicos y titularidad conocida

> **Nota de auditoría jurídica y técnica:** En esta auditoría **no se atribuye titularidad societaria** que no haya sido formalmente comprobada mediante escritura pública o contrato de cesión. Actualmente el repositorio, el alojamiento y la base de datos operan bajo cuentas personales de desarrollo del fundador técnico, por lo que su transferencia o cesión formal a la futura sociedad deberá documentarse durante la constitución empresarial.

| Activo tecnológico | Descripción verificada | Ubicación / Proveedor actual | Titularidad verificada / Estado |
| --- | --- | --- | --- |
| **Código fuente integral** | 340 archivos TypeScript/React/CSS (111.846 líneas) + 37 migraciones SQL + Edge Function `og-meta` | Repositorio Git (`github.com/braiiner429-byte/AURELIA.git`) | Cuenta personal del desarrollador fundador — **Pendiente de cesión formal a futura sociedad** |
| **Motor de diseño y plantillas** | `UniversalInvitationRenderer`, Aurevia Studio, colección Marble Signature y colecciones por 6 categorías | `src/features/templates/` y `src/features/editor/` | Desarrollo propio en repositorio — **Sin registro DNDA aún** |
| **Sistema de animaciones** | 10 aperturas oficiales + 14 efectos ambientales Motion Pro + carruseles 3D | `src/features/templates/components/openings/` y `motion/` | Código propio apoyado en librerías open-source (GSAP, Three.js) |
| **Bases de datos** | Instancia de producción (11 celebraciones verificadas) e instancia de desarrollo (`aurevia-dev`) | Supabase (Plan Free) | Cuenta personal del fundador — **Migrar a organización corporativa** |
| **Infraestructura de despliegue** | Sitio oficial `aureviaeventos` con HTTPS, CDN y Edge Function | Netlify (Plan Free) | Cuenta personal del fundador — **Migrar a equipo corporativo** |
| **Dominio web** | Actualmente opera en subdominio gratuito `https://aureviaeventos.netlify.app` | Netlify | **No existe dominio propio `.com`/`.co` adquirido aún** |
| **Marca e identidad visual** | Nombre *Aurevia / Aurevia Eventos*, monograma `A` en SVG, paleta Carbón/Marfil/Dorado champaña | `public/favicon.svg`, `public/og-aurevia.svg`, `src/index.css` | Uso operativo actual — **Pendiente de búsqueda de antecedentes y registro ante la SIC** |
| **Módulos interactivos** | Aurevia Social, Aurevia Play (grupal/individual/V2), Aurevia Live, Photo Live, Voice Memories | `src/features/social/`, `play*`, `live/`, `photo-live/` | Código propio en repositorio |
| **Recursos gráficos y audio** | 89 archivos de imagen en `public/` y 1 pista de audio base | `public/images/`, `public/audio/` | Validar licencias comerciales de cada fotografía y pista antes de campañas masivas |
| **Documentación técnica y comercial** | Más de 40 documentos Markdown operativos + auditoría de producción + esta colección empresarial | Raíz del repositorio y `docs/empresarial/` | Disponible en repositorio |
| **Equipamiento físico** | Portátiles de operación, impresoras fotográficas, stand, utilería, router 4G/5G | **No confirmado** | **No existe inventario físico adquirido verificado** (rubro proyectado) |

---

<!-- PART_BREAK -->

> **PARTE IV DE IV**

# AUREVIA EVENTOS — FORMALIZACIÓN EN COLOMBIA, DIAGNÓSTICO Y HOJA DE RUTA

**Documento 04 de 04 · Marco de Formalización Empresarial y Plan Operativo 30 / 60 / 90 Días**  
**Fecha de auditoría:** 16 de diciembre de 2026  
**Jurisdicción de referencia:** República de Colombia (fuentes oficiales vigentes consultadas: DIAN, Cámara de Comercio, SIC y DNDA)

---

## Índice

1. Marco de apoyo para la formalización empresarial en Colombia
2. Diagnóstico real de madurez por componente
3. Hoja de ruta operativa a 30, 60 y 90 días
4. Criterios de control y verificación antes de escalar

---

## 1. Marco de apoyo para la formalización empresarial en Colombia

> **Advertencia profesional obligatoria:** Este capítulo constituye documentación técnica y empresarial de apoyo para las conversaciones entre socios y sus asesores. **No reemplaza el concepto de un abogado comercial ni de un contador público titulado en Colombia.** Toda decisión societaria, tributaria, contractual o marcaria debe validarse profesionalmente antes de su radicación oficial.

### 1.1 Alternativas de estructura jurídica

| Alternativa | Características principales en Colombia | Pertinencia para Aurevia Eventos |
| --- | --- | --- |
| **S.A.S. (Sociedad por Acciones Simplificada · Ley 1258 de 2008)** | Constitución por documento privado ante Cámara de Comercio, uno o varios accionistas, responsabilidad limitada al monto de los aportes, estatutos flexibles para entrada de socios o inversionistas y separación del patrimonio personal | **Alternativa más recomendable** para varios socios, contratos B2B con casas de eventos y titularidad formal del software |
| **Persona Natural Comerciante** | Trámite inicial simple y menor costo administrativo | **No recomendable con varios socios:** responsabilidad ilimitada con patrimonio personal y dificultad para repartir propiedad intelectual |
| **Sociedad Limitada (Ltda.)** | Mínimo 2 y máximo 25 socios, constitución por escritura pública y mayor rigidez estatutaria | Menos flexible que la S.A.S. para empresas tecnológicas en etapa de crecimiento |

### 1.2 Propuesta de objeto social y actividades económicas
Para una S.A.S. (que admite objeto social determinado o amplio conforme a la Ley 1258 de 2008), se propone redactar un objeto principal claro acompañado de actividades complementarias:

> *«El diseño, desarrollo, licenciamiento, comercialización y operación de plataformas tecnológicas, aplicaciones web, invitaciones digitales y experiencias interactivas en tiempo real para eventos sociales y corporativos; así como la prestación directa o mediante alianzas comerciales de servicios complementarios de fotografía, producción audiovisual postevento, proyección digital, señalización con códigos QR y experiencias presenciales asociadas a celebraciones; y en general, la realización de cualquier actividad comercial o civil lícita.»*

### 1.3 Posibles códigos CIIU sujetos a validación (DANE / DIAN / Cámara de Comercio)

| Código CIIU | Denominación oficial (Rev. 4 A.C. DANE / DIAN) | Relación con Aurevia Eventos | Rol sugerido en el RUT |
| :---: | --- | --- | --- |
| **6201** | *Actividades de desarrollo de sistemas informáticos (planificación, análisis, diseño, programación, pruebas)* | Desarrollo, personalización y mantenimiento de la plataforma web, Studio, Social, Play y Live | **Actividad principal** (si el mayor ingreso proviene de la plataforma tecnológica) |
| **8230** | *Organización de convenciones y eventos comerciales* | Operación tecnológica/presencial de eventos corporativos y alianzas con casas de eventos | Actividad secundaria |
| **7420** | *Actividades de fotografía* | Cobertura fotográfica de hora loca, stand de fotos, impresión en sitio y producción de video recordatorio (Aurevia Film) | Actividad secundaria |
| **7410** | *Actividades especializadas de diseño* | Diseño editorial de invitaciones, identidades visuales de evento y piezas gráficas QR | Actividad secundaria opcional |

*Nota DIAN/Cámara de Comercio:* La actividad principal en el RUT debe corresponder a la que genere la mayor proporción de ingresos; los códigos deben revisarse con el contador para validar tarifas de ICA municipal y retenciones aplicables.

### 1.4 Propiedad intelectual del software y licencias de terceros
- **Registro de software ante la DNDA (Dirección Nacional de Derechos de Autor):** Aunque el derecho de autor nace con la creación, registrar el código fuente de Aurevia ante la DNDA otorga prueba legal idónea frente a terceros. Si el software fue creado por uno o varios socios antes de constituir la S.A.S., debe suscribirse un **contrato de cesión de derechos patrimoniales de autor** o documentarlo como **aporte en especie** a favor de la sociedad.
- **Registro de marca ante la SIC:** Realizar búsqueda previa de antecedentes fonéticos y figurativos para la marca *Aurevia / Aurevia Eventos* en las clases Niza pertinentes (ej. clases 41 y 42) antes de invertir en posicionamiento masivo.
- **Licencias de software de terceros:** Las dependencias principales (`React`, `Vite`, `Tailwind CSS`, `Three.js`, `Zod`, `React Router`, `TanStack Query`, `@supabase/supabase-js`) utilizan licencias permisivas (principalmente **MIT** y **Apache-2.0**). Debe verificarse la licencia comercial específica de **GSAP** (estándar gratuita vs. usos comerciales restringidos según sus términos vigentes), las licencias de cada fotografía de demostración en `public/images/` y la pista de audio en `public/audio/`.

### 1.5 Tratamiento de datos personales y uso de imágenes (Ley 1581 de 2012 · SIC)
Aurevia recopila nombres de anfitriones e invitados, confirmaciones de asistencia, teléfonos/correos de contacto y **fotografías/audios de asistentes (incluidos potencialmente menores de edad en fiestas familiares)**:
- Adoptar formalmente una **Política de Tratamiento de Datos Personales** y avisos de privacidad visibles en la web, las invitaciones y el ingreso a Aurevia Social (el proyecto ya cuenta con páginas base en `/privacidad` y `/terminos` que deben ser revisadas por un abogado).
- Obtener **autorización previa, expresa e informada** del anfitrión y de los invitados al subir fotografías o proyectarlas en Aurevia Live, incluyendo cláusula específica sobre imágenes de menores (interés superior del menor conforme a la Ley 1581 de 2012 y Decreto 1377 de 2013).
- Verificar con asesoría legal si la sociedad supera el umbral de activos para inscripción obligatoria en el **RNBD** (Registro Nacional de Bases de Datos ante la SIC).

### 1.6 Contratos clave, facturación y documentación para iniciar operaciones
- **Contratos mínimos recomendados:** (1) Acuerdo de socios / estatutos S.A.S. con reglas de permanencia y propiedad intelectual; (2) Contrato marco B2B con casas de eventos (tarifas, alcance técnico, requisitos eléctricos/pantalla/internet del salón y limitación de responsabilidad por fallas de red del recinto); (3) Contrato de prestación de servicios B2C para anfitriones; (4) Contratos con operadores/fotógrafos independientes con cesión de material y confidencialidad.
- **Facturación y obligaciones administrativas:** Inscripción en Cámara de Comercio (Registro Mercantil), expedición de RUT y NIT ante la DIAN, habilitación de **Facturación Electrónica DIAN**, apertura de cuenta bancaria empresarial a nombre de la sociedad, registro de Industria y Comercio (ICA) en el municipio de domicilio y definición de régimen tributario (Régimen Ordinario vs. Régimen Simple de Tributación — RST — a evaluar con contador).

---

## 2. Diagnóstico real de madurez por componente

| Componente / Área | Estado real auditado | Evidencia verificada / Observación |
| --- | :---: | --- |
| Página comercial principal, 4 planes y `/experiencias` | **Implementado** | Publicado en `https://aureviaeventos.netlify.app`, 0 errores de consola, 0 desbordamiento `320px–1440px` |
| Motor de invitaciones, Marble Signature, 10 aperturas y 14 ambientaciones | **Implementado** | `UniversalInvitationRenderer`, sello centrado globalmente, apertura desde `scrollY = 0` |
| Aurevia Studio (`/admin/events/new` y `/admin/events/:eventId`) | **Implementado** | Editor unificado con vista previa real; verificar aplicación de migración MP3 en Supabase de producción |
| Aurevia Social (`/social/:eventSlug` y `/social-experience/`) | **Implementado** | Cámara, historias, reacciones, comentarios, moderación y Realtime; fortalecer descarga masiva postevento |
| Aurevia Play (juegos, rankings y control) | **Implementado parcialmente** | Funcional y probado (`9/9` tests), pero coexisten 3 generaciones de código (`play`, `play-individual`, `play-v2`) que conviene unificar |
| Aurevia Live (`/live/:eventSlug` y `/screen/:slug`) | **Implementado** | Escenas Realtime, emparejamiento y pantalla negra; requiere prueba de estrés en red Wi-Fi real de salón |
| CRM Comercial y panel `/admin` | **Implementado parcialmente** | Gestiona paquetes, clientes, cotizaciones, pedidos y pagos manuales; falta módulo específico de aliados B2B y embudo comercial |
| Aurevia Film (video recordatorio postevento) | **Pendiente (proceso manual)** | Definido comercialmente en el plan Impresiona; sin automatización de edición en software |
| Servicios físicos presenciales (hora loca, stand, impresión, operador) | **Pendiente** | Línea proyectada sin equipamiento adquirido ni costos operativos cotizados |
| Infraestructura de respaldo y plan productivo Supabase | **Requiere verificación / mejora urgente** | Supabase sigue en Plan Free (sin backups diarios y con pausa a los 7 días); migración `20261203000037` pendiente en producción |
| Formalización jurídica, dominio propio y propiedad intelectual | **Pendiente** | Opera en subdominio `.netlify.app` y cuentas personales; pendiente constitución S.A.S., RUT, DNDA y marca SIC |

---

## 3. Hoja de ruta operativa a 30, 60 y 90 días

### Primeros 30 días — Estabilidad, respaldo y formalización base
1. **Infraestructura segura:** Migrar Supabase de producción a **Plan Pro ($25 USD/mes)** para activar backups diarios automáticos, 100 GB de Storage y eliminar la pausa por inactividad; aplicar y verificar la migración `20261203000037` de audio MP3 en producción.
2. **Identidad digital propia:** Adquirir el dominio corporativo oficial (`.com` / `.co`), configurarlo en Netlify con HTTPS y actualizar variables `VITE_PUBLIC_DOMAIN` y `VITE_PUBLIC_SITE_URL`.
3. **Pruebas en dispositivos reales:** Ejecutar un evento piloto completo en iPhone (Safari iOS), Android (Chrome) y pantalla LED real validando cámara, QR, audio, reconexión Wi-Fi y Aurevia Live.
4. **Arranque legal:** Definir participación entre socios, redactar estatutos S.A.S. con cesión de software, validar códigos CIIU (`6201`, `8230`, `7420`) y aprobar precios definitivos de los planes **Celebra** e **Impresiona**.

### Días 31 a 60 — Operación comercial B2B/B2C y blindaje legal
1. **Formalización ante entidades:** Registrar la S.A.S. en Cámara de Comercio, obtener NIT/RUT y facturación electrónica ante la DIAN, abrir cuenta bancaria empresarial y transferir cuentas de GitHub, Netlify y Supabase a propiedad de la empresa.
2. **Protección legal y datos:** Radicar registro de software ante la **DNDA**, iniciar estudio/registro de marca ante la **SIC** y publicar versión revisada por abogado de `/privacidad`, `/terminos` y autorizaciones de uso de imagen.
3. **Paquete comercial B2B:** Cerrar los primeros 2 a 5 convenios piloto con casas de eventos mediante contrato marco (definiendo responsabilidades de red, pantalla y entregas) y estandarizar el kit físico de señalización QR de mesas.
4. **Flujo de entrega de recuerdos y Aurevia Film:** Documentar el protocolo de entrega digital postevento y definir proveedor o editor responsable de Aurevia Film con tiempos de entrega aprobados.

### Días 61 a 90 — Escalamiento controlado y eficiencia operativa
1. **Evolución del CRM y Studio:** Incorporar módulo de casas de eventos aliadas en `/admin/commercial` (tarifas convenio, liquidación por evento y estado de entregables) y retirar rutas heredadas no productivas (`/local/studio`).
2. **Consolidación de Aurevia Play:** Definir una única interfaz operativa oficial para operadores de salón y anfitriones, reduciendo deuda técnica entre generaciones de juegos.
3. **Evaluación de línea física presencial:** Con base en la demanda real de los primeros 60 días y cotizaciones locales verificadas, decidir la inversión gradual en equipo propio (portátil de operación, módem 4G/5G de respaldo, impresora fotográfica y stand) o alianzas con fotógrafos externos.
4. **Revisión financiera y técnica trimestral:** Auditar márgenes por plan, consumo real de almacenamiento en Supabase, métricas de rendimiento móvil y satisfacción de anfitriones y casas de eventos aliadas.
