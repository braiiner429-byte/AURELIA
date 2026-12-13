# Estado de sesión

## Aurevia Lite · portada artística · 2026-12-04

- [Portada local](http://localhost:5174/lite) con boda, XV años y brindis del catálogo de demostración. Composición asimétrica, revelación escalonada, acercamiento suave y tres planos con desplazamientos independientes. `livingPhotography.ts` activa el movimiento que depende de la visibilidad y respeta la preferencia de movimiento reducido. La galería y las demás secciones quedan pendientes de aprobación de la portada.
- En Chrome 158 a 390×844, caché fría, gzip local, 1,6 Mbps, 150 ms de latencia y CPU 4×, la versión anterior transfirió 249,1 kB en 15 solicitudes. La nueva transfirió 267,7 kB en 17 solicitudes. JavaScript pasó de 56,7 a 57,1 kB, LCP de 0,72 a 0,90 s, carga de 1,11 a 1,21 s y CLS se mantuvo en 0. La medición observa los primeros diez segundos sin interacción.
- Chrome comprobó 320, 360, 390, 430, 768 y 1440 px, enlace a Invitaciones, selector de experiencia, pausa fuera de pantalla y movimiento reducido. Safari móvil y dispositivos físicos siguen pendientes. TypeScript, compilación y 21 pruebas aprobados.
- Respaldo con SHA-256 en `%TEMP%\Aurevia-Lite-portada-antes-20261204-123108`. Capturas en `%TEMP%\Aurevia-Lite-portada-capturas`. El candidato comercial anterior y las integraciones remotas se conservan.

## Aurevia Motion · laboratorio local · 2026-12-04

- [Boda de Valeria y Alejandro](http://localhost:5174/demo/aurevia-motion) y [versión ligera](http://localhost:5174/demo/aurevia-motion?movimiento=ligero). La portada 2.5D usa apertura táctil, GSAP con SplitText para los nombres, fotografía WebP en dos planos, marco SVG animado y pétalos con MotionPath que cambian de plano. `InvitationMotionPreset` concentra los controles para una integración posterior con Studio.
- Chrome 158 con emulación táctil comprobó la apertura, la pausa fuera de pantalla, el movimiento reducido, la música bajo consentimiento, ubicación y RSVP aislado en el navegador. Los enlaces de Social, Play y Live abrieron desde el laboratorio. La versión ligera quedó sin desbordamiento en 320, 390, 430 y 768 px. Safari móvil y dispositivos físicos quedan pendientes.
- Compilación aislada con `vite build --mode motion-lab`, TypeScript y 21 pruebas aprobados. En Chrome a 390×844, caché fría, gzip local, 1,6 Mbps, 150 ms de latencia y CPU 4×, la portada transfirió 195 kB en 8 solicitudes, incluidos 53 kB de JavaScript. LCP de 1,96 s, CLS de 0,014 y 2,32 s del toque al fin de la apertura. GSAP, detalles y música se cargan bajo demanda.
- La ruta queda en Vite local. Se conservan las compilaciones comerciales, las invitaciones existentes, el candidato Lite y el estado de Supabase y Netlify.

## Aurevia Lite · candidato local · 2026-12-04

- [Modo ligero](http://localhost:5174/lite) y [experiencia completa](http://localhost:5174/) activos en local. La entrada Lite es independiente. El selector se puede usar antes de cargar React, la elección se guarda localmente y la detección de ahorro de datos o red lenta solo muestra una sugerencia. La portada conserva sus escenas y animaciones aprobadas.
- Medición previa en Chrome 158 a 390×844, caché fría, gzip local, 1,6 Mbps de bajada, 150 ms de latencia, CPU limitada 4× y ventana inicial de 10 s. Portada completa frente a Lite: 1.025 kB frente a 248 kB transferidos, 37 frente a 14 solicitudes iniciadas y 321 frente a 57 kB de JavaScript. LCP de 7,36 s frente a 0,76 s y CLS de 0,0036 frente a 0. El toque observado en Lite fue de 40 ms. Es una medición de laboratorio y no un INP de campo.
- Pasaron TypeScript, la compilación definitiva con `aurevia-platform`, 21 pruebas unitarias y 18 combinaciones de RSVP. Chrome comprobó la regresión cinematográfica, Lite en 320, 360, 390, 430 y 768 px, los cuatro juegos y su carga bajo demanda, ambos sentidos del selector, la persistencia y los destinos de servicios y contratación. Safari móvil queda pendiente.
- Restauración previa en `%TEMP%\Aurevia-antes-lite-20261204-114118`. Código y recursos del candidato con SHA-256 en `%TEMP%\aurevia-lite-candidato-20261204`. La regla de `/lite` está por encima de la regla general en `public/_redirects`. El deploy anterior sigue activo. Publicación pendiente de confirmar saldo suficiente para este nuevo despliegue.

## Aurevia NEXT · publicación oficial · 2026-12-04

- Respaldo completo de 493 archivos de código y recursos, manifiesto SHA-256 y Git bundle verificado en `%LOCALAPPDATA%\Aurevia\Respaldos\aurevia-next-produccion-20261204160802`. Deploy estable recuperable `6b107aaf9ffae63f3a944ef7`, comprobado en el sitio oficial.
- TypeScript, 21 pruebas unitarias, 18 combinaciones de RSVP y compilación de producción aprobados. Chrome verificó en tres tamaños simulados la portada, las escenas, los cuatro minijuegos, la tarjeta insignia, RSVP, Social, Live, los enlaces comerciales y el acceso protegido a Studio. La compilación usa `aurevia-platform`. Su autenticación y los precios de Invita, Recuerda y Celebra se comprobaron en solo lectura. El informe acredita las migraciones 001–036 y el candidato conserva esa cadena.
- Publicación autorizada con saldo confirmado. Netlify dejó activo el deploy `6b12e7e63ce4a9c7e1884f63` en [Aurevia Eventos](https://aureviaeventos.netlify.app/). Se reutilizó el mismo artefacto validado y su recibo quedó en el respaldo como `netlify-publicacion.json`.
- En producción, HTTPS sirvió el artefacto publicado, las rutas legales y los archivos SEO. Chrome aprobó en tres tamaños simulados la portada, los juegos con sus reinicios, la tarjeta insignia, RSVP, Social, los marcos con cámara simulada, Play, Live, el configurador y Studio. Las pruebas de navegador bloquearon las solicitudes a Supabase.

## Aurevia NEXT · revisión móvil de Play · 2026-12-04

- En móvil y tableta, el juego ocupa el lugar del selector. Volver restaura el foco en la tarjeta y Reiniciar conserva el juego abierto. La promesa del recorrido dice «Haremos única, fácil e inolvidable tu celebración» con la animación GSAP existente.
- Pasaron TypeScript, la compilación, 21 pruebas unitarias y 18 combinaciones de RSVP. Chrome verificó las transiciones de Play y la Signature Demo en 1440×900, 390×844 y 820×1180, tanto en local como en el borrador HTTPS. Se probaron los cuatro reinicios, la navegación, los enlaces comerciales, RSVP, el audio voluntario, Social, la cámara simulada y Live. El recorrido bloqueó las solicitudes a Supabase.
- Borrador Netlify `6b12e34cda0314c55df947fb` en [Aurevia Play para revisión móvil](https://revision-play-movil-mx9653vt--aureviaeventos.netlify.app/#play). La compilación apunta a `aurevia-dev`. Se verificó que el deploy de producción permanece igual.

## Aurevia NEXT · consolidación Signature Demo · 2026-12-04

- Se corrigieron signos `?` literales introducidos por la conversión de caracteres al enviar texto desde PowerShell a Node. Portada y notas verificadas en UTF-8.
- Play ofrece cuatro minidemos en la portada con los componentes oficiales y una sesión en memoria. Cuatro momentos usa fotos de ejemplo, genera el collage y deja la cámara fuera del flujo. El configurador independiente y sus 18 combinaciones siguen disponibles.
- Valeria y Alejandro, plan Celebra, es la Signature Demo. Sobre, música voluntaria, cuenta regresiva con fecha fija de muestra, ubicación, RSVP, Social, Play y Live se enlazan desde `src/features/demo/signatureDemo.ts`. Los precios oficiales se conservan.
- Pasaron TypeScript, la compilación de producción, 21 pruebas unitarias y 18 combinaciones de RSVP. Chrome probó la portada, el menú, los planes, los cuatro juegos con sus reinicios, el collage y el acceso a Social a 1440×900, 390×844 y 820×1180. También comprobó sobre, audio, RSVP directo, historias, galería, cambio de marco, cámara simulada, Play, Live y el configurador. Sin excepciones de ejecución ni solicitudes a Supabase en la prueba específica. Queda pendiente la revisión en dispositivos físicos.
- Netlify confirmó el sitio vinculado y HTTPS en el dominio oficial, rutas profundas, acceso a Studio y archivos SEO. Producción y Deploy Preview reportan variables de `aurevia-platform`. El informe de base de datos del 2 de diciembre acredita las migraciones 001–036. Se verificaron los hashes del respaldo PostgreSQL y del punto de restauración de 95 archivos en `%TEMP%\Aurevia-antes-signature-20261204-095350`. Pendientes saldo, autorización y verificación HTTPS del preview. Producción requiere aprobación final después del preview.

## Aurevia NEXT · cuatro ajustes de portada · 2026-12-04

- Hero centrado en el símbolo y el logotipo sobre el mosaico. La galería comercial oculta los accesos inferiores de categorías y conserva el recorrido 3D y los enlaces de las fotos.
- El cierre de Social conserva un único acceso a `/social/boda-valeria-alejandro` y el precio vigente. La boda pública de demostración cuenta con fotos editoriales propias, historias, galería y marcos generados con su identidad.
- Play sustituye la muestra comercial de clasificación por cuatro accesos directos. El parámetro `juego` abre la tarjeta correspondiente del portal `/demo/play` con el flujo existente.
- TypeScript, Vite, 21 pruebas unitarias y 18 combinaciones de RSVP aprobados. Chrome completó la regresión de galería Social, Live y la primera respuesta de Trivia. La verificación específica de portada y accesos directos quedó pendiente por falta de respuesta de Chrome y bloqueo del control interactivo de Brave.
- Punto de restauración con SHA-256 en `%TEMP%\Aurevia-antes-cuatro-ajustes-20261204-091104`. Servidor local activo en `http://localhost:5174/`.

## Aurevia Social · paso entre ceremonia y primer baile

- En `/#social`, la entrada editorial sale del encuadre antes de que comience la pista fija. La foto asentada ocupa 91 % del ancho de la escena en escritorio, 88 % en móvil y 97 % de su altura. El recorrido conserva el desplazamiento vertical nativo, el índice numérico, el contador, los controles de teclado y el detalle con retorno a su posición.
- El encuadre de boda usa dos fotos WebP existentes y configurables en `socialGalleryContent.ts`: `wedding-moment-1` muestra a los novios al salir de la ceremonia y `wedding-moment-2` el primer baile. Los puntos focales se aplican en WebGL, el detalle y la alternativa CSS. El archivo de datos conserva los destinos y las demás categorías.
- La pose saliente gira casi de perfil alrededor del cruce antes de reducirse al fondo. La entrante aumenta progresivamente su escala y recupera color y nitidez al asentarse. La cinta dorada se redujo a una franja e intercala una capa posterior y un tramo delantero recortado. Los valores de cámara y de encuadre son propios y quedan pendientes de comparación visual con ALBUMY.
- El modelo pasó 401 estados reversibles y la comprobación de las tres composiciones. Pasaron las 21 pruebas unitarias y la landing respondió HTTP 200. Chrome y Edge interactivos reportaron que el host de navegador estaba indisponible. El recorrido de captura se intentó también con Edge desechable; no se produjo evidencia visual ni se probaron dispositivos físicos.
- Respaldo con SHA-256 en `%TEMP%\Aurevia-previo-viaje-social-20261203-144006`. Todo el cambio de interfaz se limita a `src/features/public/aurevia-next/social-immersive/`.

## Aurevia Social · recorrido ALBUMY integrado en local

- Se rediseñó exclusivamente `#social` de la portada. El encabezado, las fotos, el orden de las seis categorías y los destinos de los detalles provienen de la configuración existente. `HomePage`, el router, el laboratorio anterior, la navegación general y el módulo privado no requirieron cambios.
- La presentación y el movimiento se concentran en `src/features/public/aurevia-next/social-immersive/`. La escena usa scroll nativo, una pista sticky, mallas curvas y distorsión GLSL. Dos capas recortadas de la misma cinta permiten que pase detrás y delante de las fotos. El detalle conserva sus CTA y el cierre restaura la posición y el foco.
- Parámetros propios, sin atribuirlos a ALBUMY: 59 svh de avance por transición en escritorio y 51 svh en móvil, giro lateral máximo de 0,59 radianes, amplitud base de curvatura de 0,81 radianes y deformación localizada progresiva en el cruce. Se reutilizaron WebGL, React y GSAP existentes, sin añadir dependencias.
- TypeScript, Vite, 21 pruebas unitarias y 18 demos aprobados. Se verificaron 401 cuadros del modelo hacia adelante y atrás, extremos, contador y caso con una foto. La landing, los módulos de la escena y sus estilos respondieron HTTP 200. La prueba de navegador específica no llegó a generar capturas. La referencia ALBUMY y la landing no se pudieron abrir con el navegador interactivo. Quedan pendientes las capturas A–E, la comparación lado a lado, la grabación y los gestos reales en escritorio, móvil e iPad.
- Restauración en `%TEMP%\Aurevia-antes-albumy-20261203-142657` con manifiesto SHA-256. El servidor local sigue disponible en `http://localhost:5174/#social`.

## Aurevia Social · estudio Young Multi y laboratorio local

Ruta de desarrollo `/demo/social-motion-lab`. La selección del efecto fue el **apilamiento de la discografía al desplazar**, publicado explícitamente por su autor. La ruta se carga bajo demanda y solo se registra en desarrollo. Los estilos tienen alcance local. El montaje comercial, la implementación inspirada en Jesper y los servicios de Social permanecen disponibles tal como estaban. La integración comercial queda pendiente de aprobación visual.

Fuentes primarias de referencia: [Young Multi](https://youngmulti.itomdev.com/), [ficha del autor en Dribbble](https://dribbble.com/shots/27560140-Young-Multi-Music-Artist-Website-Dark-Cinematic-UI-Design) y [portafolio de ITom](https://itomdev.com/). El autor también enlaza una [edición pública alternativa](https://young-multi-strona.netlify.app/). La extracción web no mostró un DOM ejecutado, la terminal no conectó a ambos dominios y el host del navegador interactivo estuvo indisponible. Las publicaciones aportan evidencia declarativa y capturas de referencia, con acceso insuficiente para una comparación fotograma a fotograma. No se copiaron código, CSS ni recursos de Young Multi.

| Efecto observado o investigado | Tecnología identificada | Comportamiento | Parámetros estimados del laboratorio | Alternativa de implementación | Evidencia |
| --- | --- | --- | --- | --- | --- |
| Apilamiento de discografía | GSAP confirmado por el autor. Uso exacto de ScrollTrigger en la referencia sin confirmar | Las piezas se apilan durante el desplazamiento | Cuatro fotografías, 270 alturas porcentuales de recorrido útil en escritorio y 245 en móvil, scrub de 0,62 s | GSAP ScrollTrigger existente, pista sticky CSS y modelo simétrico en retroceso | Dribbble, Key Features |
| Profundidad y oclusión de la pila | Técnica y geometría originales sin confirmar | El laboratorio conserva capas y oclusión mientras entra la siguiente foto | Perspectiva de 950 px, rotación de entrada de 12°, capas anteriores elevadas 28 px y reducidas 5,5 % por nivel | Planos DOM con perspectiva y controles en HTML | Ajustes del laboratorio, no medidas de Young Multi |
| Movimiento fotográfico y desplazamiento suave | GSAP, Lenis y parallax documentados. Curvas y duraciones sin confirmar | El laboratorio liga la transición al progreso del scroll con amortiguación | Progreso lineal y suavizado del scrub. Sin cambios al scroll global | Scroll nativo y ScrollTrigger local | Dribbble y portafolio de ITom |
| Distorsión de fotografías | WebGL y shaders de fragmentos descritos por el autor | Distorsión en tiempo real al mover el puntero | Sin estimación | Shader UV propio como estudio separado | Portafolio de ITom, Young Multi |
| Humo entre secciones y multimedia | MP4 documentado. Configuración de reproducción y salida sin confirmar | Transiciones entre secciones | Sin estimación | Recurso propio de humo cuando se pruebe ese efecto | Dribbble, Key Features |
| Glitch de mercancía | Canvas API según el autor | Efecto PixelCard en mercancía | Sin estimación | Canvas 2D para un estudio separado | Dribbble, Key Features |
| Cursor magnético | Cursor personalizado y anillo de seguimiento documentados. Eventos exactos sin confirmar | Atracción visual sobre controles | Sin estimación | Puntero nativo en el laboratorio de apilamiento | Dribbble, Key Features |
| Apertura, salida, retroceso y táctil | Adaptación móvil declarada. DOM, CSS, timeline, máscaras, manejo del gesto y retroceso originales sin confirmar | El laboratorio entra por desplazamiento, sale de la zona sticky y reconstruye el mismo cuadro al retroceder. Deslizamiento vertical nativo | Cuatro posiciones de inspección, en 0 %, 33 %, 67 % y 100 % | Controles de muestra y presentación vertical con movimiento reducido | Prueba determinista del laboratorio. Verificación de referencia pendiente |

El rendimiento comprobado se limita a transferencia y cálculo: cuatro WebP locales, 439.352 bytes en total, y 120.000 cuadros de cuatro capas calculados en 10,95 ms en una corrida de Node, sin DOM ni pintura. Se validó que 301 posiciones producen el mismo resultado al avanzar y retroceder. El parámetro `?metrics=1` expone el costo de actualización JS y el intervalo de cuadros durante el desplazamiento. El FPS, la pintura y la estabilidad visual requieren una prueba en navegador.

Para comparar ambos sitios, usar el mismo viewport y registrar el inicio de la primera pieza, la entrada de cada pieza siguiente al 50 %, la pila completa y el recorrido inverso. Medir distancia de entrada, inclinación, separación entre planos, desaceleración y salida de la zona fijada. Repetir en escritorio y móvil. No se obtuvo grabación ni capturas comparables en esta sesión.

## Aurevia NEXT · Social inmersivo · 2026-12-03

- `HomePage.tsx` monta `AureviaSocialImmersiveExperience` en `#social` con categoría, plan y demo del recorrido comercial. Solo cambió ese montaje. `SocialExperience.tsx` fue verificado byte por byte contra su copia previa. Los archivos nuevos están en `src/features/public/aurevia-next/social-immersive/`.
- La galería tiene cinco mallas WebGL de 32 subdivisiones con curvatura cilíndrica, perspectiva, deformación según velocidad, reacción al puntero y aplanado previo a la expansión GSAP. El suelo es una cuadrícula proyectada con CSS 3D. El scroll vertical de la página conserva su comportamiento. La interfaz HTML ofrece arrastre, deslizamiento nativo, botones, teclado, cierre con Escape y alternativa CSS 3D.
- Se reutilizaron fotografías WebP y respaldo JPG de las seis categorías. Graduaciones tiene una única imagen editorial específica, reutilizada en sus cinco miradas. No se encontraron videos locales adecuados. Cada capítulo usa la demo pública real de Social y sus pestañas existentes. Invita ofrece explorar Recuerda sin cambiar la selección de la portada.
- WebGL y GLSL nativos, React, React Router, GSAP y Lucide ya instalados. Sin cambios en dependencias ni servicios remotos. Se carga el motor al acercarse al viewport. El render se detiene en reposo o al salir de pantalla, limita su resolución y vuelve a las fotografías ante pérdida de contexto.
- TypeScript y Vite aprobados con el cargador `runner`, con advertencias previas de Zod y tamaño de paquetes. El JS principal pasó de 1.009.129 a 1.014.256 bytes minificados, con un motor diferido de 6.419 bytes. La comparación es de archivos generados, sin mediciones de FPS, memoria o Core Web Vitals.
- Se comprobaron los recursos WebP/JPG y el HTML inicial de las seis categorías por los tres planes. Pasaron las 18 demostraciones existentes y `git diff --check`. El navegador interactivo estuvo indisponible y el Chrome de pruebas reportó un fallo del proceso gráfico durante el recorrido de la sección. Quedan pendientes capturas, grabación, contraste sobre las fotografías, rendimiento en ejecución, comparación visual y validación de WebGL, expansión, teclado y tacto en dispositivos físicos.
- Servidor local iniciado en `http://localhost:5174/?cat=corporate&plan=experience#social` con credenciales de prueba de loopback. Restauración en `%TEMP%\Aurevia-antes-social-3d-20261203-133502`, con tres archivos respaldados y manifiesto SHA-256. Para recuperar la presentación original, restaurar `HomePage.tsx` de ese respaldo.

## Aurevia NEXT · simplificación de la portada · 2026-12-03

- Se retiró de `HomePage` el montaje de `InvitationShowcase`, `ClientPortalShowcase`, `ThemeUniverses` y `ExperienceConfigurator`, sin contenedores vacíos. Los cuatro componentes siguen disponibles y el configurador se monta en `/experiencias`.
- Los accesos de la portada retirados se quitaron del menú. Los botones de personalización de hero, galería, recuerdos y planes llevan a `/experiencias` con la categoría y el plan correspondientes. Los anclajes anteriores `#personaliza` y `#selector` de la portada llevan al mismo portal.
- Punto de restauración en `%TEMP%\Aurevia-NEXT-antes-simplificacion-20261203-131917`, con copia previa de los seis archivos editados y manifiesto SHA-256. La portada y el portal respondieron HTTP 200. Se verificaron el desmontaje en el código, los archivos conservados y el configurador independiente. El navegador interactivo estuvo indisponible para comprobar visualmente el desplazamiento de la portada.
- Aprobaron TypeScript, Vite con el cargador `runner`, `git diff --check` y las 18 combinaciones del script de demos. El servidor original permanece activo en el puerto 5174.

## Aurevia NEXT · continuidad local en Codex · 2026-12-03

- Antigravity dejó su trabajo en el único worktree del repositorio, en `feat/aurevia-play-individual` sobre `c5afbbe`. `feat/aurevia-next` y `feat/aurevia-next-cinematic` apuntaban a ese mismo commit. El índice estaba limpio. Se recuperaron 14 archivos modificados y 59 nuevos, incluidos el módulo comercial, el PDF, los WebP y la copia previa de tipos.
- Antes de editar se copiaron los 73 archivos locales, con verificación SHA-256 por archivo, estado de Git y commit base. Punto de recuperación en `%TEMP%\Aurevia-NEXT-antigravity-20261203-130114.zip`, SHA-256 `916CECD032D8C2EF34C717F46F7C8A03C1235426E875D46D45113B642665F375`. Archivos de entorno, datos de Supabase, artefactos de Netlify y dependencias instaladas quedaron fuera de la copia. El respaldo contiene los cambios sobre la base, que se conserva en Git.
- `HomePage` monta el hero, la galería 3D, las escenas de invitación, RSVP, Social, Play, Live, recuerdos y Mi celebración, las colecciones, un configurador, los planes y el cierre. `DemoHubPage` monta el mismo configurador, los planes y el cierre en `/experiencias` y `/demo`. Las escenas anteriores y el laboratorio de galería siguen en el árbol.
- `Scene04BeforeDuringAfter` se incorporó entre invitaciones y RSVP como transición de tres capítulos. Conserva pin y scrub en escritorio con puntero fino, desplazamiento táctil nativo y composición estática con movimiento reducido. Los capítulos enlazan las experiencias existentes para evitar repetir simuladores.
- La portada conserva el emblema, el mosaico, los timelines y la perspectiva. Se aclararon las fotografías del hero, la galería y los universos. El respaldo JPG/PNG se usa si falla el WebP. Las animaciones de portada desmontan sus contextos GSAP al cambiar la preferencia. El menú móvil admite áreas seguras, Escape y navegación por teclado.
- Las demos directas a módulos usan Recuerda como mínimo para Social y Live, y Celebra para Play. La selección, la invitación de muestra y el mensaje de contratación mantienen la categoría y el plan elegidos. Los precios siguen en $50.000, $80.000 y $130.000 COP. No se modificaron módulos internos, dependencias ni servicios remotos.
- Desarrollo local en `http://localhost:5174/?cat=corporate&plan=experience`. La misma ruta respondió en el adaptador LAN `http://192.168.80.28:5174/?cat=corporate&plan=experience` desde el PC. Véase [TASK_HANDOFF.md](TASK_HANDOFF.md) para el inventario y la verificación.
- TypeScript, Vite y 21 pruebas unitarias aprobadas. El script de RSVP aprobó las 18 rutas comerciales y las comprobaciones de Social, Live y la primera pregunta de Trivia. La compilación usó el cargador `runner` de Vite con configuración local de prueba, tras un error de permisos del cargador por defecto; conserva avisos de anotaciones de Zod y tamaño de paquetes. Los intentos de capturar la portada con Chrome y Edge no produjeron evidencia de las secciones. Pendientes las capturas, las pruebas visuales y táctiles en dispositivos físicos y la medición de rendimiento de la portada.

## Recuperación y verificación de lanzamiento · 2026-12-02 (Antigravity)

- **Contexto y respaldos verificados:** consolidado el candidato `c5afbbe` (`feat/aurevia-play-individual`, sin modificar ni revertir el trabajo de Codex; conservado `src/types/database.types.ts.bak`). Se creó y verificó por SHA-256 + `git bundle verify` + extracción de prueba (`419` archivos) el respaldo `%LOCALAPPDATA%\Aurevia\Respaldos\20261202-recuperacion-c5afbbe`, además de comprobar los 4 hashes SHA-256 de `20261202-postgresql-dev`.
- **Pruebas aprobadas en esta sesión:** `tsc --noEmit`, `vite build`, `21/21` pruebas unitarias (`playVisibility`, `playTestContent`, `livePhotoSchedule`, `liveAutomation`, `eventDate`), `git diff --check`, `scripts/test-demo-rsvp.mjs` (18 combinaciones categoría × plan, Social, Live y Trivia Play en Chrome móvil/escritorio) y `scripts/test-print-studio.mjs` (18 diseños, 7 formatos, QR decodificados, PNG 300 DPI, PDF, ZIP y permisos de marcos en `http://localhost:5174`). Precios antiguos (`49.900`/`119.900`/`199.900`) ausentes en `src/`.
- **Bloqueo Supabase resuelto y publicación oficial completada:** tras verificar el respaldo `20261202-postgresql-prod`, restaurarlo en PostgreSQL 19 aislado (`10` eventos, `8` invitados) y validar limpias las migraciones `020–036`, se aplicaron en `aurevia-platform` (`xaqlpbtobdnqpooostfd`) mediante `supabase db push --remote --yes` (`001–036` completas). Se validó el Deploy Preview HTTPS (`6b10781f24d69fa6954000c3`), se actualizó el dominio oficial a **`https://aureviaeventos.netlify.app/`** (`publicLinks.ts`, `newCategoryTemplates.ts`, `index.html`, `robots.txt`, `sitemap.xml`, `VITE_PUBLIC_SITE_URL`, `VITE_PUBLIC_DOMAIN`) y se publicó en producción (`6b107aaf9ffae63f3a944ef7`), con etiqueta Git `v3.0-lanzamiento-oficial-20261202`.

## Candidato comercial · 2026-12-02

- Los cambios locales de Codex y Antigravity se consolidaron en `feat/aurevia-play-individual`. Las ramas históricas están contenidas en la rama de trabajo. Los respaldos locales y la copia previa de tipos se conservaron.
- Pasaron TypeScript, compilación, 21 pruebas unitarias, SQL desechable y las pruebas de navegador de las 18 combinaciones comerciales y del material QR. Se ajustaron las dependencias y los esquemas de validación. La auditoría final de npm reportó cero avisos.
- Play alojado pasó cuatro juegos y cinco cargas de fotos en la celebración sintética de `aurevia-dev`. El ensayo creó exclusivamente datos de prueba después del respaldo de Storage.
- Invita $50.000, Recuerda $80.000 y Celebra $130.000 COP. La 036 probada en local prepara la sincronización del cotizador alojado. La comparación de Supabase fue de solo lectura.
- El despliegue vigente de Netlify sigue en `6b0e0706ccd71189da9a23b7`. Se respaldaron 124 objetos privados de Storage, el código, los gráficos y la configuración de Netlify. El candidato queda pendiente de exportación de PostgreSQL, conciliación del esquema y recorrido integral autenticado. Véase [Estado de lanzamiento](RELEASE_REPORT.md).

## Motor de Ambientación Visual y 37 Colecciones Profesionales 2026–2027 · 2026-12-02

- **Motor compartido de ambientación (`src/components/cinematic/AmbientSceneLayer.tsx`):** centraliza 14 efectos decorativos CSS/SVG/Canvas sin librerías externas pesadas (`golden_dust`, `champagne_lights`, `silk_motion`, `floating_petals`, `botanical_motion`, `crystal_glow`, `celestial_dreams`, `floating_clouds`, `editorial_lines`, `aurora_light`, `pearl_reflections`, `celebration_sparkle`, `watercolor_motion`, `luxury_spotlight`) con `pointer-events-none`, reducción de partículas (`0.65`) en móviles `<640px`, pausa automática fuera de viewport (`useViewportVisibility`) y respeto estricto a `prefers-reduced-motion`.
- **Configurador integrado en Studio (`AMBIENTACIÓN VISUAL`):** integrado dentro del editor visual existente (`src/features/editor/CreativeStudioPanels.tsx` -> `MotionStudioPanel` y `src/features/editor/EventVisualEditor.tsx`), sin duplicar configuradores. Incluye vista previa en vivo, miniaturas animadas de los 14 efectos, efecto principal + secundario opcional, color de ambientación, controles avanzados colapsables (velocidad, opacidad, tamaño, dirección, profundidad), «Restaurar original» y 10 estilos de introducción (incluyendo `floral_reveal` y `particle_reveal` conectados en `EventIntroOverlay.tsx`).
- **37 colecciones Luxury Light en 6 categorías separadas (`src/lib/stylePresets.ts`):** expandido `UNIVERSAL_STYLE_PRESETS` de 17 a 37 colecciones (Bodas 6, XV Años 6, Cumpleaños 6, Baby Shower 6, Graduaciones 6, Corporativos 7), preservando los 17 IDs históricos y aislando por completo `TEMPLATE_PRESETS` en `src/types/template.types.ts` para no alterar eventos reales ya creados.
- **Catálogo visual y wizard de creación:** `UniversalStylePanel` en Studio y `EventCreatePage.tsx` (Paso 2) ahora muestran filtros por las 6 categorías separadas, filtros por etiqueta de estilo (`Romántico`, `Moderno`, `Editorial`, `Floral`, `Minimalista`, `Gala`, `Infantil`, `Ceremonial`), miniaturas reales de invitación, vista previa interactiva en modal (`UniversalInvitationRenderer`) y propagación del efecto de ambientación recomendado en `eventsApi.ts`.
- **Sin conflictos con Codex:** no se modificaron `PhotoFrameEditor.tsx`, `photoFramesApi.ts`, migraciones SQL ni lógica de Auth/RLS/RPC; la herencia de colores/tipografía/identidad en Social, Play, Live, `defaultFrames.ts` y `AdminPrintablesPage.tsx` (estático para impresión) opera de forma automática vía `resolveInvitationConfig`.

## Estudio de material gráfico y marcos de Social · 2026-12-02

- El editor enviaba todos los marcos a `photo_frames` incluso al cambiar solo permisos. El borrador quedaba por guardar y Social forzaba la selección desde galería. El esquema versionado tampoco otorgaba a `authenticated` los privilegios de tabla que requiere la escritura directa; la ausencia quedó reproducida en PostgreSQL desechable.
- Guardar disponibilidad y permisos usa la RPC existente de borrador. Editar diseños también realiza el upsert con UUID estables para reintentos. El editor muestra los mensajes de error de la operación y conserva los marcos personalizados. La publicación sigue siendo el punto de aplicación al invitado. «Solo el día del evento» se calcula en la zona horaria de la celebración.
- La migración local `20261202000035_photo_frame_editor_grants.sql` agrega privilegios acotados y conserva RLS. Requiere acceso validado para leer marcos activos y reserva los diseños reutilizables al administrador. La prueba SQL confirmó upsert, relectura, publicación y denegación de escritura desde un invitado.
- El Estudio de material gráfico usa 18 diseños configurables y un compositor compartido con siete formatos. Los archivos PNG llevan metadatos de 300 DPI, los PDF respetan las medidas físicas, y el ZIP solo incluye acciones disponibles. La entrega comercial exige una celebración publicada y un dominio HTTPS público configurado. El modo local queda explícito en la interfaz y los nombres de archivo.
- Chrome de prueba validó las seis categorías, los siete formatos, decodificación de cada QR, dimensiones de PNG y PDF, contenido del ZIP y vistas de escritorio y celular. La ruta administrativa respondió HTTP 200 en Vite. La sesión de administrador del evento de referencia en aurevia-dev sigue pendiente; ningún cambio se aplicó al proyecto alojado.
- Chrome también guardó los permisos en Studio local, recargó la página, leyó los valores persistidos y comprobó en la vista de invitado el horario y el selector de galería desactivado. Pasaron TypeScript, Vite, nueve pruebas de Play y `git diff --check`. Quedó pendiente escanear una impresión física con un celular.

## Corrección de RSVP sencillo · 2026-12-02

- La ruta `/demo/boda-valeria-alejandro?plan=essential` llegaba correctamente a `DemoEventPortalPage`. El callback `onOpenDemoRsvp` hacía elegir `EventRSVP` aunque la superficie fuera una demo. Una versión también suministraba un token y un contexto sintéticos al formulario avanzado. Su envío podía invocar `submit_guest_rsvp` y el manejo genérico de errores de PostgREST mostraba «No fue posible registrar tu confirmación». Los precios y permisos de RSVP de los planes eran correctos.
- `InvitationRsvp` decide el modo para el renderizador universal y XV Glam. Las demos y el laboratorio local usan el formulario sencillo, con almacenamiento aislado por categoría y plan o por identificador de laboratorio, recuperación tras recarga, vista de anfitrión y reinicio. Las invitaciones reales con modo sencillo publicado usan exclusivamente la 033. Los enlaces avanzados conservan su formulario y RPC.
- La confirmación afirmativa cambia el botón durante 400 ms, muestra sello y monograma, dibuja el visto y revela el mensaje. El rechazo usa una transición corta. Ambos flujos respetan movimiento reducido.
- Se validaron las 18 combinaciones en Chrome móvil con las solicitudes de backend bloqueadas y auditadas. Se comprobó el formulario de la ruta de referencia, el botón superior, confirmación y rechazo, nombres con tildes, acompañantes, recargas, vista del anfitrión y reinicio.
- Se comprobó en PostgreSQL desechable el recorrido de la migración 033 y la proyección del portal, con acceso de invitado, consentimiento, fecha límite, cupo, idempotencia, recuperación, lectura en Studio y Mi celebración y corrección por administrador. Las pruebas usaron roles locales y una transacción revertida.
- Pasaron TypeScript y Vite con `npm.cmd run build`, las nueve pruebas existentes de Play y `git diff --check`. Sigue la advertencia de Vite sobre tamaño de algunos paquetes.
- La migración local `20261202000034_client_portal_rsvp_projection.sql` está preparada para autorización manual. Añade a la RPC actual la modalidad publicada, el rol del integrante y la fecha original; conserva firma, autorización y grants. El frontend sigue leyendo la proyección anterior si 034 está pendiente. Supabase alojado, producción y Netlify quedaron sin cambios.

## Continuación local · Aurevia Social y Guest

- La cámara compartida libera el video y cancela el temporizador al salir u ocultar la pestaña. Una solicitud de cámara que termina tarde también libera sus pistas. El visor, los marcos predeterminados de Social y la navegación inferior usan la paleta Luxury Light Editorial.
- Invita, Recuerda y Celebra comparten el formulario sencillo en demostración, incluido XV Glam. La simulación devuelve la respuesta en memoria sin llamar a Auth ni a Supabase. Las demostraciones con mesas conservan su pase QR de muestra.
- Comprobaciones funcionales locales aprobadas para confirmación, rechazo y consentimiento en el simulador con red deshabilitada en la prueba, seis rutas HTTP 200 y nueve pruebas existentes de Play. Se revisó el contrato real: Guest escribe en `guests` y `rsvp_responses`, Studio consulta por evento y Mi celebración lee el estado vía `get_client_celebration_portal`.
- `npm.cmd run build` aprobó TypeScript y Vite. Persiste la advertencia de tamaño de algunos paquetes. `git diff --check` aprobó.
- Pendiente la inspección visual y el recorrido real autenticado. Computer Use detuvo el control de Chrome al no poder determinar la URL activa. No se ejecutó la migración 033 ni se consultaron servicios remotos.

## Transformación Administrativa Luxury Light, Plantillas y Portal del Cliente · 2026-12-02

- **Alcance completado en local (`feat/aurevia-play-individual`, sin deploy ni cambios remotos en Supabase):**
  - `tailwind.config.ts`, `src/index.css`, `src/lib/luxuryLightTheme.ts`, `src/components/ui/{Button,Card,Input,Badge}.tsx`: sistema unificado Luxury Light Editorial (`#FFFDFA`, `#FAF7F2`, `#EDE2D2`, `#D9C8B3`, `#B99A65`, `#68574A`, `#342D27`, `#716457`, `#E5D8C5`, `#876637`), retirando verde oscuro y superficies negras de Studio y paneles admin.
  - `src/components/layout/AdminLayout.tsx` y `src/features/dashboard/DashboardPage.tsx`: cabecera luminosa de Studio + menú móvil responsive + Dashboard Central renombrado a **«Mis celebraciones»** con portadas destacadas, categoría, plan inferido, estado y acciones rápidas.
  - `src/lib/stylePresets.ts` (`UNIVERSAL_STYLE_PRESETS`) y `src/features/events/pages/EventCreatePage.tsx`: renovadas las 17 plantillas predeterminadas hacia identidades luminosas diferenciadas (Bodas, XV Años, Cumpleaños, Baby Shower, Graduaciones, Corporativos) conservando IDs técnicos y aislando por completo `TEMPLATE_PRESETS` en `src/types/template.types.ts` para no alterar celebraciones ya creadas/publicadas.
  - Páginas administrativas secundarias y autenticación: `LoginPage.tsx`, `EventDirectorPage.tsx`, `AdminLiveControlCenterPage.tsx`, `AdminCommercialPage.tsx`, `AdminStorageManagerPage.tsx`, `AdminMediaModerationPage.tsx`, `AdminMessagesModerationPage.tsx`, `AdminPrintablesPage.tsx`, `AdminPrivateAlbumPage.tsx`, `DemoInvitationViewPage.tsx`.
  - Portal privado del cliente: `src/features/play-v2/pages/ClientCelebrationPortalPage.tsx` («Mi celebración») rediseñado en estética clara con bienvenida cálida, accesos directos únicamente a módulos autorizados (`enabled_modules`), vista clara de asistentes/no asistentes/pendientes y conservación estricta de Auth/RLS/RPCs.
- **Pendiente para siguiente paso:** recorrido manual/autenticado en navegador sobre `/admin`, `/admin/events/new`, `/admin/events/:id` y `/mi-celebracion/:slug` en `aurevia-dev`.

## Continuación · integración visual de Aurevia Play

- Los seis cambios de Gemini se encontraron como modificaciones locales desde `e87fb7f`, inicialmente en `feat/aurevia-play-visual`; ambas ramas partían del mismo checkpoint. Se conservaron sus estilos, transiciones y componentes.
- La revisión detectó y corrigió una regresión en `PlayAutomaticLive`: ahora valida la invitación y consulta el estado público con el cliente general; solo crea/usa sesión Play y lee resumen después de habilitarse el juego. El QR se oculta si Play está deshabilitado. No se altera `joinPlay` ni el flujo de respuestas.
- `npm.cmd run build`: TypeScript y Vite aprobados. `git diff --check`: pendiente de repetición antes del checkpoint. PostgreSQL/`psql` no están disponibles, por lo que no se ejecutó la suite de la migración 027.
- `aurevia-dev` se fija por código en modo `aurevia-dev` al proyecto `qyjiqluwzhkyiwvfwepe`; la clave pública solo se toma de `.env.aurevia-dev.local` y no se imprime. Vite inició en `http://localhost:5174` y LAN `http://192.168.80.28:5174`.
- El puente CUA no está disponible; no se afirma inspección visual automatizada. Las rutas de invitación, juego y Live devolvieron HTTP 200 por localhost y LAN. El recorrido autenticado completo y los cuatro estados no se repitieron: requieren configuración y sesión de ensayo válidas en desarrollo. No se reiniciaron ni modificaron datos remotos.
- Checkpoint `956357f` (`Integrate Aurevia Play visual refinement`) integrado por fast-forward en `feat/aurevia-play-individual`. Se excluye y conserva `src/types/database.types.ts.bak` preexistente.

## Cierre funcional · validación y ensayo comercial

- Preparé `supabase/tests/play_configuration_lock_validation.sql`: aplica dentro de una transacción el DDL exacto de la migración 027, prueba edición previa y bloqueo posterior vía trigger y RPC, usa un evento temporal y termina con `ROLLBACK`. No se ejecutó ni se aplicó la migración; el operador debe confirmar `qyjiqluwzhkyiwvfwepe` en el SQL Editor.
- Dependencias revisadas: tabla/campos de migraciones 021/022/024, trigger previo 024 y `is_superadmin()`. No se requieren cambios en producción ni en CLI.
- El recorrido existente se administra desde `/admin/events/new`, `/admin/events/:eventId` y `/mi-celebracion/:eventSlug`. Studio crea el ensayo mediante `play_individual_rehearsal`: copia contenido a un evento `is_test_data`, inicia de inmediato, vence en cuatro horas y entrega PIN + dos invitaciones individuales; el botón de simulación invoca `play_individual_simulate` solo para el ensayo.
- Antes del inicio, la tarjeta usa la lectura pública de estado; `PlayIndividualPage` solo llama `signInAnonymously()` y `joinPlay()` después de enviar el formulario de nombre y validar disponibilidad. Las respuestas oficiales se guardan por autosave del cliente y la elegibilidad de premio usa token de invitación. El recorrido manual E2E sigue pendiente; no se afirma como probado.

## Corrección universal · visibilidad de Aurevia Play

- `play_individual_events.enabled` leído mediante RPC es la autoridad explícita para superficies públicas y de borrador; la invitación pública además depende de que el estado servidor la devuelva habilitada para un evento publicado y con contenido listo. `enabled_modules.games` y `playV2.enabled` no pueden reactivar la sección en eventos reales.
- `UniversalInvitationRenderer` y `XvGlamInvitationView` ya no infieren visibilidad de configuración legacy. Studio privado y editor consultan `play_individual_settings`; invitación pública usa `play_individual_invitation_status`. La apariencia se conserva y todas las plantillas pasan por los componentes compartidos.
- Las rutas reales antiguas `/play/:slug` redirigen a Play Individual; si está apagado, la ruta individual vuelve a la invitación tras resolver estado. El hook representa disponibilidad pendiente por separado de desactivado; no inicia Auth de Play en apagado.
- Se agregaron pruebas aisladas `src/features/play-individual/playVisibility.test.mjs` y el comando `npm.cmd run test:play-visibility`: 8/8 aprobadas para legacy activado con módulo apagado, public/draft encendido y apagado, y estados publicados. `npm.cmd run build` pasó TypeScript y Vite. `git diff --check` pasó (avisos CRLF únicamente).
- Cambios solo locales en `feat/aurevia-play-individual`; no se escribieron datos ni se aplicaron migraciones remotas. Sin prueba E2E autenticada de Supabase/browser en esta sesión.

## Utilidad de contenido para ensayo TEST

- Studio muestra «Cargar contenido de prueba» solo en eventos marcados `is_test_data`; guarda Trivia, dilemas y frase con `play_individual_save_settings`, su revisión optimista y confirmación previa si detecta contenido existente. No cambia el flujo del ensayo: reutiliza `play_individual_rehearsal`, que inicia su evento aislado en `clock_timestamp()` sin esperar el horario de la celebración original.
- Los cuatro retos fotográficos reutilizan las consignas compartidas con el juego actual. Fixture verificado como UTF-8/NFC: 10 preguntas con cuatro opciones, 5 dilemas con dos y frase dentro de los límites del motor.
- Comprobaciones: `npm.cmd run test:play-fixtures` (1/1), `npm.cmd run typecheck` y `npm.cmd run build` aprobados; `git diff --check` sin errores (avisos de normalización CRLF). Solo local; sin escrituras remotas.

## Bloqueo reportado · guardado de contenido TEST

- La migración 024 filtra el `UPDATE` del RPC por `starts_at > clock_timestamp()`. En un TEST sin contenido con fecha vencida, el servidor produce SQLSTATE `55000` (`La partida inició o alguien guardó otra versión`); la migración 027 pendiente añade otro bloqueo general al mismo cambio.
- Añadí migración local 028: excepción de inicialización limitada a superadmin + evento TEST + contenido aún no listo + cero participación/datos de juego; no permite cambiar horario ni parámetros competitivos. Añadí prueba SQL transaccional para verificar persistencia 10/5, frase y creación inmediata del ensayo con rollback.
- No se ejecutó SQL remoto. Vite no está escuchando en 5174 y CUA no está disponible, por lo que no se capturó la respuesta HTTP de la instancia ni se confirmó el RPC tras aplicar 028. Verificación manual pendiente exclusivamente en `aurevia-dev` con los dos archivos SQL documentados en `DATABASE_STATUS.md`.

## Corrección de acceso al ensayo y PIN duplicado

- Causa del doble PIN: el ensayo crea un evento privado (`require_guest_pin=true`) y sus enlaces `t=` eran tokens RSVP, no autorizaciones de Play; además, Play usa un cliente Auth aislado, por lo que no heredaba la fila `event_guest_access` de la invitación. Migración 029 agrega validación de `play_pass` exclusiva para ensayos y un handoff de un solo uso para transferir al cliente Play una autorización existente; el PIN real sigue siendo obligatorio sin concesión vigente.
- `PlayIndividualPage` usa la sesión aislada para validar acceso y jugar; el enlace temporal del ensayo autoriza la misma sesión en celular/PC/iPad. El token se propaga al QR de participación y Aurevia Live. El botón de invitación crea handoff solamente al pulsarlo y cuando Play está disponible. Studio ya no solicita ni muestra el PIN del ensayo.
- El error 55000 previo era anterior a la creación: el RPC de contenido filtra por horario vencido y 027 bloquea el cambio; migration 028 resuelve el seed inicial solo en TEST vacío. `play_individual_rehearsal` ya crea un evento separado con inicio inmediato y copia su contenido. El sorteo/prueba de cierre siguen en el RPC existente.
- Verificaciones locales: typecheck, build, fixtures 1/1, visibilidad 8/8 y `git diff --check` aprobados. No se publicó ni ejecutó SQL remoto. La prueba SQL de primera pregunta quedó preparada en `supabase/tests/play_rehearsal_access.sql`; falta aplicarla en dev y completar recorrido visual E2E (el puente de navegador no está disponible).
- Estado vigente del servidor: Vite responde en `http://localhost:5174`; LAN `http://192.168.80.28:5174`. El intento de iniciar otro proceso se detuvo porque el puerto ya estaba ocupado; no se modificó ni reinició el proceso existente. Studio: `/admin`.

## Estado consolidado de Aurevia Play — 2026-12-01

El administrador confirmó visualmente que el teaser de Play ya aparece en la invitación.

- Play Individual usa el estado del motor servidor; `enabled_modules.games` y `playV2` quedan como datos heredados y dejan de gobernar la activación.
- Studio concentra la activación, horario, premiación, autorización del cliente y ensayo. Se retiró el editor de contenido de la vista del administrador; el cliente usa `PlayContentEditor`.
- Live valida primero con la sesión general de invitado. Solo crea/usa sesión de Play para consultar resultados cuando el estado servidor es disponible o finalizado. La tarjeta y el estado programado hacen lecturas sin `joinPlay`.
- El backend ya calcula y persiste cierre/sorteo y limita premios a participantes completos con token individual de invitación. Invitación familiar = una reclamación; el navegador anónimo no acredita persona única.
- Añadí migración local 027 para que ningún cambio de activación, horario, premio, permiso o contenido sea posible después del inicio. Incluye prueba SQL en `play_individual_awards.sql`; no apliqué SQL remoto.
- `npm.cmd run build`: TypeScript y Vite aprobaron. PostgreSQL local no aceptó conexión sin contraseña, así que la nueva prueba SQL quedó sin ejecutar. No se repitieron suites ya aprobadas.
- Vite local se sirve con `npm.cmd run dev:aurevia-dev`; PC: [invitación de ensayo](http://localhost:5174/e/ensayo-play-5dd96223946cd28f), LAN: [misma invitación](http://192.168.80.28:5174/e/ensayo-play-5dd96223946cd28f). El modo actual del ensayo puede estar finalizado si la hora ya cerró.
- Próximo paso: autorización para aplicar `20261201000027_play_configuration_lock.sql` solo en `aurevia-dev`; preparar la suite SQL en PostgreSQL desechable. No se tocó `aurevia-platform` ni Netlify.
- Para Gemini: ver [TASK_HANDOFF.md](TASK_HANDOFF.md). Se creó un checkpoint Git local, sin publicar.

> Los bloques históricos que siguen conservan contexto; para el estado vigente prevalece esta sección.

## Corrección de visibilidad de Play en invitación — 2026-12-01

- Verificado por RPC en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`): invitación publicada, libre de PIN, plantilla `luxury_classic`; `enabled_modules.games=false` y `published_config.playV2` ausente. Aun así, el RPC oficial individual devuelve Play habilitado. La programación está cerrada desde `2026-12-01 11:18 UTC`.
- Corregí el filtro: la invitación consulta el estado oficial al tener acceso autorizado; el JSON legado `games/playV2` ya no oculta la experiencia individual. El componente reserva ese flag únicamente para previews de Studio.
- El teaser consulta solo el RPC de estado; no ejecuta `play_individual_join` ni genera progreso/identidad Play. La consulta de invitación sí usa el flujo anónimo normal de acceso, separado del motor de Play.
- `npm.cmd run build`: TypeScript y Vite aprobaron; advertencia existente de bundles grandes. No pude usar el navegador automatizado porque su puente nativo no estaba disponible. La URL del servidor responde por separado, pendiente comprobación visual tras reiniciar/actualizar la app.
- Importante: la base informa Play **finalizado**; el componente muestra los cuatro bloques con estado finalizado. Para expectativa “Próximamente”, admin debe actualizar el horario de inicio/cierre en Studio. No cambié horarios.
- Inicié Vite en modo `aurevia-dev`; la invitación responde HTTP 200 y el módulo transformado sirve la consulta corregida. La automatización visual no estuvo disponible (puente nativo de navegador fuera de línea), así que la apariencia en pantalla queda por confirmar manualmente. No se tocó el proyecto publicado.

## Invitación de ensayo — acceso libre y portada

- Studio ahora presenta modalidades claras Acceso libre / Acceso privado, reutilizando `require_guest_pin` y el RPC con verificación del propietario.
- La portada elimina repeticiones de etiquetas contiguas y evita repetir el título como prefijo del nombre.
- `npm.cmd run build`: TypeScript y Vite aprobaron; permanece la advertencia existente de bundle grande. `git diff --check` aprobado.
- El administrador desactivó el PIN en `aurevia-dev` y confirmó visualmente la apertura de la invitación.
- Enlace de prueba: [invitación local](http://localhost:5174/e/ensayo-play-5dd96223946cd28f).

## Aurevia Play en la invitación · 2026-12-01

- Reemplacé en la invitación la antigua sección conectada a la sesión de operador por una presentación reutilizable de las cuatro experiencias, con descripciones sin revelar contenido, identidad dinámica, fotos aprobadas del evento, estados de servidor y enlace solo cuando Play está disponible. Se integra también con XV Glam y la navegación existente.
- La invitación consulta exclusivamente el nuevo RPC público de estado; no usa el cliente Auth de Play. La ruta individual valida la programación antes de iniciar Auth de Play y solo crea la sesión al enviar el nombre. El RPC `play_individual_join` también rechaza registros antes de la hora oficial y después del cierre.
- `npm.cmd run build` pasó TypeScript y Vite. La migración 026 de disponibilidad se aplicó posteriormente solo en `aurevia-dev`; la invitación fue confirmada visualmente por el administrador.
- Invitación de referencia: [ensayo-play-5dd96223946cd28f](http://localhost:5174/e/ensayo-play-5dd96223946cd28f). La ruta responde; el estado real de Aurevia Play no aparecerá hasta aplicar la migración en desarrollo.

## 2026-12-01 · Acceso administrativo en aurevia-dev

- La cuenta `braiiner429@gmail.com` existe en Auth de `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`) y su perfil tiene rol `superadmin`; Supabase aceptó una solicitud de recuperación. El retorno local está permitido. No se cambió ningún otro perfil. Falta que la persona abra el correo y establezca su contraseña.
- El frontend en modo `aurevia-dev` fija la URL y clave pública del proyecto de desarrollo. `/admin/login` y `/mi-celebracion/play-ensayo` responden HTTP 200 en localhost y LAN. Las lecturas anónimas de `profiles` y `events` respondieron HTTP 401.
- El login traduce errores al español y ofrece restablecimiento por correo y actualización autenticada de contraseña. `npm.cmd run build` aprobó TypeScript y Vite. No se pudo comprobar el acceso autenticado ni Mi celebración autenticado antes de usar el enlace enviado.
- Enlaces locales: [Studio](http://localhost:5174/admin/login), [Mi celebración de ensayo](http://localhost:5174/mi-celebracion/play-ensayo), [Studio por LAN](http://192.168.80.28:5174/admin/login), [Mi celebración por LAN](http://192.168.80.28:5174/mi-celebracion/play-ensayo).
- Revisión posterior: Auth confirma usuario y correo, rol `superadmin`, pero `password_changed_at` y `last_sign_in_at` siguen vacíos. Vite escucha en `5174` con modo `aurevia-dev`. El redirect de recuperación está cubierto por `http://localhost:5174/**`. Auth rechazó otro envío con HTTP 429 porque el SMTP predeterminado llegó al límite de dos correos por hora; no se solicitó un tercer enlace. El usuario debe abrir el correo previo y establecer la contraseña antes de validar Studio.
- Diagnóstico definitivo: Chrome mostró el error original `otp_expired` del correo anterior. Se comprobó que el formulario podía llamar `updateUser` sin sesión de recuperación válida y que el guard de login redirigía al admin antes de mostrar la actualización. Corregí el guard y ahora `updatePassword` exige sesión no vencida y valida `getUser()` contra Auth antes de guardar. La API Auth Admin generó un enlace correcto con callback exacto. Un puente de un solo uso ligado a `127.0.0.1` mantuvo el token solo en memoria y abrió la sesión de recuperación; se comprobó visualmente el panel protegido y quedó abierto el formulario para que el usuario establezca su contraseña. Pendiente enviar el formulario y verificar nuevo inicio de sesión.
- Corrección final de la recuperación: `admin/generate_link` recibe `redirect_to` en la raíz del JSON REST; con esa forma se validó el callback exacto y el enlace abrió el panel en Chrome. El formulario de recuperación permanece en la ruta aunque la cuenta sea superadmin. Al guardar, Auth valida la sesión y el usuario, actualiza la contraseña, cierra esa sesión e inicia sesión por contraseña con el valor ingresado en memoria, limpiándolo después. El formulario está abierto en Chrome; falta la intervención del usuario para escribir y guardar su contraseña.

## Play Individual · Studio, premiación y Live

- Studio habilita Play, programa inicio y premiación opcional, autoriza edición y crea ensayos desde el evento. La vinculación de clientes reutiliza los permisos existentes. Mi celebración guarda automáticamente Trivia, Dilema y mensaje completo, con revisión para prevenir sobrescrituras.
- El ensayo crea una celebración de prueba con PIN y dos invitaciones. Reiniciar archiva el ensayo anterior y crea uno vacío. Simular premiación solo funciona en ensayos. Los datos del evento original se conservan.
- [Invitados](http://localhost:5174/play/play-ensayo/individual) · [Pantalla automática](http://localhost:5174/play/play-ensayo/individual/live) · [Pantalla por LAN](http://192.168.80.28:5174/play/play-ensayo/individual/live). Live rota escenas, usa únicamente media aprobada y reintenta al reconectarse. Los dos enlaces de pantalla respondieron HTTP 200.
- Pasaron las pruebas SQL de permisos, edición con revisión, pase único, empate, cierre y reinicio, y la regresión real de los cuatro juegos con Storage. La tarea de cierre de PostgreSQL está activa y registró una ejecución exitosa.
- La captura de Play usa el selector nativo y ofrece elegir de la galería. El flujo local evita depender de `getUserMedia` por HTTP. Pendiente probar cámara, QR y pantalla completa en dispositivos físicos. `aurevia-dev` tiene cero cuentas administradoras persistentes; la prueba de permisos usa una cuenta sintética revertida.

## Play Individual · Cuatro experiencias

- Ensayo actual en [PC](http://localhost:5174/play/play-ensayo/individual) y [LAN para celular e iPad](http://192.168.80.28:5174/play/play-ensayo/individual). Iniciar con `npm.cmd run dev:aurevia-dev`. Preguntas y opciones naturales cargadas en UTF-8. El error «Opci?n» provenía de PowerShell al enviar el SQL a `psql`; se verificaron tildes, eñe y signos en PostgreSQL y se corrigió el ensayo anterior.
- Acceso con nombre y sesión anónima. Los cuatro juegos guardan progreso en Supabase. Cuatro momentos usa la carga, los permisos y la moderación existentes de Photo Live y Social. El collage usa el generador existente. Mi celebración permite editar el mensaje según los permisos del evento.
- `node supabase/tests/play_individual_hosted_smoke.mjs` (Node 26) aprobó con dos participantes, 15 respuestas, cinco cargas sintéticas para probar propiedad y aislamiento, recuperación, idempotencia y finalización. En SQL pasó la edición autorizada de una frase futura y el bloqueo tras el inicio. TypeScript y build aprobaron. En Chrome por LAN se verificó acceso por nombre, una respuesta persistente al recargar y visualización del QR.
- El QR en el PC usa la IP de la red local cuando Vite la detecta. Pendientes físicos: escanear con otro dispositivo e iniciar cámara en celular o iPad. También queda pendiente verificar visualmente la descarga de collage y probar el editor desde el portal de un cliente. La sesión anónima se recupera desde el mismo navegador y origen mientras se conserven sus datos. La premiación queda deshabilitada para este ensayo.

## Aurevia Play · Supabase de desarrollo

- `aurevia-dev` está activo en Free y `us-east-1` con referencia `qyjiqluwzhkyiwvfwepe`. El CLI sigue enlazado al proyecto publicado. Las operaciones de esta fase usaron la referencia de desarrollo explícita.
- Arrancar con `npm.cmd run dev:aurevia-dev`. El modo fija la URL de desarrollo y carga solo su clave pública desde `.env.aurevia-dev.local` (ignorado por Git). El evento de ensayo está en [PC](http://localhost:5174/play/play-individual-local/individual) y [LAN para celular e iPad](http://192.168.80.28:5174/play/play-individual-local/individual).
- En Brave se verificaron el formulario y la opción QR por localhost y LAN. Auth y PostgREST pasaron con dos identidades sintéticas, incluidos ambos juegos, reintentos, desbloqueo, recuperación con sesión nueva y aislamiento. La entrega real de correo y la partida autenticada en un dispositivo siguen pendientes. Para comprobarlas, solicita un enlace con un correo miembro de la organización y ábrelo en el navegador que lo solicitó.

## Play individual · Integración de invitados

- La invitación de un evento con Play habilitado enlaza a `/play/:eventSlug/individual`. El QR abre la misma ruta. React usa las RPC reales para los cuatro estados de bloque, Trivia y Dilema. Cuatro momentos se desbloquea; fotos y frase siguen pendientes.
- Supabase Auth identifica por correo y código de un solo uso. La sesión de Play está separada de la de invitaciones y RSVP. Para recuperar una participación se verifica el mismo correo. Las celebraciones privadas pueden volver a pedir su PIN.
- La cadena 001–021 y las pruebas de invitación, aislamiento, reintento y recuperación en otra conexión pasaron en PostgreSQL 19 desechable. TypeScript y build aprobaron. Supabase CLI no inició por falta de Docker o Podman. Vite sirvió los enlaces por localhost y LAN. Sigue pendiente la prueba de correo, recarga y QR de extremo a extremo.
- Prueba integral cuando esté disponible Supabase local. Iniciar con `supabase start`, ejecutar [la semilla local](supabase/tests/seed_play_individual_local.sql) mediante `psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f supabase/tests/seed_play_individual_local.sql`, proporcionar la clave pública del proyecto local como `VITE_PLAY_LOCAL_ANON_KEY` y arrancar `npm.cmd run dev:play-local`. Leer el código en el [buzón local](http://localhost:54324).
- Abrir [la invitación en PC](http://localhost:5173/e/play-individual-local) o [Play en PC](http://localhost:5173/play/play-individual-local/individual). Para celular, iPad o QR generado desde el PC, abrir [la URL LAN](http://192.168.80.28:5173/play/play-individual-local/individual) en la misma red. El modo `play-local` enruta las solicitudes al Supabase del equipo.

## 2026-12-01 · Play individual

- Rama `feat/aurevia-play-individual`. Respaldo de 28 archivos locales verificado por hash en `.git/aurevia-play-backup-20261201-000301`, junto con la referencia del commit base.
- Auditoría y fases en [AUREVIA_PLAY_MASTER_PLAN.md](AUREVIA_PLAY_MASTER_PLAN.md). La migración 021 guarda respuestas y desbloquea secuencialmente hasta Cuatro momentos.
- PostgreSQL 19 local desechable aprobó [la suite SQL](supabase/tests/play_individual_progress.sql). TypeScript y build aprobaron. Vite mantuvo su advertencia de paquetes grandes. Para repetir la suite usar `psql -X -v ON_ERROR_STOP=1 -f supabase/tests/play_individual_progress.sql` en una base local vacía con permiso para crear roles.
- Pendientes: probar la cadena de migraciones en Supabase local completo e integrar el acceso recuperable por QR/invitación y las interfaces. El motor de esta fase requiere un usuario Auth y un identificador de evento. No hay ruta web nueva.
- Estado de migraciones en [DATABASE_STATUS.md](DATABASE_STATUS.md).

## 2026-11-30 · Corrección local de demostraciones comerciales

- **Rama activa:** `feat/aurevia-play-v2` (corrección de demostraciones **exclusivamente en local** — pendiente de autorización del propietario antes de publicar en Netlify).
- **Producción actual (sin tocar en esta iteración):** `https://aurevia-signature-preview.netlify.app/` (`deployId: 6b0cc1f02246414da1e6a38f`, Site ID: `dbf7c024-7382-4ca1-aa6b-980fa61200ff`).
- **Correcciones locales completadas para pruebas manuales:**
  1. **Aurevia Play — Modo Demostrativo Comercial Oficial (`PlayV2GuestPortal.tsx`, `PlayV2GameViews.tsx`, `usePlayV2LocalSession.tsx`, `eventResolver.ts`):**
     - Implementado modo demostrativo aislado en `/play/valeria-alejandro`, `/demo/play` y portales demo (`/boda?exp=play`, `/xv?exp=play`, `/cumpleanos?exp=play`, `/demo/celebra`, `/demo/impresiona`, `/demo/graduacion`, `/demo/corporativo`) reutilizando 100% los componentes oficiales sin tocar reglas ni tiempos de eventos reales (`?real=1` conserva el flujo estricto de laboratorio).
     - **5 tarjetas individuales** con portada representativa, nombre, explicación en una frase, instrucciones breves previas y botón funcional **`Probar juego`**:
       - *¿Cuánto me conoces?*: 3 preguntas de ejemplo con revelación inmediata y botón *Siguiente pregunta*.
       - *El gran dilema*: 2 dilemas con porcentajes del salón simulados y veredicto oficial inmediato.
       - *Cuatro momentos*: cámara Photo Live con marcos + botones *Usar fotografía de ejemplo* / *Completar las 4 con fotos de ejemplo* y descarga del collage 1080×1080 y 1080×1920.
       - *El mensaje secreto*: frase de agradecimiento abierta de inmediato + *Ordenar ejemplo* y revelación de carta sellada.
       - *Gran final*: participantes simulados etiquetados, empate en 1° puesto, selección aleatoria en vivo y podio cinematográfico 3°→2°→1°.
     - Botones permanentes para **Reiniciar** demostración/juego y regresar a `/experiencias` o saltar a Social y Pantalla 16:9.
  2. **Aurevia Social — Corrección de Tarjetas, Botones, Semillas y Fotos (`AureviaSocialPage.tsx`, `socialApi.ts`, `IntegratedExperiencesHub.tsx`, `ShowroomStylePreviewModal.tsx`, `DemoInvitationViewPage.tsx`, `StoriesRow.tsx`):**
     - Corregido el botón *«Entrar a nuestra celebración»* dentro del visor de plantillas de `/experiencias` y la resolución de miniaturas `demo_catalog` en `IntegratedExperiencesHub`.
     - Retirado el último botón heredado *«Probar Memories»* en `DemoInvitationViewPage.tsx` redirigiéndolo a Aurevia Social (`/social/boda-valeria-alejandro`).
     - Ampliadas las semillas aisladas (`v2`) a 6 fotografías optimizadas agrupadas en 3 historias por invitado + 2 dedicatorias + 2 comentarios + respaldo `onError` contra imágenes rotas y barra superior de demostración con regreso a `/experiencias`.
  3. **Pantalla Gigante 16:9 (`DemoBigScreenPage.tsx`, `PlayV2TvPage.tsx`, `router.tsx`):**
     - Habilitadas todas las escenas 16:9 en `/boda/pantalla`, `/xv/pantalla`, `/cumpleanos/pantalla`, `/demo/impresiona/pantalla`, `/demo/graduacion/pantalla`, `/demo/corporativo/pantalla` y `/demo/live`: *Mosaico fotográfico*, *Preguntas y resultados* (con conmutador *Revelar resultados* y *Dilema y %*), *Dedicatorias*, *Desempate* (con *Selección aleatoria* en vivo) y *Podio cinematográfico*.
- **Rutas locales listas para pruebas manuales (`http://localhost:5173`):**
  - Showroom Comercial: `http://localhost:5173/experiencias`
  - Aurevia Play Demo: `http://localhost:5173/play/valeria-alejandro`
  - Aurevia Social Demo: `http://localhost:5173/social/valeria-alejandro`
  - Pantalla Gigante 16:9 Demo: `http://localhost:5173/boda/pantalla`
# 2026-12-01 · Corrección de navegación de Aurevia Play

- Se corrigió `useInvitationPlayStatus`: ahora vincula el resultado al ID del evento consultado y expone `undefined` durante el cambio de evento. Evita que el `null` inicial del estado anterior dispare el `Navigate` de `PlayIndividualPage` y devuelva al invitado a la invitación antes de consultar el evento actual.
- El botón ya era `type="button"`, sin enlace/ancla contenedor; usa `navigate()` con una ruta generada después de crear el pase temporal. Se conserva el pase de invitación y la validación existente; no se debilitaron permisos ni se tocó el diseño.
- `npm.cmd run build`: aprobado (TypeScript + Vite; permanece la advertencia preexistente de chunks grandes). No se repitieron pruebas SQL.
- Verificación visual/recorrido de navegador pendiente: el canal de automatización de Windows falló al conectar su native pipe. Vite de `aurevia-dev` quedó iniciado en `http://127.0.0.1:5174/`; Playwright no está instalado. Debe comprobarse en navegador una vez disponible la automatización; no se afirma como verificado el guardado de respuesta en UI.


## 2026-12-01 · Validación funcional de acceso y módulos

- Revisión del flujo: «Vive la experiencia» es un `button` independiente; el callback genera `play_access` con la RPC protegida y navega a `/play/:slug/individual`. Play consume el pase de un solo uso y vuelve a validar acceso antes de cargar estado/progreso. El PIN no se vuelve a pedir si la autorización pasó correctamente.
- Corrección adicional: un error transitorio de red/RPC al consultar disponibilidad ya no se convierte en «deshabilitado» ni redirige al invitado; el estado queda pendiente y se reintenta. El evento deshabilitado sigue sin permitir progreso ni Auth de Play.
- Cuatro momentos usa `uploadProcessedMemoryPhoto` existente, consentimiento explícito, ID de media y RPC oficial de progreso; crea el collage con URLs firmadas de las fotos del participante. Live usa `listApprovedGalleryMedia` y `listApprovedGuestMessages`; resumen y ranking solo se consultan cuando el estado oficial permite jugar. El progreso existente se recupera por `play_individual_progress` tras restaurar la sesión Auth de Play.
- `npm.cmd run build`: aprobado con acceso local elevado después de que el sandbox bloqueara `vite.config.ts`; queda la advertencia conocida de chunks grandes. No se repitieron pruebas SQL.
- Sin prueba visual de punta a punta: el canal CUA no conecta. El puerto 5174 está ocupado y su proceso no fue identificable con permisos actuales; no lo reinicié ni afirmo que el enlace servido sea el build actual. PC/LAN y dispositivos requieren comprobación manual en el navegador una vez confirmado el servidor.

## 2026-12-01 · Aurevia Live fotográfico

- Live ahora gatea su contenido con `enabled_modules.big_screen`; consulta Social/Photo Live solo cuando `enabled_modules.gallery` está activo, y dedicatorias solo si `guestbook` también está activo. QR y resultados de Play se omiten cuando Play está apagado, sin bloquear Social/Live.
- Las fotos de Social usan el lector de galería existente, paginado, y solo se firman si `moderation_status=approved`, `consent_accepted=true` y `allow_big_screen=true`. Realtime escucha cambios de `events`, `media` y, con `guestbook` activo, `messages`; hay actualización de respaldo cada 60 s, sincronización de Social cada 15 min para renovar URLs y actualización al volver la conexión.
- Se implementó una programación ponderada por recencia/featured sin excluir fotos antiguas, sin duplicados en cada ciclo, con escenas individual/duo/tríptico/mosaico, adaptación horizontal/vertical, precarga, filtro de imágenes fallidas y alternativas desde assets firmados de la invitación.
- Nueva vista reutilizable `LivePhotoSceneView`; la SQL 030 amplía el JSON del RPC existente sin cambiar RLS, grants ni el comportamiento de Social. No se aplicó SQL remoto. La 030 debe instalarse en `aurevia-dev` para que Live vea los flags; antes de ello el filtro falla de forma cerrada.
- Pruebas `node --test src/features/play-individual/livePhotoSchedule.test.mjs`: 4 aprobadas. `npm.cmd run build`: aprobado; permanece advertencia de chunks grandes. Navegador físico/automatizado pendiente; CUA no conecta. No se repitieron pruebas SQL previas.

- Ajuste de consolidación: `socialRealtime.ts` mantiene una suscripción compartida y con conteo de referencias por cliente/evento. `AureviaSocialPage` y Live comparten el mismo canal para cambios de `media`, `messages` y `events`; la limpieza diferida evita duplicados durante el ciclo de montaje de React. La compilación final pasó después del ajuste.

## 2026-12-01 · Aurevia Live independiente

- Studio ya habilitaba `big_screen` de forma independiente; se conserva ese contrato y el CTA de proyección ahora abre la ruta propia `/live/:eventSlug`.
- `src/features/live/pages/AureviaLivePage.tsx` reutiliza el orquestador automático existente; no duplica escenas, consultas, galería ni permisos. `/play/:eventSlug/individual/live` redirige a `/live/:eventSlug`, preservando query y hash, incluido el pase temporal de ensayo.
- Live detiene la suscripción Social cuando `gallery` está apagado y la restaura al habilitarlo. Sin Social/Play usa bienvenida, fotografías autorizadas de la invitación y cierre; QR/resultados dependen de Play y fotos/dedicatorias de sus permisos Social correspondientes.
- Se agregó la migración local `20261201000031_live_legacy_screen_module_gate.sql`: la RPC de pantalla emparejada bloquea proyección cuando `big_screen` está apagado y filtra fotos por aprobación, consentimiento y permiso de pantalla. No crea tablas ni cambia grants/RLS. No aplicada a Supabase.
- Pendiente validar migraciones 030/031 en `aurevia-dev` y probar navegador. Esta sesión no ejecutó SQL remoto ni publicó.
- Validación de esta consolidación: `npm.cmd run build` aprobó TypeScript y Vite; `git diff --check` no reportó errores (solo avisos de conversión CRLF de Git). La prueba de navegador y la aplicación de 030/031 siguen pendientes.

## 2026-12-01 · Aurevia Live Auto

- El Centro de Control incorpora un panel principal con activación independiente, modo automático predeterminado, inicio/fin opcionales, contenidos, ritmo, vista previa y apertura/copia del enlace público de solo proyección. El programador manual, biblioteca, pairing, historial y control de escenas quedan agrupados en «Controles avanzados»; se conservaron las funciones existentes.
- `PlayAutomaticLive` consume la configuración guardada, usa escenas reales disponibles y ajusta el ritmo (6/9/14 s). Antes del inicio conserva bienvenida; al finalizar presenta únicamente premio oficial disponible y despedida. Social/Play se filtran por flags y el contenido de invitados no se consulta ni se proyecta sin un resumen agregado autorizado.
- Reutiliza Photo Live/Social, Realtime compartido y signed URLs. Conserva la última proyección en memoria por máximo 120 s ante desconexión; la elimina al vencer. Los mensajes de voz siguen solo bajo reproducción manual avanzada.
- La configuración usa `live_program_state.automation_config` y RLS existente; migración local `20261201000032_live_automatic_configuration.sql`, pendiente de aplicar en `aurevia-dev`. No se cambió RLS ni se ejecutó SQL remoto.
- Validación final de Live Auto: `npm.cmd run build` aprobó TypeScript y Vite (advertencia existente por chunks grandes); 8 pruebas automatizadas de estados por módulos, horarios/zona horaria/ritmo y programación fotográfica aprobaron. No fue posible abrir el navegador local: el native pipe de Computer Use no está disponible; no se inició otro servidor. No se validó el panel con datos reales ni una sesión prolongada.
- Cobertura pendiente antes de declarar Live Auto terminado: prueba E2E del panel con combinaciones reales Social/Play, retiro realtime, expiración de caché y sesión prolongada; requiere migraciones 030–032 en `aurevia-dev` y navegador disponible. No usar datos reales fuera de celebraciones de ensayo.

## 2026-12-01 · Demostración integral 30 invitados · bloqueo de entorno

- Verificación de solo lectura: no hay servidor escuchando en 5173, 5174 ni 5175. `.env.local` apunta a Supabase `xaqlpbtobdnqpooostfd`, que no coincide con el desarrollo autorizado `qyjiqluwzhkyiwvfwepe`; no se inició Vite ni se ejecutó ninguna escritura remota para evitar conectar al proyecto equivocado.
- Preparado `supabase/fixtures/valeria_alejandro_30_invitados.csv`: 30 invitados sintéticos, 5 grupos de mesa de 6, UTF-8 con BOM, compatible con el importador existente. No contiene teléfonos ni correos; la importación queda pendiente hasta corregir el destino.
- Evento, estados de RSVP/check-in, módulos, fotos en Storage, contenidos persistidos de Play y enlaces reales todavía no creados ni verificados. No se ejecutó SQL ni se autenticó Supabase CLI.
- Siguiente paso bloqueado: corregir `.env.local` para que use exclusivamente el URL y la anon key pública de `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`), sin compartir claves por chat. Después confirmar el servidor y continuar con la preparación vía Studio/importador oficial.

## 2026-12-01 · Entorno de demostración (corrección)

- `npm run dev:aurevia-dev` fija `https://qyjiqluwzhkyiwvfwepe.supabase.co` y lee la clave pública desde `.env.aurevia-dev.local`; `.env.local` no se usa en este modo. La variable existe y permanece ignorada por Git; no se imprimió ni modificó. No se requirieron claves nuevas.
- CSV de 30 invitados sintéticos listo en `supabase/fixtures/valeria_alejandro_30_invitados.csv` (5 mesas de 6, compatible con importador existente).
- El puerto 5174 estaba libre al consultar, pero otro proceso tomó el puerto antes de iniciar Vite; el arranque intentado falló por puerto ocupado. No se detuvo ningún proceso ni se lanzó un servidor duplicado. Aún falta verificar la identidad de ese listener.
- No se creó ni modificó una celebración en remoto: no hay una sesión administrativa comprobable disponible para operar Studio y no se ejecutó SQL. Faltan evento, importación del CSV, estados Guest, contenido Social autorizado, Play/Live y acceso Mi celebración. La nota anterior que atribuía el bloqueo a `.env.local` queda reemplazada por esta configuración confirmada.

## 2026-12-01 · Paquete SQL de demostración Valeria & Alejandro

- Preparada y abierta en el Escritorio la carpeta `C:\Users\braiiner\Desktop\AUREVIA_DEMO_30` con `00_VALIDAR.sql`, `01_CREAR_DEMO.sql`, `02_COMPROBAR.sql`, `LEEME.txt` y el asset editorial de portada preexistente.
- El SQL usa el slug `valeria-alejandro-demo-30` y UUID reservado `d30a0000-2026-4a30-8e30-000000000030`; inserta únicamente datos TEST, no actualiza ni elimina eventos ajenos. Los 30 invitados y cinco mesas reflejan el fixture CSV existente.
- Las guardas exigen superadmin único, tablas/RPCs oficiales, RLS activa y dependencias de fotografía/Live Auto. 01 crea un borrador para conservar el versionado oficial; debe publicarse desde Studio. No crea sesiones, tokens, resultados, check-ins, fotos ni mensajes.
- Validación local realizada: cuatro archivos pasan decodificación UTF-8 estricta; fixture = 31 líneas (cabecera + 30 filas); script de creación tiene BEGIN/COMMIT, serie de 30 invitados y no contiene DELETE. No se ejecutó SQL remoto ni se probó ejecución PostgreSQL.
- El puerto 5175 ya tiene listener, pero no inicié ni reinicié proceso. Enlaces de rutas incluidos en LEEME; todavía no son funcionales hasta ejecutar SQL, publicar el borrador y verificar el servidor/sesión. La identidad del listener no se pudo comprobar con el permiso actual.
## 2026-12-01 · Paquete de migraciones Live 030–032

- Añadidos en `AUREVIA_DEMO_30`: `00_VERIFICAR_MIGRACIONES.sql` (solo lectura, verifica estructura/RLS/grants/triggers efectivos); `00_VALIDAR_MIGRACIONES.sql` (ejecuta 030→032 dentro de transacción y revierte); `00_INSTALAR_MIGRACIONES.sql` (misma secuencia idempotente y atómica, commit al final).
- Los cuerpos SQL provienen de las tres migraciones locales. Se valida el lector de fotos con su firma real de cinco argumentos y se reaplican únicamente los grants previstos (authenticated, sin anon).
- Se conservaron los tres scripts de la demo. Ajuste puntual en `01_CREAR_DEMO.sql` para comprobar la firma real de `list_approved_gallery_media` (5 argumentos), evitando un falso bloqueo después de instalar 030.
- Copia en Escritorio cotejada por hash. No se ejecutó SQL remoto. Validación disponible solo estática (UTF-8, orden, ROLLBACK/COMMIT); falta ejecución manual en aurevia-dev.
## 2026-12-01 · Fecha inválida en demostración TEST

- Causa localizada en `AUREVIA_DEMO_30/01_CREAR_DEMO.sql`: `draft_config.eventDate` se serializaba con `to_char(...OF)`, cuyo sufijo no necesariamente cumple ISO para JavaScript. `event_date` SQL es el timestamp real; `timezone` es `America/Bogota`; `published_config` se deja NULL porque el evento se crea como borrador. `EventCover` llamaba `Intl.DateTimeFormat.format(new Date(...))` sin validar y lanzaba `RangeError`.
- Agregado parser/formateador común que normaliza fecha ausente, incompleta o inválida a NULL/“Fecha por confirmar”, valida zona horaria y rechaza guardar fechas inválidas. `EventCover`, portada XV, editor de enlaces, panel Play y portal de Mi celebración usan tratamiento seguro.
- Preparado `AUREVIA_DEMO_30/03_CORREGIR_FECHA_TEST.sql`: acotado al UUID+slug TEST, confirma 30 invitados, 5 mesas y módulos existentes; copia `event_date` real a JSON ISO UTC en borrador/publicado y no publica ni cambia otros campos. No se ejecutó remoto.
- Pruebas: `node --test src/lib/eventDate.test.mjs` (4/4); suite de visibilidad existente + fechas (12/12); `npm run build` (TypeScript/Vite aprobado; aviso existente de bundle grande). SQL correctivo solo validado estáticamente.
- Invitación, Social, Play y Live filtran eventos draft; Studio debe publicar mediante `publish_event`. Mi celebración requiere cliente autorizado. Sin sesión navegador/SQL no se verificó E2E; no se creó evento duplicado.

## 2026-12-01 · Centro de demostración Valeria & Alejandro

- Añadida la ruta protegida `/admin/demo-experience`, restringida en lectura al UUID y slug TEST existentes. Muestra estado real de publicación, módulos, Guest, fotos/dedicatorias autorizadas, resumen oficial de Play y acceso a Studio, Social, Play, Live y Mi celebración.
- Los indicadores vuelven a consultarse cada 15 s y provienen de tablas/RPC existentes; si faltan permisos o migraciones se informa el error, sin cifras de reemplazo. No se crean datos, usuarios, sesiones ni archivos sintéticos desde el navegador.
- `npm.cmd run typecheck`: aprobado. `npm.cmd run build`: aprobado con advertencia preexistente de chunks grandes. La primera ejecución de Vite fue bloqueada por acceso del sandbox a `vite.config.ts`; compilación local elevada completó correctamente.
- Sin navegador autenticado ni acceso a sesión de Supabase no se verificaron el estado remoto del evento, la publicación, la ruta funcional ni las métricas. No se ejecutó SQL remoto ni se cambió el evento.
- Verificación local posterior: `http://127.0.0.1:5175` sirve Vite con `MODE=aurevia-dev`; el cliente efectivo selecciona referencia `qyjiqluwzhkyiwvfwepe`. No se imprimen ni se modifican claves. La ruta responde con la SPA, pero el puerto se encontraba ocupado y no se reinició. La sesión administrativa/evento no se comprobó dentro de la aplicación.
- Pendiente real: la simulación progresiva de tres minutos no está implementada. Requiere backend TEST-only con identificador de ejecución y limpieza acotada; hoy no hay RPC que genere identidades y actividad sintética mediante los flujos oficiales. La premiación simulada tampoco debe forzarse con la RPC normal. No habilitar botones que aparenten simular antes de disponer de esos mecanismos.

## 2026-12-01 · Aurevia Guest Simple · RSVP

- Eventos nuevos parten con `guestRsvp.mode=simple`, acompañantes permitidos y sección RSVP visible. Configuraciones anteriores sin la propiedad se resuelven como `advanced`; no se cambia su modalidad automáticamente. Studio permite seleccionar modo, permitir acompañantes, definir cupo previsto y mensaje de gracias.
- La invitación usa `EventSimpleRSVP`: nombre, sí/no, acompañantes, consentimiento, cierre por fecha límite, persistencia y bloqueo tras respuesta. Solo consulta el envío previo si ya existe una sesión; no inserta RSVP al abrir ni crea filas de Play/Social. El servidor asocia Auth anónimo con `invitation_groups`, `guests` y `rsvp_responses`, con unicidad event/user, bloqueo transaccional y cupo.
- Studio muestra respuestas reales, filtro/búsqueda, acompañantes, fecha original, corrección superadmin y exportación dentro de Gestión avanzada. Mi celebración conserva su vista autorizada existente y refresca cada 30 s.
- Migración 033 local: `supabase/migrations/20261201000033_guest_simple_rsvp.sql`. No aplicada remotamente. Paquete manual: `AUREVIA_SQL_PENDIENTE_GUEST/00_VALIDAR.sql`, `01_INSTALAR.sql`, `02_COMPROBAR.sql`, `LEEME.txt`. No se modificó Supabase ni producción.
- `npm.cmd run typecheck` y `npm.cmd run build`: aprobados; continúa advertencia preexistente de bundle grande. E2E RSVP, dos dispositivos, PIN, cliente y aislamiento quedan pendientes de aplicar/validar la 033 en aurevia-dev y probar con sesión real. No se borraron ni alteraron invitados TEST existentes.
- Limitación: la identidad es el usuario Auth anónimo persistido por navegador. Borrar sus datos o usar otro dispositivo puede producir otra identidad; no se usa IP ni fingerprinting y una respuesta familiar agrupa acompañantes.

## 2026-12-01 · Visibilidad del modo Guest en Studio

- Causa: el selector estaba en `AssistantAndRsvpEditor` dentro del editor de invitación; `GuestsManagerTab` solo consultaba `event.draft_config.guestRsvp.mode` y si faltaba el campo mostraba el flujo avanzado, sin selector para cambiarlo.
- Corrección: selector visible al inicio de Aurevia Guest (Confirmación sencilla/Gestión avanzada), guardado explícito por `saveEventDraft` oficial, indicador borrador/publicado y aviso para publicar desde Studio. El cambio solo modifica `guestRsvp` de la configuración y conserva `enabled_modules`, fecha del evento y registros; simple/avanzado cambia la vista principal sin borrar las herramientas.
- Confirmación técnica del servidor existente `5175`: Vite entrega `MODE=aurevia-dev`, referencia efectiva `qyjiqluwzhkyiwvfwepe`, y el módulo transformado contiene ambas opciones y la mutación de guardado. No reinicié servidor.
- `npm.cmd run typecheck` y `npm.cmd run build`: aprobados; advertencia conocida de chunks grandes.
- Prueba visual/E2E pendiente: Computer Use falló repetidamente al conectar su native pipe (error del sistema 2). No pude comprobar login, clic, publicación ni respuesta tras recargar en navegador. No hubo escritura remota ni se añadieron respuestas a los 30 invitados.
- Enlace de Studio: `http://localhost:5175/admin/events/d30a0000-2026-4a30-8e30-000000000030`. Para aplicar al público: elegir modo → Guardar modalidad → Publicar en Studio. La invitación usa el modo publicado; Mi celebración sigue leyendo la lista compartida existente.

## Consolidación comercial, Guest y RSVP demostrativo · 2026-12-02

- Catálogo en `commercialCatalog.ts`: códigos vigentes centralizados como Invita (`essential`, $50.000), Recuerda (`memories`, $80.000) y Celebra (`experience`, $130.000); `signature` queda interno, con `commerciallyVisible: false`. RSVP ahora es base de Invita; Recuerda habilita Social+Live; Celebra añade Play y ya no ofrece mesas, check-in ni cabina DJ como parte del plan. Las recomendaciones comerciales y comparativas reflejan esas cuatro experiencias.
- `EventCreatePage` reutiliza `PUBLIC_PLAN_CODES`; Guest avanzado activa mesas sin apagar RSVP sencillo. Dashboard etiqueta el plan usando Social/Live/Play, porque RSVP existe en los tres. Etiquetas de navegación simplificadas en Studio y Event Director.
- Las demos con `playVisibilitySource="demo"` usan RSVP local simulado: no consultan ni envían a Supabase; muestran Sí/No y aviso explícito. `DemoEventPortalPage` conserva su estado de ensayo local y ya ofrece respuesta negativa simulada. Demos antiguas que recomendaban `signature` ahora recomiendan el plan público Celebra.
- Mi celebración oculta «Pendientes»/«Parciales» cuando los agregados reales son cero y muestra respuestas recibidas en modo sencillo; preserva la API protegida existente.
- Validación: `npm.cmd run typecheck` aprobado; `npm.cmd run build` aprobado (advertencia conocida de chunks >500 kB); `test:play-visibility` 8/8 y `test:play-fixtures` 1/1 aprobados. No se ejecutó SQL, no se modificó Supabase ni producción.
- Pendiente: revisión E2E visual con sesión de `aurevia-dev` y confirmación del catálogo remoto `commercial_packages`; el canal nativo Computer Use falló con `Computer Use native pipe is unavailable` (error del sistema 2). Studio ofrece la acción existente «Aplicar [plan]» para sincronizar el catálogo al entorno autorizado, pero no se ejecutó.

## Auditoría tecnológica y ejecución de bajo costo · 2026-12-03

Se revisaron infraestructura versionada, módulos, contratos, pruebas y reportes de lanzamiento. TypeScript y las 21 pruebas unitarias aprobaron. Vite quedó pendiente por acceso denegado de esbuild al resolver vite.config.ts. Pendientes: facturación y cuotas efectivas, recorrido autenticado por rol y validación física en móvil e iPad. El piloto prioriza RSVP en Mi celebración y un preset Hero reutilizable en Studio con $0 COP adicionales previstos dentro de cuotas existentes. Sin cambios de aplicación, base de datos ni despliegue.

[Inventario, costos, prompts de Antigravity y criterios de aprobación](https://chatgpt.com/space/page_2d9f2633c0c08191a988e41bac0c1eca)
