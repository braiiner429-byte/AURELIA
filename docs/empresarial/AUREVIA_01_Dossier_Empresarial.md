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
