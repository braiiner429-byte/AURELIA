# AUREVIA — Checklist de Evento Piloto (End-to-End)

Checklist operativo para simular y validar una celebración completa antes de operación comercial real:

- [x] **1. Contacto comercial:** Registro de cliente en `/admin/commercial` -> CRM Clientes.
- [x] **2. Cotización:** Generación en `/` con código `AUR-*` validado en servidor y descarga PDF.
- [x] **3. Contratación y anticipo manual:** Creación de orden y abono por Nequi/Transferencia en `/admin/commercial`.
- [x] **4. Creación y activación de evento:** Vinculación de orden -> `activate_event_entitlements_from_package`.
- [x] **5. Personalización de invitación:** Selección de plantilla y publicación en `/admin/events/:eventId`.
- [x] **6. Invitados, RSVP y mesas:** Importación/alta de grupo, enlace `?t=` y asignación de mesa.
- [x] **7. Check-in QR:** Validación de pase en recepción (`/admin/events/:eventId/checkin`).
- [x] **8. AUREVIA Memories:** Subida de foto por mesa (`?mesa=1`), moderación y dedicatoria con firma.
- [x] **9. AUREVIA PLAY:** Unión de invitados (`/e/:slug/play`), Reacciones Live, Trivia/Bingo/Cabina DJ y Ranking.
- [x] **10. AUREVIA LIVE:** Emparejamiento (`/screen`), Control Center PREVIEW/PROGRAM y proyección 16:9.
- [x] **11. Cierre y entrega:** Exportación ZIP del álbum privado en `/admin/events/:eventId/album`.
