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
