# AUREVIA — Procedimiento de Respaldos y Recuperación

> **Advertencia importante:** En el plan **Supabase Free**, no existen respaldos automáticos diarios ni Point-in-Time Recovery (PITR). Los respaldos deben ejecutarse manualmente antes de eventos importantes o cambios mayores.

## 1. Qué se debe respaldar y cómo hacerlo

| Activo | Dónde vive | Cómo respaldar manualmente | Qué NO incluye |
| :--- | :--- | :--- | :--- |
| **Código fuente y Migraciones** | PC local + GitHub (`AURELIA`) | `git add -A && git commit -m "..." && git push` | Archivos `.env.local` ni secretos |
| **Base de Datos PostgreSQL** | Supabase (`xaqlpbtobdnqpooostfd`) | `npx supabase db dump -f backup_aurevia.sql` (o desde Dashboard Supabase) | Archivos binarios de Storage |
| **Fotografías de Eventos** | Bucket `aurevia-memories` y `aurevia-private` | Descarga por lotes ZIP desde **Storage Manager** (`/admin/storage`) o **Álbum Privado** | Datos de tablas SQL |
| **Listas de Invitados / Ranking** | PostgreSQL | Exportación a `.xlsx` / `.csv` desde **Invitados** y **Ranking** | Fotos originales |
| **Configuración de Despliegue** | `netlify.toml` + Variables Netlify | `netlify.toml` versionado en Git + captura de variables públicas `VITE_*` | Secretos de Supabase |

## 2. Reglas de Seguridad en Respaldos
- Nunca subas archivos `.env.local` ni `service_role` keys a GitHub.
- Guarda los respaldos `.sql` y archivos `.zip` de fotos de clientes en un disco local cifrado o almacenamiento privado del negocio.

## 3. Prueba de Restauración Segura
- Nunca pruebes restaurar un dump SQL sobre la base de producción (`xaqlpbtobdnqpooostfd`) con eventos activos.
- Para validar un respaldo, crea un proyecto temporal de pruebas en Supabase o usa una base PostgreSQL local aislada e importa `backup_aurevia.sql`.
