# AUREVIA — Reporte de Demostraciones por Plan

La matriz comercial vigente tiene 18 combinaciones de seis categorías y tres planes. Las rutas y su verificación están en [Estado de lanzamiento](RELEASE_REPORT.md). El resto de este reporte conserva la descripción de las demos y los alias de la etapa anterior.

## 1. Rutas y Eventos de Demostración

| Plan | Ruta Principal | Evento de Demostración | Estilo Visual | Alias Compatibles |
| :--- | :--- | :--- | :--- | :--- |
| **Invita ($49.900)** | `/demo/invita` | Los XV de Isabella | Aurevia XV Glam | `/demo/invita/xv-glam` |
| **Recuerda ($119.900)** | `/demo/recuerda` | Boda de Valeria y Alejandro | Romantic Cinema | `/boda` (completa) |
| **Celebra ($199.900)** | `/demo/celebra` | Los XV de Isabella | Royal Fantasy | `/xv` (completa) |
| **Impresiona ($349.900)** | `/demo/impresiona` | Golden Night — 40 años | Golden Night | `/cumpleanos` (completa) |
| **Pantalla Impresiona** | `/demo/impresiona/pantalla` | Golden Night — Pantalla Gigante | Golden Night | `/cumpleanos/pantalla` |

## 2. Independencia entre Plan, Evento y Estilo Visual
- En `/demo/recuerda`, `/demo/celebra` y `/demo/impresiona`, el selector superior permite cambiar el estilo visual (`XV Glam`, `Romantic Cinema`, `Royal Fantasy`, `Golden Night`) **sin alterar** los permisos ni prestaciones del paquete contratado (`RESTRUCTURED_PLANS[planCode].permissions`).
- Las demostraciones mantienen aislamiento por `sessionStorage` y `BroadcastChannel` y nunca escriben en eventos reales de clientes.

## 3. Showroom Reestructurado (`/experiencias`)
- **Experiencias por Paquete:** Acceso directo a los 4 planes.
- **Estilos para tu Celebración:** Filtro por `Todos`, `Bodas`, `XV años`, `Cumpleaños`, `Aniversarios` y `Galas`.
