import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { EditorialPicture } from './EditorialPicture';
import {
  DEFAULT_IMMERSIVE_GALLERY_ITEMS,
  DEFAULT_IMMERSIVE_SCENE_CONFIG,
  IMMERSIVE_CATEGORY_SHORTCUTS,
  type ImmersiveGalleryItemConfig,
  type ImmersiveGallerySceneConfig,
} from './immersiveGalleryConfig';

gsap.registerPlugin(ScrollTrigger);

export type ImmersiveGalleryStage = 'A' | 'B' | 'C' | 'D' | 'E';

export interface AureviaImmersiveGalleryProps {
  id?: string;
  items?: readonly ImmersiveGalleryItemConfig[];
  sceneConfig?: Partial<ImmersiveGallerySceneConfig>;
  reducedMotion?: boolean;
  showCategoryShortcuts?: boolean;
  demoHref?: string;
  onStageChange?: (stage: ImmersiveGalleryStage, progress: number) => void;
  /** Cuando se integra en la página comercial principal, sincroniza la categoría elegida con el configurador */
  onSelectCategory?: (category: CelebrationCategoryId) => void;
}

const CALLIGRAPHY_FONT_LINK_ID = 'aurevia-pinyon-script-font';
const CALLIGRAPHY_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap';

function resolveStageFromProgress(p: number): ImmersiveGalleryStage {
  if (p < 0.22) return 'A';
  if (p < 0.42) return 'B';
  if (p < 0.62) return 'C';
  if (p < 0.86) return 'D';
  return 'E';
}

/**
 * Monograma vectorial oficial de AUREVIA («A» geométrica exacta de AureviaLogo)
 * enmarcado con detalle editorial inspirado en el sello museográfico central.
 */
function AureviaGalleryCrest() {
  return (
    <div
      className="inline-flex items-center gap-3.5 text-[#EAE0D0]/95"
      aria-label="Aurevia"
    >
      <span className="font-serif text-[11px] tracking-[0.36em] text-[#C6A56B] uppercase">
        A
      </span>

      <svg
        width="40"
        height="40"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_16px_rgba(2,2,2,0.85)]"
      >
        <circle
          cx="32"
          cy="32"
          r="27.5"
          stroke="#C6A56B"
          strokeOpacity="0.88"
          strokeWidth="1.5"
        />
        <rect
          x="32"
          y="8.5"
          width="33.2"
          height="33.2"
          transform="rotate(45 32 8.5)"
          stroke="#FAF7F2"
          strokeOpacity="0.5"
          strokeWidth="1.1"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M32 16L43 45H38.1L35.5 37.8H28.5L25.9 45H21L32 16ZM29.7 34.1H34.3L32 26.5L29.7 34.1Z"
          fill="#FAF7F2"
        />
      </svg>

      <span className="font-serif text-[11px] tracking-[0.36em] text-[#C6A56B] uppercase">
        E
      </span>
    </div>
  );
}

interface GalleryPhotoSlotProps {
  item: ImmersiveGalleryItemConfig;
  viewportTier: 'desktop' | 'tablet' | 'mobile';
  isHighlighted: boolean;
  isDimmed: boolean;
  shouldReduceMotion: boolean;
  isInViewport: boolean;
  isTappedOnTouch: boolean;
  isCategorySelected: boolean;
  onHoverEnter: (id: string) => void;
  onHoverLeave: (id: string) => void;
  onTouchFirstTap: (id: string) => void;
  demoHref?: string;
  onCommercialPick?: (category: CelebrationCategoryId) => void;
}

const GalleryPhotoSlot = memo(function GalleryPhotoSlot({
  item,
  viewportTier,
  isHighlighted,
  isDimmed,
  shouldReduceMotion,
  isInViewport,
  isTappedOnTouch,
  isCategorySelected,
  onHoverEnter,
  onHoverLeave,
  onTouchFirstTap,
  demoHref,
  onCommercialPick,
}: GalleryPhotoSlotProps) {
  const layout =
    viewportTier === 'desktop'
      ? item
      : viewportTier === 'tablet'
        ? item.tablet
        : (item.mobile ?? item.tablet);

  const staticTransform = shouldReduceMotion
    ? `translate3d(-50%, -50%, ${layout.depthZ * 0.45}px) rotateX(${item.restingRotation.x}deg) rotateY(${item.restingRotation.y}deg) rotateZ(${item.restingRotation.z}deg)`
    : undefined;

  return (
    <div
      data-ig-slot={item.id}
      data-ig-category={item.category}
      style={{
        left: `${layout.posX}%`,
        top: `${layout.posY}%`,
        width: `${layout.widthPct}%`,
        height: `${layout.heightPct}%`,
        zIndex: isHighlighted ? 16 : item.visualOrder,
        transformStyle: 'preserve-3d',
        transform: staticTransform,
        willChange: isInViewport && !shouldReduceMotion ? 'transform, opacity' : 'auto',
      }}
      className="absolute"
    >
      <Link
        to={item.directHref ?? demoHref ?? item.href}
        aria-label={`${item.categoryLabel} — ${item.editorialNote}. ${item.directHref ? 'Explorar demostración oficial' : demoHref ? 'Ver la demostraci\u00f3n insignia' : 'Ir al selector de experiencias'}`}
        onMouseEnter={() => onHoverEnter(item.id)}
        onMouseLeave={() => onHoverLeave(item.id)}
        onFocus={() => onHoverEnter(item.id)}
        onBlur={() => onHoverLeave(item.id)}
        onClick={(e) => {
          if (viewportTier !== 'desktop' && !isTappedOnTouch && !isCategorySelected) {
            e.preventDefault();
            onTouchFirstTap(item.id);
            return;
          }
          if (onCommercialPick) {
            e.preventDefault();
            onCommercialPick(item.category);
          }
        }}
        style={{
          transform: isHighlighted
            ? 'translate3d(0px, -4px, 28px) scale(1.032)'
            : 'translate3d(0px, 0px, 0px) scale(1)',
        }}
        className={`group relative block h-full w-full overflow-hidden rounded-none bg-[#0A0908] transition-[transform,opacity,filter,outline-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6A56B] ${
          isDimmed ? 'opacity-65 brightness-90' : 'opacity-100'
        } ${
          isHighlighted
            ? 'outline outline-1 outline-[#C6A56B]/80 brightness-105'
            : 'outline outline-1 outline-transparent'
        }`}
      >
        <EditorialPicture
          src={item.imageSrc}
          alt={`${item.categoryLabel} — ${item.editorialNote}`}
          priority={item.priority}
          loading={item.priority ? 'eager' : 'lazy'}
          width={640}
          height={640}
          style={{ objectPosition: item.objectPosition }}
          className="h-full w-full rounded-none object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
        />

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020202]/90 via-[#020202]/20 to-transparent transition-opacity duration-300 ${
            isHighlighted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        />

        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5 sm:p-3.5 transition-all duration-300 ${
            isHighlighted
              ? 'translate-y-0 opacity-100'
              : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
          }`}
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.22em] text-[#C6A56B] uppercase sm:text-[10px]">
              <span className="h-1.5 w-1.5 bg-[#C6A56B]" />
              {item.categoryLabel}
            </span>
            <p className="mt-0.5 hidden truncate font-serif text-xs italic text-[#FAF7F2]/90 sm:block">
              {item.editorialNote}
            </p>
          </div>
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[#C6A56B]/65 bg-[#020202]/80 text-[#FAF7F2]">
            <ArrowUpRight className="h-3.5 w-3.5 text-[#C6A56B]" />
          </span>
        </div>
      </Link>
    </div>
  );
});

/**
 * SECCIÓN INMERSIVA 3D — «EL ARTE DE CELEBRAR» (`AureviaImmersiveGallery`)
 * Reproducción de alta fidelidad compositiva, espacial y cinética inspirada en
 * "Impressions of Heritage", construida íntegramente con fotografías, tipografía,
 * identidad y rutas comerciales reales de Aurevia.
 */
export function AureviaImmersiveGallery({
  id = 'arte-de-celebrar',
  items = DEFAULT_IMMERSIVE_GALLERY_ITEMS,
  sceneConfig: sceneOverrides,
  reducedMotion: externalReducedMotion = false,
  showCategoryShortcuts = true,
  demoHref,
  onStageChange,
  onSelectCategory,
}: AureviaImmersiveGalleryProps) {
  const config: ImmersiveGallerySceneConfig = useMemo(
    () => ({ ...DEFAULT_IMMERSIVE_SCENE_CONFIG, ...sceneOverrides }),
    [sceneOverrides],
  );

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRigRef = useRef<HTMLDivElement>(null);
  const onStageChangeRef = useRef(onStageChange);
  onStageChangeRef.current = onStageChange;

  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const [viewportTier, setViewportTier] = useState<'desktop' | 'tablet' | 'mobile'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth < 768) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  });
  const [isInViewport, setIsInViewport] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CelebrationCategoryId | null>(null);
  const [tappedMobileItemId, setTappedMobileItemId] = useState<string | null>(null);

  const shouldReduceMotion = externalReducedMotion || systemReducedMotion;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!document.getElementById(CALLIGRAPHY_FONT_LINK_ID)) {
      const link = document.createElement('link');
      link.id = CALLIGRAPHY_FONT_LINK_ID;
      link.rel = 'stylesheet';
      link.href = CALLIGRAPHY_FONT_HREF;
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMqChange = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    mq.addEventListener('change', onMqChange);

    const onResize = () => {
      const w = window.innerWidth;
      setViewportTier(w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop');
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(Boolean(entry?.isIntersecting));
      },
      { rootMargin: '180px 0px', threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const rig = cameraRigRef.current;
    if (!stage || !rig || shouldReduceMotion || !isInViewport || viewportTier !== 'desktop') {
      if (rig) {
        gsap.set(rig, { rotationX: 0, rotationY: 0 });
      }
      return;
    }

    const quickRotY = gsap.quickTo(rig, 'rotationY', { duration: 0.85, ease: 'power3.out' });
    const quickRotX = gsap.quickTo(rig, 'rotationX', { duration: 0.85, ease: 'power3.out' });

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      quickRotY(nx * 4.0);
      quickRotX(-ny * 2.8);
    };

    const handlePointerLeave = () => {
      quickRotY(0);
      quickRotX(0);
    };

    stage.addEventListener('pointermove', handlePointerMove, { passive: true });
    stage.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [shouldReduceMotion, isInViewport, viewportTier]);

  const activeItems = useMemo(() => {
    if (viewportTier === 'mobile') {
      return items.filter((it) => it.mobile !== null);
    }
    return items;
  }, [items, viewportTier]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      if (shouldReduceMotion) {
        onStageChangeRef.current?.('D', 0.75);
        return;
      }

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 1024px)',
          isTablet: '(min-width: 768px) and (max-width: 1023px)',
          isMobile: '(max-width: 767px)',
        },
        (context) => {
          const { isDesktop, isTablet } = context.conditions as {
            isDesktop: boolean;
            isTablet: boolean;
            isMobile: boolean;
          };

          const zScale = isDesktop ? 1 : isTablet ? 0.78 : 0.56;

          const overlineEl = stage.querySelector<HTMLElement>('[data-ig-overline]');
          const line1El = stage.querySelector<HTMLElement>('[data-ig-line="1"]');
          const line2El = stage.querySelector<HTMLElement>('[data-ig-line="2"]');
          const crestEl = stage.querySelector<HTMLElement>('[data-ig-crest]');
          const titleGroupEl = stage.querySelector<HTMLElement>('[data-ig-title-group]');
          const slotEls = Array.from(stage.querySelectorAll<HTMLElement>('[data-ig-slot]'));

          const tl = gsap.timeline({
            defaults: { ease: 'power2.out' },
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom bottom',
              scrub: config.scrubSmoothing,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                onStageChangeRef.current?.(resolveStageFromProgress(p), p);
              },
            },
          });

          tl.addLabel('stageA', 0)
            .addLabel('stageB', 0.22)
            .addLabel('stageC', 0.42)
            .addLabel('stageD', 0.64)
            .addLabel('stageE', 0.86);

          // El plano tipográfico permanece siempre por delante en Z (>130 * zScale) para evitar intersecciones 3D sobre las letras
          if (overlineEl && line1El && line2El && crestEl && titleGroupEl) {
            gsap.set(titleGroupEl, { y: 0, z: 145 * zScale, opacity: 1 });
            gsap.set(overlineEl, { opacity: 0, y: 16 });
            gsap.set([line1El, line2El], {
              opacity: 0,
              yPercent: 32,
              clipPath: 'inset(0% -10% 105% -10%)',
            });
            gsap.set(crestEl, { opacity: 0, y: 12, scale: 0.88 });

            tl.to(
              overlineEl,
              {
                opacity: 1,
                y: 0,
                duration: 0.22,
                ease: 'power2.out',
              },
              0.22,
            )
              .to(
                line1El,
                {
                  opacity: 1,
                  yPercent: 0,
                  clipPath: 'inset(-24% -10% -28% -10%)',
                  duration: 0.26,
                  ease: 'power3.out',
                },
                0.27,
              )
              .to(
                line2El,
                {
                  opacity: 1,
                  yPercent: 0,
                  clipPath: 'inset(-24% -10% -28% -10%)',
                  duration: 0.28,
                  ease: 'power3.out',
                },
                0.33,
              )
              .to(
                crestEl,
                {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.22,
                  ease: 'power2.out',
                },
                0.42,
              )
              .to(
                titleGroupEl,
                {
                  y: -18 * zScale,
                  z: 165 * zScale,
                  opacity: 0.94,
                  duration: 0.14,
                  ease: 'sine.inOut',
                },
                0.86,
              );
          }

          slotEls.forEach((slotEl) => {
            const itemId = slotEl.dataset.igSlot;
            const cfg = items.find((i) => i.id === itemId);
            if (!cfg) return;

            const placement = isDesktop
              ? { depthZ: cfg.depthZ }
              : isTablet
                ? cfg.tablet
                : (cfg.mobile ?? cfg.tablet);

            const startZ = cfg.entryZ * zScale;
            const targetZ = Math.min(36 * zScale, placement.depthZ * zScale);
            const rotFactor = isDesktop ? 1 : isTablet ? 0.82 : 0.65;

            gsap.set(slotEl, {
              xPercent: -50,
              yPercent: -50,
              z: startZ,
              rotationX: cfg.entryRotation.x * rotFactor,
              rotationY: cfg.entryRotation.y * rotFactor,
              rotationZ: cfg.entryRotation.z * rotFactor,
              scale: cfg.entryScale,
              opacity: 0,
              transformOrigin: '50% 50%',
            });

            const arrivalDuration = 0.52;
            tl.to(
              slotEl,
              {
                z: targetZ,
                rotationX: cfg.restingRotation.x * rotFactor,
                rotationY: cfg.restingRotation.y * rotFactor,
                rotationZ: cfg.restingRotation.z * rotFactor,
                scale: cfg.restingScale,
                opacity: 1,
                duration: arrivalDuration,
                ease: 'power2.out',
              },
              cfg.delay,
            );

            const driftStart = Math.max(0.64, cfg.delay + arrivalDuration);
            if (driftStart < 0.85) {
              tl.to(
                slotEl,
                {
                  z: Math.min(54 * zScale, targetZ + 14 * cfg.motionIntensity * zScale),
                  yPercent: -50 - (cfg.motionIntensity - 1) * 3.8,
                  duration: 0.86 - driftStart,
                  ease: 'sine.inOut',
                },
                driftStart,
              );
            }

            const isForegroundWave = cfg.delay <= 0.12;
            tl.to(
              slotEl,
              {
                z: isForegroundWave
                  ? Math.min(68 * zScale, targetZ + 38 * cfg.motionIntensity * zScale)
                  : targetZ - 64 * zScale,
                scale: isForegroundWave ? cfg.restingScale * 1.035 : cfg.restingScale * 0.965,
                opacity: isForegroundWave ? 0.96 : 0.8,
                duration: 0.14,
                ease: 'power1.inOut',
              },
              0.86,
            );
          });
        },
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [shouldReduceMotion, config, items], revertOnUpdate: true },
  );

  const handleHoverEnter = useMemo(() => (itemId: string) => setHoveredId(itemId), []);
  const handleHoverLeave = useMemo(
    () => (itemId: string) => setHoveredId((prev) => (prev === itemId ? null : prev)),
    [],
  );
  const handleTouchFirstTap = useMemo(() => (itemId: string) => setTappedMobileItemId(itemId), []);

  const activePinPct =
    viewportTier === 'desktop'
      ? config.desktopPinScrollPct
      : viewportTier === 'tablet'
        ? config.tabletPinScrollPct
        : config.mobilePinScrollPct;

  const hasActiveFilter =
    hoveredId !== null || tappedMobileItemId !== null || selectedCategory !== null;

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-label="El arte de Celebrar — Galería editorial tridimensional Aurevia"
      data-reduced-motion={shouldReduceMotion ? 'true' : 'false'}
      data-viewport-active={isInViewport ? 'true' : 'false'}
      style={
        shouldReduceMotion ? undefined : { height: `${100 + activePinPct}svh` }
      }
      className={`relative w-full bg-[#080808] text-[#FAF7F2] ${
        shouldReduceMotion ? 'min-h-[100svh] overflow-x-clip py-16' : ''
      }`}
    >
      {/* Escenario tridimensional fijado por compositor nativo sticky (CLS = 0) */}
      <div
        ref={stageRef}
        style={{
          perspective: `${config.perspectivePx}px`,
          perspectiveOrigin: '50% 50%',
        }}
        className={`mx-auto flex w-full max-w-[1600px] items-center justify-center overflow-hidden px-3 pt-14 pb-12 sm:px-6 sm:pt-16 sm:pb-12 md:px-10 ${
          shouldReduceMotion ? 'relative min-h-[88svh]' : 'sticky top-0 h-[100svh]'
        }`}
      >
        <div
          ref={cameraRigRef}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative h-full max-h-[860px] w-full max-w-[1440px]"
        >
          {activeItems.map((item) => {
            const isHighlighted =
              hoveredId === item.id ||
              tappedMobileItemId === item.id ||
              (selectedCategory !== null && selectedCategory === item.category);

            const isDimmed = hasActiveFilter && !isHighlighted;

            return (
              <GalleryPhotoSlot
                key={item.id}
                item={item}
                viewportTier={viewportTier}
                isHighlighted={isHighlighted}
                isDimmed={isDimmed}
                shouldReduceMotion={shouldReduceMotion}
                isInViewport={isInViewport}
                isTappedOnTouch={tappedMobileItemId === item.id}
                isCategorySelected={selectedCategory === item.category}
                onHoverEnter={handleHoverEnter}
                onHoverLeave={handleHoverLeave}
                onTouchFirstTap={handleTouchFirstTap}
                demoHref={demoHref}
                onCommercialPick={onSelectCategory}
              />
            );
          })}

          {/* Velo atmosférico central calibrado para legibilidad nítida del título marfil */}
          <div
            aria-hidden="true"
            style={{
              transform: 'translate3d(0px, 0px, 76px)',
              background:
                viewportTier === 'mobile'
                  ? 'radial-gradient(ellipse 84% 44% at 50% 46%, rgba(4,4,4,0.84) 0%, rgba(4,4,4,0.52) 56%, rgba(4,4,4,0) 100%)'
                  : 'radial-gradient(ellipse 62% 46% at 50% 50%, rgba(4,4,4,0.80) 0%, rgba(4,4,4,0.46) 56%, rgba(4,4,4,0) 100%)',
            }}
            className="pointer-events-none absolute inset-0 z-20"
          />

          {/* Conjunto tipográfico monumental en plano frontal 3D */}
          <div
            data-ig-title-group=""
            style={{
              transform: shouldReduceMotion ? 'translate3d(0px, 0px, 90px)' : undefined,
            }}
            className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-2 text-center sm:px-4"
          >
            <p
              data-ig-overline=""
              style={{
                fontFamily: "'Pinyon Script', 'Cormorant Garamond', Georgia, cursive",
                fontSize: 'clamp(1.85rem, 3.35vw, 3.35rem)',
                lineHeight: 1.05,
                textShadow: '0 6px 28px rgba(2, 2, 2, 0.94)',
              }}
              className="pointer-events-none mb-1 min-h-[1.1em] font-normal tracking-[0.01em] text-[#F7F0E4] sm:mb-2"
            >
              {config.calligraphyOverline}
            </p>

            <h2
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: 'clamp(3.35rem, 12.2vw, 11.2rem)',
                fontWeight: 300,
                lineHeight: 0.94,
                letterSpacing: '-0.03em',
                textShadow: '0 10px 42px rgba(2, 2, 2, 0.9)',
              }}
              className="pointer-events-none w-full max-w-[94vw] text-[#FAF7F2]"
            >
              <span data-ig-line="1" className="block whitespace-nowrap">
                <span>{config.titleLineOnePrefix} </span>
                <span
                  style={{
                    fontFamily: "'Pinyon Script', 'Cormorant Garamond', Georgia, cursive",
                    fontSize: '0.96em',
                    fontWeight: 400,
                    letterSpacing: '0em',
                  }}
                  className="inline-block px-[0.04em] text-[#F9F3E8]"
                >
                  {config.titleLineOneScript}
                </span>
              </span>

              <span data-ig-line="2" className="mt-[0.02em] block whitespace-nowrap">
                {config.titleLineTwo}
              </span>
            </h2>

            <div data-ig-crest="" className="pointer-events-none mt-4 sm:mt-6">
              <AureviaGalleryCrest />
            </div>
          </div>
        </div>

        {showCategoryShortcuts && (
          <nav
            aria-label="Explorar categorías de celebración"
            className="absolute inset-x-0 bottom-2 z-40 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="mx-auto flex w-max items-center gap-1.5 sm:gap-2">
              {IMMERSIVE_CATEGORY_SHORTCUTS.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <div key={cat.id} className="inline-flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setTappedMobileItemId(null);
                        setSelectedCategory((prev) => (prev === cat.id ? null : cat.id));
                      }}
                      onMouseEnter={() => {
                        if (viewportTier === 'desktop') setSelectedCategory(cat.id);
                      }}
                      onMouseLeave={() => {
                        if (viewportTier === 'desktop') setSelectedCategory(null);
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 border px-2.5 py-1 text-[9.5px] font-medium tracking-[0.17em] uppercase backdrop-blur-md transition lg:min-h-[36px] lg:px-3 lg:text-[10.5px] lg:tracking-[0.2em] ${
                        isSelected
                          ? 'border-[#C6A56B] bg-[#0E0B08]/95 text-[#FAF7F2]'
                          : 'border-white/14 bg-[#020202]/82 text-[#EAE0D0]/78 hover:border-[#C6A56B]/55 hover:text-[#FAF7F2]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 transition ${
                          isSelected ? 'bg-[#C6A56B]' : 'bg-white/25'
                        }`}
                      />
                      <span>{cat.label}</span>
                    </button>

                    {isSelected && (
                      onSelectCategory ? (
                        <button
                          type="button"
                          onClick={() => onSelectCategory(cat.id)}
                          className="ml-1 inline-flex min-h-[34px] items-center gap-1 border border-[#B99A65] bg-[#B99A65] px-2.5 py-1 text-[9.5px] font-bold tracking-[0.15em] text-[#080808] uppercase transition hover:bg-[#D7BD91] lg:min-h-[36px] lg:text-[10px]"
                        >
                          <span>Personalizar</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : (
                        <Link
                          to={cat.href}
                          className="ml-1 inline-flex min-h-[34px] items-center gap-1 border border-[#B99A65] bg-[#B99A65] px-2.5 py-1 text-[9.5px] font-bold tracking-[0.15em] text-[#080808] uppercase transition hover:bg-[#D7BD91] lg:min-h-[36px] lg:text-[10px]"
                        >
                          <span>Ver</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
