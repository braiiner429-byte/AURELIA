# AUREVIA — Rediseño Comercial V2

Este reporte conserva la oferta del 27 de noviembre de 2026. Los tres planes públicos y los precios de lanzamiento están en el [estado de lanzamiento](RELEASE_REPORT.md).

**Fecha:** 27 de noviembre de 2026  
**Sitio:** `https://aurevia-signature-preview.netlify.app/`

## 1. Propuesta de Valor por Paquete (Lenguaje Emocional)

| Plan | Precio (COP) | Título Comercial | Propuesta Principal | Marcos |
| :--- | :--- | :--- | :--- | :--- |
| **Invita** | `$49.900` | Enamora desde la primera invitación. | Apertura animada, música, ubicaciones, cronograma, vestuario, regalos y confirmación de asistencia. | — |
| **Recuerda** | `$119.900` | Que ningún momento se pierda. | Invita + cabina fotográfica, galería que crece en vivo, mensajes de voz, libro de firmas, QR y descarga. | 3 |
| **Celebra** *(Recomendado)* | `$199.900` | Una fiesta donde todos son protagonistas. | Recuerda + consulta de mesa, ingreso QR, todos los juegos, votaciones musicales y tabla de puntos. | 5 |
| **Impresiona** | `$349.900` | Una celebración digna de un gran espectáculo. | Celebra + pantalla gigante sincronizada, mosaico en vivo, premiaciones, hora loca y sesión técnica previa. | 8 |

## 2. Arquitectura de Dos Niveles en `#paquetes`
- **Primer Nivel (`PlansShowcaseSection.tsx`):** 4 tarjetas compactas diferenciadas visualmente (Invita marfil/dorado, Recuerda tonos cálidos, Celebra esmeralda/dorado con etiqueta `Recomendado`, Impresiona negro/dorado) con botón **Ver demostración**, **Conocer todos los beneficios** y **Solicitar cotización**.
- **Segundo Nivel:** Panel expandible con explicación en lenguaje humano, ilustración visual del flujo de cada paquete y desplegable transparente **Detalles del servicio**.
- **Asesor Comercial Interactivo (`CommercialAdvisorSection.tsx`):** Sección *¿Cómo sueñas tu celebración?* basada en reglas deterministas (sin IA) que recomienda el paquete mínimo exacto sin encarecer innecesariamente.
- **Fuente única de verdad:** `src/features/commercial/commercialCatalog.ts`.
