# AUREVIA — Procedimiento de Respaldos y Recuperación

> **Advertencia importante:** En el plan **Supabase Free**, no existen respaldos automáticos diarios ni Point-in-Time Recovery (PITR). Los respaldos deben ejecutarse manualmente antes de eventos importantes o cambios mayores.

## 1. Qué se debe respaldar y cómo hacerlo

| Activo | Dónde vive | Cómo respaldar manualmente | Qué NO incluye |
| :--- | :--- | :--- | :--- |
| **Código, migraciones y gráficos** | PC local y GitHub (`AURELIA`) | Bundle de refs y copia del árbol de trabajo, con sumas SHA-256 y extracción de prueba | Secretos, dependencias reinstalables y compilaciones regenerables |
| **Base de datos PostgreSQL** | Supabase | Exportación lógica de esquema, datos y roles con acceso autorizado al destino explícito. Incluir Auth, metadatos de Storage y el historial de migraciones | Binarios de Storage |
| **Archivos de eventos** | Buckets `aurevia-memories` y `aurevia-private` | Inventario y exportación por bucket, conservando rutas, tamaños y sumas de verificación | Filas y permisos de PostgreSQL |
| **Listas de Invitados / Ranking** | PostgreSQL | Exportación a `.xlsx` / `.csv` desde **Invitados** y **Ranking** | Fotos originales |
| **Configuración de Despliegue** | `netlify.toml` + Variables Netlify | `netlify.toml` versionado en Git + captura de variables públicas `VITE_*` | Secretos de Supabase |

## 2. Reglas de Seguridad en Respaldos
- Nunca subas archivos `.env.local` ni `service_role` keys a GitHub.
- Guarda los respaldos `.sql` y archivos `.zip` de fotos de clientes en un disco local cifrado o almacenamiento privado del negocio.

## 3. Prueba de Restauración Segura
- Nunca pruebes restaurar un dump SQL sobre la base de producción (`xaqlpbtobdnqpooostfd`) con eventos activos.
- Para validar un respaldo, crea un proyecto temporal de pruebas en Supabase o usa una base PostgreSQL local aislada e importa `backup_aurevia.sql`.
- Comprueba el historial de migraciones, los recuentos de tablas, Auth, las referencias de Storage y una muestra de archivos descargados. Verifica RLS y grants antes de permitir acceso a la copia.

## 4. Punto de restauración del 2 de diciembre de 2026

El respaldo previo al cierre está en `%LOCALAPPDATA%\Aurevia\Respaldos\20261202-pre-cierre`. Contiene `historial.bundle` con todos los refs y `proyecto.tar` con el árbol previo, incluidos archivos pendientes y gráficos. Se extrajo el TAR a una carpeta separada y se comparó cada archivo por SHA-256. Los archivos de entorno locales, el vínculo de Netlify y el entorno efectivo de producción de Netlify se guardaron por separado con DPAPI y se verificaron bajo el perfil de Windows original. `SHA256.txt` registra las huellas del paquete.

Para recuperar el trabajo, clona `historial.bundle` en una carpeta nueva y extrae `proyecto.tar` sobre esa copia. El usuario original de Windows puede descifrar la configuración en la máquina autorizada. Los respaldos del candidato y el punto de reversión de Netlify se identifican en el [estado de lanzamiento](RELEASE_REPORT.md).

La copia de Storage previa al ensayo está en `%LOCALAPPDATA%\Aurevia\Respaldos\20261202-storage`, cifrada con EFS. Incluye 51 objetos de desarrollo y 73 de producción. Cada proyecto tiene un manifiesto con bucket, ruta original, UUID, tamaño y SHA-256. Los blobs se guardan por UUID. Para reconstruir una copia en un Supabase aislado, usa el manifiesto para recuperar nombres y verifica todos los tamaños y hashes antes de cargar los binarios.

Los dos destinos de Supabase reportaron cero respaldos físicos y PITR deshabilitado. La exportación lógica y su prueba de restauración requieren una conexión PostgreSQL existente con permiso de exportación. Guarda los dumps en almacenamiento privado cifrado. Las credenciales se administran fuera de Git y del chat.
