# AUREVIA — Arquitectura Explicada en Español Sencillo

## 1. ¿Qué hace cada herramienta de tu plataforma?

- **React:** Es la tecnología que dibuja todas las pantallas que ven tus clientes, tus invitados y tú (botones, formularios, invitaciones, juegos y el panel administrativo).
- **Vite:** Es el empaquetador que convierte el código fuente de React y TypeScript en archivos rápidos y livianos para que carguen rápido en celulares y computadores.
- **Supabase:** Es el "cerebro" en la nube. Guarda la base de datos (PostgreSQL), controla quién puede entrar (Auth), protege los datos por evento (RLS), guarda las fotografías privadas (Storage) y sincroniza en vivo los juegos y pantallas gigantes (Realtime).
- **Netlify:** Es el servidor web donde vive publicada tu página en internet con HTTPS (`https://aurevia-demo-8cr5.netlify.app` y `https://aurevia-signature-preview.netlify.app`).
- **GitHub:** Es la caja fuerte donde se respalda el historial de tu código fuente (`https://github.com/braiiner429-byte/AURELIA.git`).
- **Antigravity:** Es el asistente de ingeniería que te ayudó a diseñar, programar, probar y documentar la plataforma desde tu computador.

---

## 2. Diagrama de Conexión General

```mermaid
flowchart LR
    U["Invitado (iPhone / Android / iPad)"] -->|"HTTPS"| N["Netlify (Frontend React + Vite)"]
    A["Administrador / Director (PC / iPad)"] -->|"HTTPS"| N
    S["Pantalla Gigante (TV / Proyector)"] -->|"HTTPS + Realtime"| N
    N -->|"Consultas y RPCs seguros"| SB["Supabase Cloud (PostgreSQL + RLS)"]
    N -->|"Subida/Descarga privada"| ST["Supabase Storage (aurevia-private / aurevia-memories)"]
    SB <-->|"WebSockets en vivo"| N
    DEV["Tu Computador (Código Local)"] -->|"Respaldo Git"| GH["GitHub (AURELIA)"]
```

---

## 3. ¿Qué sucede cuando...?

### A. Un invitado usa una funcionalidad (ej. sube una foto o responde una Trivia)
1. El celular del invitado descarga la pantalla desde **Netlify**.
2. Para seguridad, **Supabase** crea una sesión anónima temporal (sin pedir contraseña al invitado).
3. Si sube una foto, el celular primero la comprime y crea una miniatura, luego la envía al bucket privado `aurevia-memories` y registra los datos en PostgreSQL mediante una función segura (`RPC`).
4. Si responde en AUREVIA PLAY, el servidor verifica el reloj oficial (`NOW()`), valida que no haya respondido dos veces y suma los puntos.

### B. Apagas tu computador
- **En producción (Netlify + Supabase):** Todo sigue funcionando 100% normal para tus clientes, invitados, juegos y pantallas porque vive en la nube.
- **En tu red local (`192.168.80.28:5173`):** Ese enlace de pruebas locales sí se detiene cuando apagas tu PC o cierras Vite.

### C. Falla algún servicio
- **Falla internet en el salón:** La Pantalla Gigante conserva la última escena segura que tenía cargada y muestra un aviso discreto de reconexión; al volver internet se resincroniza con PostgreSQL. No funciona 100% offline.
- **Proyecto Supabase Free pausado por 7 días sin uso:** La web carga, pero las consultas a datos fallan hasta que entres a Supabase y pulses *Restore project*.
