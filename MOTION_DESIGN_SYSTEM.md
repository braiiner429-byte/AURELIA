# AUREVIA — Sistema de Motion Design y Efectos

## 1. Arquitectura Reutilizable
- `src/components/cinematic/MotionContext.tsx`: Proveedor global (`MotionPreferencesProvider`) que detecta `prefers-reduced-motion`, gestiona el botón de reducción de efectos (`EffectsToggleButton`) y provee `useViewportVisibility` (`IntersectionObserver`).
- `src/components/cinematic/LightingEffects.tsx`: Biblioteca de 9 efectos optimizados:
  - `GoldenDust` (Canvas 2D ligero pausado fuera de pantalla).
  - `GoldenBokeh`, `CrystalLight`, `SilkMotion`, `MetallicShine`, `AmbientGlow`, `PetalFlow`, `CinematicLight` (CSS/GPU transform y opacity).
  - `SoftParallax` (scroll throttled con `requestAnimationFrame`).
- `src/components/cinematic/RevealOnScroll.tsx`: Transiciones entre secciones (`fade-up`, `fade-in`, `scale-subtle`, `slide-left`, `slide-right`, `curtain`).

## 2. Catálogo de Aperturas Cinematográficas (`EventIntroOverlay.tsx`)
| Código | ID | Descripción |
| :---: | :--- | :--- |
| **A** | `envelope_seal` | Sobre digital con sello personalizado y monograma |
| **B** | `monogram_reveal` | Aparición elegante del monograma |
| **C** | `silk_curtains` | Cortinas de seda deslizándose lateralmente |
| **D** | `cinematic_light` | Iluminación cinematográfica sobre portada |
| **E** | `number_reveal` | Revelación progresiva de número o edad (ej. `15`, `40`) |
| **F** | `photo_fade` | Aparición suave de la fotografía sin alterar rasgos |
| **G** | `minimalist` | Apertura minimalista veloz |

Todas incluyen botón **"Saltar introducción →"**, opción **"Entrar sin sonido"** y configuración de primera visita (`introFirstVisitOnly`).

## 3. Rendimiento y Accesibilidad
- Pausa automática de partículas cuando el contenedor sale del viewport.
- Respeto estricto de `@media (prefers-reduced-motion: reduce)` en `src/index.css`.
- Sin efectos estroboscópicos ni destellos rápidos.
