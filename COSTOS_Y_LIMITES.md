# AUREVIA — Costos Reales, Límites y Escenarios de Crecimiento

## 1. Planes Actuales Contratados (Verificados el 26/11/2026)

### A. Supabase (`aurevia-platform` · `xaqlpbtobdnqpooostfd`) — **Plan Free ($0 USD/mes)**
- **Base de datos PostgreSQL:** 500 MB máximo · 500 MB RAM compartida.
- **Storage (fotografías):** **1 GB** total across buckets · Máximo 50 MB por archivo (AUREVIA limita a 10 MB).
- **Transferencia (Egress):** 10 GB/mes (5 GB DB + 5 GB Storage cached).
- **Realtime:** ~200 conexiones simultáneas pico y ~2 millones de mensajes/mes.
- **Auth:** Hasta 50,000 usuarios activos mensuales (incluye anónimos).
- **Restricción crítica:** Pausa automática tras **7 días de inactividad** y **sin backups automáticos**.

### B. Netlify (`braiiner-stk` · creado Nov 2026) — **Plan Free ($0 USD/mes)**
- **Sistema actual de créditos (cuentas post-Sept 2025):** **300 créditos/mes** gratuitos sin tarjeta de crédito.
- **Consumo aproximado:** 15 créditos por deploy de producción (~20 deploys/mes), 20 créditos por GB de ancho de banda (~15 GB/mes si no hay otros usos), 2 créditos por 10,000 peticiones web.

---

## 2. Escenarios de Referencia (Estimaciones Operativas)

> **Nota:** Los costos mensuales son reales según tarifas públicas vigentes de Supabase Pro ($25 USD/mes) y Netlify Pro (~$19 USD/mes cuando se superen los créditos gratuitos); los consumos por evento son **estimaciones** basadas en ~150 invitados y ~150 MB de fotos comprimidas por evento activo.

| Escenario | Storage Estimado | Realtime Simultáneo | Plan Supabase Recomendado | Plan Netlify Recomendado | Costo Fijo Mensual Estimado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1 evento** (Piloto) | ~150 MB | 30–120 conexiones | **Free** ($0) | **Free** ($0) | **$0 USD/mes** |
| **10 eventos** (activos/recientes) | ~1.5 GB (supera 1 GB Free) | 100–200 | **Pro** ($25 USD/mes, incluye 100 GB Storage + backups diarios) | **Free** ($0) o Pro | **$25 USD/mes** |
| **25 eventos** | ~3.75 GB | 200–400 | **Pro** ($25 USD/mes) | **Free / Pro** ($19 USD) | **$25 – $44 USD/mes** |
| **50 eventos** | ~7.5 GB | 300–500 (requiere gestión) | **Pro** ($25 USD/mes) | **Pro** ($19 USD/mes) | **$44 USD/mes** |
| **100 eventos** | ~15 GB (archivar eventos pasados) | >500 pico | **Pro** ($25 USD/mes + revisión egresos) | **Pro** ($19 USD/mes) | **$44 – $70 USD/mes** |

*Recomendación comercial:* Al superar 3–4 eventos simultáneos con álbumes Memories activos, conviene pasar a **Supabase Pro ($25 USD/mes)** principalmente por los **100 GB de Storage** y los **backups automáticos diarios**.
