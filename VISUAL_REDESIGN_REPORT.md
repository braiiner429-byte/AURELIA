# AUREVIA — Informe de Rediseño Publicitario y Experiencia Cinematográfica

> **Rama de trabajo:** `feat/phase8-visual-redesign` (respaldo previo guardado en commit `89a9f03` sobre `feat/phase7-aurevia-signature`)  
> **Fecha:** 2026-11-26  
> **Alcance:** Exclusivo para página comercial principal, publicidad de servicios, showroom `/demo`, tres invitaciones de demostración y presentación visual de sus juegos. No se modificó el panel administrativo, eventos reales, autenticación, reglas de juegos ni base de datos Supabase.

---

## 1. Resumen Ejecutivo

Se transformó la presentación comercial de AUREVIA en una experiencia audiovisual editorial y cinematográfica manteniendo la identidad de marca (`#FAF8F3` Marfil, `#EDE5D8` Arena, `#B99A61` Oro Champaña, `#193B32` Esmeralda Profundo, `#202320` Grafito) y la tipografía editorial (`Cormorant Garamond`, `Cinzel`, `Manrope`).

---

## 2. Inventario de Efectos Implementados (`src/components/cinematic/`)

Todos los efectos viven exclusivamente en `src/components/cinematic/LightingEffects.tsx`, `src/components/cinematic/RevealOnScroll.tsx` y `src/index.css`. Se pausan automáticamente fuera del viewport mediante `IntersectionObserver` y respetan `prefers-reduced-motion` más un botón manual de control (`EffectsToggleButton`).

| Efecto | Implementación | Uso principal |
| :--- | :--- | :--- |
| **Golden Dust** | Canvas 2D ligero con `requestAnimationFrame` pausable | Portada principal y apertura XV Años |
| **Golden Bokeh** | Orbes desenfocados con transición suave CSS | Showroom `/demo`, Cotizador y Golden Night |
| **Crystal Light** | Capas de reflejo cristalino en desplazamiento lento | Sección de Demostraciones Interactivas |
| **Silk Motion** | Ondas orgánicas de seda mediante gradientes CSS | Sección Servicios y apertura Boda / Golden Night |
| **Metallic Shine** | Barrido diagonal metálico dorado en hover | Tarjetas destacadas y Showroom |
| **Ambient Glow** | Iluminación ambiental radial cálida | Hero, intros de demostración y cabeceras |
| **Petal Flow** | Pétalos blancos flotantes en caída suave | Demostración Boda — Romantic Cinema |
| **Cinematic Light** | Haces suaves de luz diagonal en barrido | Hero principal, Showroom e intros |
| **Soft Parallax** | Desplazamiento diferencial throttled por `rAF` | Tarjeta lateral del Hero y portadas del Showroom |
| **RevealOnScroll** | 6 variantes (`fade-up`, `fade-in`, `scale-subtle`, `slide-left`, `slide-right`, `curtain`) | Alternancia editorial en toda la página comercial |

---

## 3. Publicidad Visual de los Servicios (`ServiceShowcaseVisuals.tsx`)

Cada servicio cuenta ahora con una composición editorial alternada (texto + demostración visual animada en tiempo real):

1. **Aurevia Invite (Invitaciones digitales):** Celular animado con apertura de invitación, fotografía, cuenta regresiva y confirmación.
2. **Aurevia Guest (Gestión de invitados):** Confirmación familiar (3/3 cupos) con asignación automática de mesa y pase QR.
3. **Aurevia Memories (Fotografías colaborativas):** Fotografías llegando desde los celulares a una galería digital aprobada.
4. **Aurevia Play (Juegos interactivos):** Pregunta en vivo con barra de temporizador, respuesta correcta y barras de competencia por mesas.
5. **Cabina DJ:** Solicitudes musicales y barras de votación en movimiento.
6. **Aurevia Live (Pantalla gigante):** Proyección de salón con mosaico, dedicatoria y cuenta regresiva de hora loca.
7. **Recuerdos digitales:** Álbum privado con fotografía y dedicatoria firmada.

---

## 4. Showroom y Tres Invitaciones de Demostración

- **Showroom (`/demo` — `DemoHubPage.tsx`):** Galería cinematográfica con portadas fotográficas reales generadas en `public/images/editorial/`.
- **Enlaces de las tres invitaciones completas:**
  - **Boda Luxury Classic (Romantic Cinema):** `/demo/boda-valeria-alejandro` — Apertura con sobre sellado (`V & A`), desaparición de sello, solapa 3D, iluminación cálida, pétalos blancos y revelación secuencial.
  - **XV Años Royal Emerald (Royal Fantasy):** `/demo/xv-isabella` — Fondo esmeralda, partículas doradas, revelación progresiva del número `15`, detalles botánicos SVG y fotografía editorial intacta.
  - **Cumpleaños Golden Night:** `/demo/cumpleanos-golden-night` — Fondo negro grafito y oro metálico, bokeh nocturno y revelación elegante de los 40 años sin efectos infantiles.

### Presentación Visual de Juegos en Demos (`DemoEventPortalPage.tsx`)
- **Ruleta de Premios:** Rueda SVG giratoria con aceleración/desaceleración cúbica.
- **Botón Rápido de Concurso:** Onda expansiva luminosa y confirmación instantánea.
- **Cabina Musical:** Barras dinámicas proporcionales a los votos.
- **Tabla de Puntos (Ranking):** Podio Top 3 + barras de progreso animadas por mesa.

---

## 5. Inventario de Archivos Musicales y Licencias (`AmbientAudioControl.tsx`)

Se implementó la arquitectura completa de audio opcional (`AmbientAudioControl`) con:
- Sin reproducción automática sin interacción del usuario.
- Opción explícita de **"Entrar sin sonido"** en todas las introducciones cinematográficas.
- Control de volumen, *fade-in*, *fade-out*, repetición suave y detención automática al abandonar la experiencia.

**Estado actual de pistas autorizadas (Recurso Pendiente):**
No existen pistas MP3/OGG comerciales autorizadas en el repositorio. Para cumplir estrictamente con la política de derechos de autor, no se incluyeron pistas protegidas ni se presenta la música como funcional: al pulsar el control de audio sin pista cargada, el componente informa con transparencia qué pista está pendiente de incorporar:

| Ambiente | Ruta esperada en `public/audio/` | Estilo | Estado |
| :--- | :--- | :--- | :--- |
| Página comercial | `/audio/aurevia-commercial-lounge.mp3` | Ambient lounge sofisticado | Pendiente de archivo autorizado |
| Boda | `/audio/aurevia-wedding-piano.mp3` | Piano romántico y cuerdas | Pendiente de archivo autorizado |
| XV años | `/audio/aurevia-xv-orchestral.mp3` | Instrumental cinematográfico | Pendiente de archivo autorizado |
| Cumpleaños | `/audio/aurevia-golden-night.mp3` | Lounge moderno | Pendiente de archivo autorizado |

---

## 6. Rendimiento y Optimización

- Sin motores gráficos pesados (cero librerías externas adicionales).
- Todo basado en CSS Transitions/Animations, SVG, `IntersectionObserver` y un único Canvas 2D ligero pausable.
- Imágenes secundarias con `loading="lazy"`.
- Soporte nativo para `prefers-reduced-motion` + botón manual de reducción de efectos.

---

## 7. Pruebas Realizadas y Limitaciones

- **Compilación (`npm run build`):** Verificada con TypeScript (`tsc --noEmit`) y Vite bundling sin errores.
- **Limitaciones conocidas:**
  1. Los subagentes automáticos de navegación (`browser`) y `teamwork` alcanzaron límite de cuota (`HTTP 429 RESOURCE_EXHAUSTED`) durante esta sesión, por lo que no se pudieron capturar nuevas grabaciones automáticas de video/screenshots post-cambio desde el subagente; se recomienda revisión visual directa sobre la URL de vista previa desplegada en Netlify.
  2. Pistas de audio pendientes de carga en `public/audio/` con licencia comercial válida.
