# AUREVIA — Manual de Operación para el Propietario

Este manual explica paso a paso cómo operar tu plataforma sin necesidad de conocimientos de programación.

---

## 1. Acceso al Panel Administrativo
1. Ingresa a `/admin/login` (en tu sitio Netlify o en `http://192.168.80.28:5173/admin/login`).
2. Inicia sesión con tu correo autorizado (`braiiner429@gmail.com`).
3. Desde la barra superior puedes navegar entre **Eventos**, **Nuevo Evento**, **Comercial & CRM**, **Storage** y **Ayuda**.

## 2. Cómo crear tu primer evento comercial
1. (Opcional recomendado) Ve a **Comercial & CRM** (`/admin/commercial`), registra al cliente y su orden de pedido con el anticipo recibido (Nequi, Daviplata o Transferencia).
2. Ve a **Nuevo Evento** (`/admin/events/new`).
3. Elige el tipo de evento, escribe el título, define el enlace corto (`slug`), selecciona la plantilla (**Luxury Classic**, **Royal Emerald** o **Golden Night**) y guarda.
4. Si creaste una orden en **Comercial & CRM**, selecciona tu evento y pulsa **Activar Paquete** para habilitar automáticamente sus módulos y cuota de almacenamiento.

## 3. Cómo personalizar y publicar una invitación
1. Entra al evento desde **Eventos** (`/admin`).
2. En **Editor Visual & Plantillas**, modifica portada, fecha, ubicación (Google Maps/Waze), vestuario, cronograma y colores mientras ves la vista previa en vivo.
3. Pulsa **Guardar Borrador** y luego **Publicar** para que quede visible en `/e/<slug>`.

## 4. Cómo registrar invitados, entregar enlaces y asignar mesas
1. En la pestaña **Invitados & RSVP**, crea grupos o importa un archivo Excel/CSV.
2. Copia el enlace personalizado (`?t=...`) o envíalo por WhatsApp con un clic.
3. En la pestaña **Mesas**, crea las mesas del salón y asigna cada invitado confirmado.
4. El día del evento, abre **Check-in / Recepción** (`/admin/events/<id>/checkin`) en tu celular o iPad para escanear los pases QR en la puerta.

## 5. Cómo activar juegos y moderar fotografías
- **Juegos:** Pulsa **AUREVIA PLAY** en el Director del evento (`/admin/events/<id>/play`), sincroniza las mesas, crea actividades (Trivia, Bingo, Ruleta, Cabina DJ, etc.) y cámbialas a estado **Activa**.
- **Fotografías:** Entra a **Memories & QR** dentro del Director para descargar las tarjetas QR de cada mesa y aprobar o rechazar las fotos que suben los invitados.

## 6. Cómo usar el iPad como Director y conectar una Pantalla Gigante
1. En el televisor o computador conectado al proyector del salón, abre `/screen` (aparecerá un código de 6 dígitos) o directamente `/screen/<slug>`.
2. En tu iPad o computador de control, entra a **Control Center LIVE** (`/admin/events/<id>/live`).
3. En la pestaña **Pantallas Vinculadas**, introduce el código de 6 dígitos para emparejar la pantalla.
4. Usa el monitor **PREVIEW** para preparar la siguiente escena y pulsa **Enviar a Pantalla (PROGRAM)** para proyectarla. Si ocurre algún imprevisto, usa el botón rojo **Pantalla Negra**.

## 7. Cómo finalizar, descargar recuerdos y respaldar
1. Al terminar la celebración, entra a **Storage** (`/admin/storage`) o al **Álbum Privado** del evento y pulsa **Exportar Lote ZIP** para descargar todas las fotografías originales.
2. Archiva el evento desde **Storage Manager** si ya finalizó su vigencia.
3. Revisa [BACKUP_AND_RECOVERY.md](./BACKUP_AND_RECOVERY.md) para descargar periódicamente tu respaldo de base de datos.

## 8. Solución de problemas frecuentes
- **"No cargan los datos tras varios días sin usar la web":** Entra al Dashboard de Supabase y verifica si el proyecto Free se pausó por inactividad; pulsa *Restore project*.
- **"El invitado no ve las fotos que subió":** Recuerda que las fotos entran en estado *Pendiente* hasta que las apruebes en Moderación.
- **"La pantalla gigante perdió internet":** Mantendrá la última escena segura y se actualizará sola en cuanto vuelva la conexión.
