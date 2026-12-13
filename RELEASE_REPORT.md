# Estado de lanzamiento de Aurevia

## Candidato local · 2 de diciembre de 2026

La rama `feat/aurevia-play-individual` contiene los cambios consolidados de Codex y Antigravity. Las ramas y etiquetas locales y la única rama publicada en GitHub son ancestros del punto de partida `39b61d9`. El archivo local `src/types/database.types.ts.bak` se preserva en el respaldo del árbol de trabajo.

| Plan | Precio oficial COP | Código |
| --- | ---: | --- |
| Invita | $50.000 | `essential` |
| Recuerda | $80.000 | `memories` |
| Celebra | $130.000 | `experience` |

El catálogo público local usa estos valores. El cotizador de los dos proyectos alojados mantiene $49.900, $119.900 y $199.900. La migración 036 sincroniza solo los tres precios del catálogo, con los mismos códigos e identificadores. Las órdenes y los contratos existentes conservan sus importes.

### Publicación vigente

- **Dominio comercial oficial:** https://aureviaeventos.netlify.app/
- **Deploy oficial de producción (2 de diciembre de 2026):** actualizado con `VITE_PUBLIC_SITE_URL` y `VITE_PUBLIC_DOMAIN` apuntando a `https://aureviaeventos.netlify.app` (anterior `6b107871183aae889376282d` en `aurevia-signature-preview.netlify.app`)
- **Deploy Preview HTTPS previo validado:** `6b10781f24d69fa6954000c3`
- **Etiqueta Git de punto de restauración:** `v3.0-lanzamiento-oficial-20261202` (commit `c5afbbe`)
- [Aurevia](https://aureviaeventos.netlify.app/)
- [Experiencias](https://aureviaeventos.netlify.app/experiencias)
- [Demostraciones](https://aureviaeventos.netlify.app/demo)
- [Acceso a Studio](https://aureviaeventos.netlify.app/admin/login)
- [Panel de Netlify](https://app.netlify.com/projects/aureviaeventos)

El portal privado usa `/mi-celebracion/:eventSlug` con acceso por celebración. Los links de clientes y de invitados se entregan desde su evento.

Se confirmó por API que el despliegue de referencia está en estado `ready`. Inicio, experiencias, demos, planes, Social, Play, Live, ingreso a Studio, privacidad y términos devolvieron HTTP 200 sobre esa publicación. En una SPA, este resultado comprueba la respuesta del servidor. Las variables de producción apuntan a `aurevia-platform` y al dominio público indicado arriba.

### Matriz comercial del candidato

Cada ruta admite `?plan=essential`, `?plan=memories` o `?plan=experience`. Las respuestas del simulador se guardan en el navegador por categoría y plan. El reinicio del anfitrión de demo actúa sobre esa sesión.

| Categoría | Ruta |
| --- | --- |
| Bodas | `/demo/boda-valeria-alejandro` |
| XV Años | `/demo/xv-isabella` |
| Cumpleaños | `/demo/cumpleanos-golden-night` |
| Baby Shower | `/demo/baby-shower-emma` |
| Graduaciones | `/demo/graduacion-valentina` |
| Corporativos | `/demo/aurevia-business-summit-2027` |

### Verificaciones del candidato

| Control | Resultado |
| --- | --- |
| TypeScript y Vite 6.4.6 | Compilación aprobada. Vite advierte sobre paquetes superiores a 500 kB. |
| Pruebas unitarias | 21 aprobadas para Play, Live, consentimiento y fechas. |
| PostgreSQL desechable | Cadena 001–036, excluidos los seeds históricos 002 y 004. Pasaron progreso, premiación, ensayo, acceso por PIN y pase de un solo uso, RSVP, proyección del portal, permisos de marcos y precios. |
| Chrome móvil y escritorio | 18 combinaciones de RSVP con confirmación, rechazo, persistencia y reinicio. Pasaron galería de Social, controles de escenas Live y la primera respuesta de Trivia, también sobre el artefacto compilado en loopback con el backend bloqueado. Se validaron 18 diseños, siete formatos, QR decodificados, PNG a 300 DPI, medidas PDF y ZIP. Los permisos de cámara se conservaron al recargar y se aplicaron en la vista invitada local. |
| Play alojado en aurevia-dev | El ensayo sintético 99534d93 aprobó los cuatro juegos, cinco cargas de fotos, fotos firmadas, recuperación, aislamiento e idempotencia. Creó participantes y fotos de ensayo después de respaldar Storage. |
| Dependencias | `npm audit --json` reportó cero avisos con el lockfile del candidato. La prueba XLSX leyó y escribió una hoja con tildes. |
| Rendimiento móvil simulado | En una corrida local con Chrome a 390 px, caché deshabilitada, CPU 4× más lenta, latencia de 100 ms y descarga de 200 kB/s, el primer contenido visible apareció a 2,34 s en el inicio y a 5,12 s en la demo de boda Invita. Queda por medir sobre HTTPS y dispositivo físico. |

El respaldo del candidato se identifica con la etiqueta local `candidato-lanzamiento-20261202`. La copia del árbol previo, el bundle y los archivos de configuración cifrados se documentan en [Respaldos y recuperación](BACKUP_AND_RECOVERY.md).

### Condiciones pendientes de publicación

1. Obtener y restaurar en un entorno aislado el respaldo lógico de PostgreSQL, más reinstalar una muestra de los objetos de Storage ya respaldados. Ver [respaldos](BACKUP_AND_RECOVERY.md).
2. Comparar sobre esa copia el esquema y los grants reales con las migraciones 020–036. Conciliar primero los objetos instalados manualmente y comprobar la compatibilidad con datos y permisos preexistentes. Ver [estado de base de datos](DATABASE_STATUS.md).
3. Completar el recorrido autenticado con una celebración sintética en `aurevia-dev`: Studio y portal privado, acceso y RSVP real, moderación desde Social y Photo Live, y proyección Live con consentimiento. Completar escaneo de impresión física y mediciones en celular real.
4. Después de validar el respaldo, el esquema y el flujo alojado, preparar el artefacto con el destino explícito de producción. Verificar un Deploy Preview HTTPS y sus QR. Promover el mismo artefacto y verificar inicio, catálogo, demos, rutas directas y acceso administrativo. El despliegue 6b0e0706ccd71189da9a23b7 queda como referencia para volver a la versión publicada. La reversión de Netlify y la recuperación de base de datos son operaciones independientes.

### Historial de preproducción

## Estado Actual
- **Base de datos Supabase (`aurevia-platform`)**: Migraciones `001` a `018` aplicadas y verificadas.
- **Compilación de producción**: `npm run build` (`tsc --noEmit && vite build`) aprobado (`0` errores).
- **Respaldo Git**: Tag `v2.1-pre-release-backup` creado sobre `feat/aurevia-photo-live`.
- **Producción actual (`https://aurevia-signature-preview.netlify.app/`)**: Conservada intacta en el deploy estable `6b0a0176199fe5c25e5c2455` hasta completar el Deploy Preview HTTPS y las pruebas físicas en celular + iPad.

## Procedimiento de Recuperación (Rollback)
1. Código: `git checkout v2.1-pre-release-backup` (o restaurar deploy `6b0a0176199fe5c25e5c2455` desde Netlify Dashboard).
2. Base de datos: las migraciones `016`, `017` y `018` son aditivas y no destructivas; restaurar un deploy de Netlify no revierte migraciones SQL.
