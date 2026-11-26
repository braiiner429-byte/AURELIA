# AUREVIA — Auditoría de Textos y Comunicación Comercial (Fase 7.5)

> **Propósito:** Registro completo de la optimización de copywriting comercial, UX Writing y claridad para públicos no técnicos (padres de quinceañeras, parejas, familias y organizadores de eventos en Colombia).

---

## 1. Página Principal (`src/features/public/HomePage.tsx`)

| Sección | Texto Anterior | Texto Nuevo | Motivo del Cambio |
| :--- | :--- | :--- | :--- |
| **Navegación superior** | `Ecosistema`, `Paquetes`, `Cotizador`, `Showroom`, `Ver Demos`, `Acceso Clientes` | `Servicios`, `Cómo funciona`, `Planes y Precios`, `Cotizar`, `Preguntas`, `Ver Ejemplos`, `Ingresar a mi Evento` | Eliminar términos en inglés (`Showroom`, `Demos`) y palabras técnicas (`Ecosistema`) por acciones claras en español colombiano. |
| **Etiqueta Hero** | `Quiet Luxury · Event Technology` | `Bodas · XV Años · Cumpleaños · Eventos Especiales` | Evitar expresiones en inglés y jerga tecnológica; conectar de inmediato con el tipo de celebración del cliente. |
| **Título Principal (H1)** | `Cada momento. Una experiencia.` | `Tu celebración comienza con una invitación y termina con recuerdos inolvidables.` | Comunicar de forma directa el valor completo del servicio de principio a fin. |
| **Subtítulo Hero** | `Más que una invitación digital: un ecosistema completo para bodas, XV años y celebraciones memorables en Colombia. Invitaciones editoriales, RSVP inteligente, álbum colaborativo, juegos en vivo y pantalla gigante sincronizada.` | `Invitaciones digitales personalizadas, fotografías compartidas por tus invitados, juegos, música y experiencias que hacen de tu evento algo diferente.` | Reemplazar siglas (`RSVP`) y términos técnicos (`ecosistema`, `sincronizada`) por beneficios cotidianos y comprensibles. |
| **Botones Hero** | `Cotizar mi Evento` / `Explorar Showroom` | `Descubre cómo funciona` / `Ver ejemplos de eventos` | Guiar primero al visitante a entender cómo funciona y a explorar ejemplos reales antes de pedirle cotizar. |
| **Tarjeta lateral Hero** | `Tres Colecciones · Cinco Módulos` · `Luxury Classic`, `Royal Emerald`, `Golden Night` | `Todo desde el celular, sin instalar apps` · `Clásica Marfil y Oro`, `Esmeralda Real`, `Noche Dorada` | Explicar la facilidad de uso para cualquier edad y traducir las colecciones a estilos comprensibles. |
| **Sección Servicios** | `Ecosistema Modular` / `Cinco experiencias diseñadas para convivir en armonía` | `Nuestros Servicios` / `Todo lo que puedes incluir en tu celebración` | Lenguaje cercano, comercial y sin tecnicismos. |
| **Aurevia Invite** | `Invitaciones digitales de estética editorial` · `Tres colecciones curadas...` | `Tu invitación digital personalizada.` + ejemplo práctico de WhatsApp, fotos, mapa y horario. | Explicar el beneficio real con una situación cotidiana. |
| **Aurevia Guest** | `RSVP privado, mesas y recepción QR` · `Enlaces personalizados con token único revocable...` | `Organiza a tus invitados sin complicaciones.` + ejemplo de confirmación por WhatsApp en boda y control de mesas. | Eliminar `RSVP` y `token único revocable`; explicar cómo ahorra llamadas y desorden. |
| **Aurevia Memories** | `Álbum colaborativo y libro de dedicatorias` · `Carga móvil directa con QR...` | `Todos tus recuerdos en un solo lugar.` + ejemplo de XV años con fotos reunidas en una sola galería. | Vender el recuerdo emocional, no la mecánica de carga. |
| **Aurevia Play** | `Competencias y juegos en vivo desde el celular` · `Trivia Live con temporizador en servidor, anti-duplicados en PostgreSQL...` | `Diversión para todos tus invitados.` + ejemplo de fiesta donde cada mesa compite y vota por canciones. | Eliminar `PostgreSQL`, `temporizador en servidor`, `Live Buzzer` y `QR Hunter` de la vista comercial. |
| **Aurevia Live** | `Control Center y pantalla gigante sincronizada` · `Consola PREVIEW / PROGRAM... 1080p/4K` | `Lleva la celebración a la pantalla gigante.` + explicación visual de fotos, dedicatorias y ruleta en el salón. | Eliminar jerga audiovisual (`PREVIEW / PROGRAM`, `1080p/4K`, `Control Center`). |
| **Cómo funciona** | Lista de texto simple de 4 pasos al final de la página | Sección visual de **5 pasos con fotografías editoriales** (`Cuéntanos cómo será tu evento`, `Personalizamos tu experiencia`, `Comparte tu invitación`, `Disfruta tu celebración`, `Conserva tus recuerdos`). | Mostrar el proceso completo de forma aspiracional, visual y fácil de seguir. |
| **Bloque de Ejemplos** | No existía bloque visual de ejemplos en la página principal | Tres tarjetas con llamados claros: `Vive la experiencia de una boda`, `Descubre unos XV años diferentes`, `Explora una celebración de cumpleaños`. | Permitir probar las 3 celebraciones directamente desde la página principal. |
| **Paquetes Comerciales** | Textos técnicos desde semilla (`entitlements`, `1080p/4K`, `PREVIEW/PROGRAM`, `ZIP`) sin mostrar vigencia ni capacidad unificada | Descripciones orientadas a beneficios, límites visibles (`Hasta X invitados`, `Espacio de almacenamiento`, `X días de acceso`), sin precios alterados ni jerga técnica. | Dar total transparencia sobre qué incluye cada plan y sus límites reales. |
| **Cotizador** | `Cotizador Oficial` / `Generar Cotización Oficial` / `Validando precios...` | `Cotizador en Línea` / `Crear mi Cotización` / `Calculando propuesta...` | Tono más amable y natural para el cliente final. |
| **Preguntas Frecuentes** | 4 preguntas básicas | 12 preguntas completas verificadas contra el funcionamiento real (sin apps, WhatsApp, confirmación, QR, fotos, juegos, internet, vigencia, paquetes, equipos, contratación y soporte). | Resolver todas las objeciones habituales de padres, parejas y organizadores. |

---

## 2. Centro de Ejemplos (`src/features/public/DemoHubPage.tsx`)

| Elemento | Texto Anterior | Texto Nuevo | Motivo del Cambio |
| :--- | :--- | :--- | :--- |
| **Encabezado** | `Showroom Digital · Sesiones Aisladas` | `Ejemplos Reales · Prueba Sin Compromiso` | Eliminar `Showroom` y `Sesiones Aisladas` (jerga técnica). |
| **Título** | `Explora cada celebración de principio a fin` | `Conoce cómo vivirán tus invitados cada momento` | Enfocar el texto en la experiencia del invitado. |
| **Botones de cada evento** | `Explorar Evento Completo` (genérico en los 3) | `Vive la experiencia de una boda` · `Descubre unos XV años diferentes` · `Explora una celebración de cumpleaños` | Llamados a la acción específicos y emocionales para cada celebración. |
| **Etiquetas de funciones** | `Invitación & RSVP`, `Memories & Firmas`, `Trivia, Bingo & Ruleta`, `Cabina DJ` | `Invitación y Confirmación`, `Mi Mesa y Pase QR`, `Fotos y Dedicatorias`, `Juegos y Ruleta`, `Cabina Musical`, `Pantalla Gigante` | Español claro y uniforme sin anglicismos innecesarios. |

---

## 3. Portal Interactivo de Ejemplo (`src/features/demo/DemoEventPortalPage.tsx`) y Pantalla (`src/features/demo/DemoBigScreenPage.tsx`)

| Elemento | Texto Anterior | Texto Nuevo | Motivo del Cambio |
| :--- | :--- | :--- | :--- |
| **Barra superior** | `Showroom` · `Modo Demo Aislado` · `Antes / Durante / Después` · `Recorrido` · `Reiniciar` | `Otros ejemplos` · `Modo de Prueba Interactivo` · `Antes del evento / Durante la fiesta / Después` · `Guía paso a paso` · `Reiniciar prueba` | Hacer evidente qué significa cada control para alguien que entra por primera vez. |
| **Instrucciones y retorno** | Sin instrucciones breves ni botón fijo para volver a la invitación dentro de cada pestaña | Instrucción breve al inicio de cada actividad + botón `Volver a la invitación` visible en todas las secciones secundarias. | Evitar que el visitante se pierda dentro de las pruebas. |
| **Nombres de juegos** | `Trivia Live`, `Ruleta VIP (Sorteo)`, `Live Buzzer`, `QR Hunter · Estaciones`, `Cabina DJ Interactiva` | `Preguntas sobre los Anfitriones`, `Ruleta de Premios`, `Botón Rápido de Concurso`, `Búsqueda de Códigos QR en el Salón`, `Cabina Musical Interactiva` | Explicar de inmediato de qué trata cada juego sin usar nombres en inglés. |
| **Pantalla Gigante** | `Volver al Portal` · `Pantalla Demo Sincronizada` · `Escena QR` | `Volver a la invitación de prueba` · `Pantalla Gigante de Prueba` · `Código QR para Fotos` | Claridad inmediata al probar la pantalla en otra pestaña. |

---

## 4. Páginas Legales (`src/features/commercial/pages/LegalPages.tsx`)

| Sección | Texto Anterior | Texto Nuevo | Motivo del Cambio |
| :--- | :--- | :--- | :--- |
| **Privacidad** | `buckets privados con acceso mediante URLs firmadas temporales y pasan por flujo de moderación` | `almacenamiento privado con acceso seguro y pasan por revisión del anfitrión` | Mantener precisión legal sin jerga de infraestructura (`buckets`, `URLs firmadas`). |
| **Términos** | `módulos tecnológicos contratados, la cuota de almacenamiento... experiencias en tiempo real` | `servicios contratados, la capacidad de almacenamiento para fotografías... experiencias en vivo` | Lenguaje claro para el cliente que contrata. |


---

## 5. Sección «Cómo Funciona» (`src/features/public/HomePage.tsx`)

| Paso | Título | Descripción | Imagen |
| :--- | :--- | :--- | :--- |
| 01 | Cuéntanos cómo será tu evento. | Eliges el tipo de celebración, la fecha aproximada y los servicios que quieres incluir. En minutos obtienes una cotización clara en pesos colombianos. | `step-1-cuentanos.jpg` |
| 02 | Personalizamos tu experiencia. | Adaptamos tu invitación con tus fotografías, colores, horario, ubicación, lista de invitados y actividades para que refleje el estilo de tu fiesta. | `step-2-personalizamos.jpg` |
| 03 | Comparte tu invitación. | Envías el enlace personalizado por WhatsApp a cada familia o invitado. Ellos confirman su asistencia en segundos desde su celular, sin descargar nada. | `step-3-comparte.jpg` |
| 04 | Disfruta tu celebración. | El día de la fiesta tus invitados ubican su mesa, suben fotos, participan en juegos por puntos, piden música y ven los mejores momentos en pantalla. | `step-4-disfruta.jpg` |
| 05 | Conserva tus recuerdos. | Al terminar el evento encuentras reunidas todas las fotografías y dedicatorias en un álbum privado, listo para ver en familia y descargar completo. | `step-5-conserva.jpg` |

> **Nota:** Esta sección no existía antes. Se creó desde cero con fotografías editoriales generadas específicamente para Aurevia.

---

## 6. Preguntas Frecuentes (`src/features/public/HomePage.tsx`)

Se incorporaron **12 preguntas frecuentes** verificadas contra el funcionamiento real de la plataforma:

1. ¿Necesito instalar alguna aplicación?
2. ¿Cómo comparto la invitación con mis invitados?
3. ¿Cómo confirman la asistencia mis invitados?
4. ¿Cómo funcionan los códigos QR en las mesas?
5. ¿Cómo comparten fotos los invitados?
6. ¿Qué juegos se pueden hacer durante la fiesta?
7. ¿Y si el salón no tiene internet o la señal falla?
8. ¿Cuánto tiempo se conservan las fotos y el álbum?
9. ¿Qué incluye cada plan?
10. ¿Necesito alquilar equipos audiovisuales especiales?
11. ¿Cómo puedo contratar?
12. ¿Cómo solicito soporte si tengo dudas?

> **Nota:** Antes solo había 4 preguntas básicas. Todas las respuestas reflejan el comportamiento real de la plataforma.

---

## 7. Paquetes Comerciales (`src/features/public/HomePage.tsx`)

| Paquete | Descripción anterior (resumen) | Descripción nueva (resumen) | Motivo del cambio |
| :--- | :--- | :--- | :--- |
| **Essential** | Texto genérico del seed técnico con `entitlements` | `Tu invitación digital elegante y la lista de confirmados bajo control.` + 3 beneficios concretos. | Lenguaje orientado a beneficios para el cliente. |
| **Memories** | Referencia a `buckets`, `carga directa` | `Invitación completa más el álbum de fotos y libro de dedicatorias de tus invitados.` + 4 beneficios. | Eliminar terminología de infraestructura. |
| **Experience** | Lista técnica con `1080p/4K`, `PostgreSQL` | `Suma juegos interactivos, concursos por mesas y cabina musical a tu celebración.` + beneficios claros. | Vender la experiencia, no la tecnología. |
| **Signature** | `PREVIEW/PROGRAM`, `Control Center`, `ZIP` | `La experiencia completa con pantalla gigante y control audiovisual total.` + beneficios completos. | Texto comercial premium sin jerga audiovisual. |

> **Nota:** Los precios no fueron modificados en ningún caso.

---

## 8. Resumen de Cambios por Archivo

| Archivo | Cambios realizados |
| :--- | :--- |
| `src/features/public/HomePage.tsx` | Navegación, Hero, Servicios, Cómo Funciona (5 pasos con fotos), Ejemplos, Paquetes, Cotizador, FAQ (12 preguntas). |
| `src/features/public/DemoHubPage.tsx` | Encabezado, título, botones por evento, etiquetas de funciones. |
| `src/features/demo/DemoEventPortalPage.tsx` | Barra superior, instrucciones, nombres de juegos, botón de retorno. |
| `src/features/demo/DemoBigScreenPage.tsx` | Título de pantalla, botones, escena QR. |
| `src/features/commercial/pages/LegalPages.tsx` | Privacidad y Términos: eliminación de jerga técnica (`buckets`, `URLs firmadas`, `módulos tecnológicos`). |
| `public/images/steps/` | 5 imágenes editoriales generadas: `step-1-cuentanos.jpg` a `step-5-conserva.jpg`. |

---

## 9. Estado del Despliegue

| Fecha | Acción | Resultado |
| :--- | :--- | :--- |
| 2026-11-26 | `npm run build` (TypeScript + Vite) | ✅ Compilación exitosa — 2238 módulos, sin errores. |
| 2026-11-26 | Despliegue a Netlify (site ID `dbf7c024-7382-4ca1-aa6b-980fa61200ff`) | ✅ Deploy iniciado — ID: `6b088c230f1c028b89b1d6b8`. |
| 2026-11-26 | URL de seguimiento | [Ver progreso del deploy](https://app.netlify.com/sites/dbf7c024-7382-4ca1-aa6b-980fa61200ff/deploys/6b088c230f1c028b89b1d6b8) |

---

## 10. Criterios de Estilo Aplicados

- ✅ Español colombiano cercano, elegante y profesional.
- ✅ Sin términos en inglés innecesarios (eliminados: Showroom, RSVP, Live Buzzer, QR Hunter, Control Center).
- ✅ Sin jerga técnica visible para el cliente (eliminados: PostgreSQL, buckets, URLs firmadas, tokens, 1080p/4K).
- ✅ Ejemplos prácticos con situaciones reales (bodas, XV años, cumpleaños).
- ✅ Estética Modern Luxury y Editorial Design conservada.
- ✅ Párrafos cortos, botones claros y contraste suficiente para lectura móvil.
- ✅ No se prometen funcionalidades que no existen.
- ✅ No se modificaron precios ni lógica de juegos.
- ✅ No se alteró la base de datos.
