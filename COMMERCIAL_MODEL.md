# AUREVIA — Modelo Comercial & Operación (Colombia)

Los precios públicos de lanzamiento son Invita $50.000, Recuerda $80.000 y Celebra $130.000 COP. El [estado de lanzamiento](RELEASE_REPORT.md) registra la sincronización del cotizador. Las tarifas incluidas más abajo corresponden al historial del modelo comercial.

## 1. Catálogo de Productos
1. **Aurevia Invite:** Invitaciones digitales editoriales (Luxury Classic, Royal Emerald, Golden Night).
2. **Aurevia Guest:** Enlaces privados con token revocable, RSVP con cupos, mesas y check-in QR.
3. **Aurevia Memories:** Carga móvil de fotos por mesa, moderación, libro de firmas táctil y descarga ZIP.
4. **Aurevia Play:** Trivia Live, Batalla de Mesas, Bingo Fotográfico 3×3, Ruleta VIP, Cabina DJ, Live Buzzer y QR Hunter.
5. **Aurevia Live:** Control Center PREVIEW/PROGRAM, Pantalla Gigante 1080p/4K y Panel Auxiliar DJ.

## 2. Paquetes Configurables (`commercial_packages`)
Los valores viven en PostgreSQL y son editables desde `/admin/commercial`:
- **Essential (`79.900 COP`):** Invite + Guest (hasta 80 invitados, 90 días).
- **Memories (`149.900 COP`):** Essential + Memories (hasta 150 invitados, 250 MB, 180 días).
- **Experience (`249.900 COP`):** Memories + Play (hasta 250 invitados, 500 MB, 270 días).
- **Signature (`399.900 COP`):** Ecosistema completo + Live (hasta 500 invitados, 1 GB, 365 días).

## 3. Flujo Operativo de Contratación
1. El cliente cotiza en `/` (validación en servidor vía `create_verified_quote`), descarga su PDF (`AUR-XXXXXX`) y envía el resumen preconfigurado por WhatsApp.
2. El propietario registra el cliente en `/admin/commercial` (CRM), crea la orden y registra anticipos/abonos manuales (Nequi, Daviplata, Transferencia, Efectivo).
3. Al confirmar el pedido, se vincula el evento y se ejecuta `activate_event_entitlements_from_package` para habilitar módulos y cuotas reales.
