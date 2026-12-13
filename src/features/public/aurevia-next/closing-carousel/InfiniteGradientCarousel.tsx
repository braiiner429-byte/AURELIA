/**
 * Infinite Gradient 3D Carousel
 * Adapted from Clement Grellier's "Infinite Gradient 3D Carousel" (Codrops)
 * Copyright (c) 2009 - 2025 Clément Grellier (MIT License)
 * https://github.com/clementgrellier/gradientslider
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EditorialPicture } from '../EditorialPicture';
import { getMediaById } from '../media/celebrationMediaLibrary';
import {
  extractImagePaletteCached,
  fallbackFromIndex,
  type ExtractedPalette,
} from './colorExtractor';

export interface ClosingMomentSlide {
  id: string;
  category: string;
  phrase: string;
  src: string;
  pos: string;
  alt: string;
}

function closingSlideFromMedia(
  id: string,
  mediaId: string,
  category: string,
  phrase: string,
  fallbackSrc: string,
  fallbackPos: string,
  alt: string,
): ClosingMomentSlide {
  const asset = getMediaById(mediaId);
  return {
    id,
    category,
    phrase,
    src: asset ? asset.src : fallbackSrc,
    pos: asset ? asset.objectPosition : fallbackPos,
    alt,
  };
}

export const CLOSING_MOMENTS_SLIDES: readonly ClosingMomentSlide[] = [
  closingSlideFromMedia(
    'bodas',
    'wed-cover-editorial',
    'Bodas',
    'el comienzo de una nueva historia.',
    '/images/editorial/demo-wedding-cover.jpg',
    '50% 26%',
    'Bodas Aurevia: el comienzo de una nueva historia',
  ),
  closingSlideFromMedia(
    'xv-anos',
    'xv-glam-portrait',
    'XV años',
    'una noche para recordar.',
    '/images/demo/xv-glam-portrait.jpg',
    '50% 20%',
    'XV años Aurevia: una noche para recordar',
  ),
  closingSlideFromMedia(
    'cumpleanos',
    'bday-cover-editorial',
    'Cumpleaños',
    'celebrar la vida.',
    '/images/editorial/demo-birthday-cover.jpg',
    '50% 32%',
    'Cumpleaños Aurevia: celebrar la vida',
  ),
  closingSlideFromMedia(
    'baby-shower',
    'baby-cover-editorial',
    'Baby Shower',
    'la alegría de una nueva llegada.',
    '/images/editorial/baby-shower-cover.jpg',
    '66% 22%',
    'Baby Shower Aurevia: la alegría de una nueva llegada',
  ),
  closingSlideFromMedia(
    'graduaciones',
    'grad-cover-editorial',
    'Graduaciones',
    'el comienzo de nuevos sueños.',
    '/images/editorial/graduation-cover.jpg',
    '50% 22%',
    'Graduaciones Aurevia: el comienzo de nuevos sueños',
  ),
  closingSlideFromMedia(
    'corporativos',
    'corp-cover-editorial',
    'Corporativos',
    'grandes logros compartidos.',
    '/images/editorial/corporate-cover.jpg',
    '50% 34%',
    'Corporativos Aurevia: grandes logros compartidos',
  ),
] as const;

// Physics & 3D constants faithful to clementgrellier/gradientslider
const FRICTION = 0.9;
const WHEEL_SENS = 0.55;
const DRAG_SENS = 1.05;
const MAX_ROTATION = 28;
const MAX_DEPTH = 140;
const MIN_SCALE = 0.92;
const SCALE_RANGE = 0.1;

function mod(n: number, m: number) {
  if (m <= 0) return 0;
  return ((n % m) + m) % m;
}

function computeTransformComponents(screenX: number, vwHalf: number) {
  const norm = Math.max(-1, Math.min(1, screenX / Math.max(1, vwHalf)));
  const absNorm = Math.abs(norm);
  const invNorm = 1 - absNorm;

  const ry = -norm * MAX_ROTATION;
  const tz = invNorm * MAX_DEPTH;
  const scale = MIN_SCALE + invNorm * SCALE_RANGE;

  return { norm, absNorm, invNorm, ry, tz, scale };
}

interface InfiniteGradientCarouselProps {
  reducedMotion: boolean;
}

export function InfiniteGradientCarousel({ reducedMotion }: InfiniteGradientCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [canvasSupported] = useState(() => {
    if (typeof document === 'undefined') return false;
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('2d', { alpha: false }));
    } catch {
      return false;
    }
  });

  // Mutable physics & gradient state (never triggers React re-renders per frame)
  const stateRef = useRef({
    scrollX: 0,
    vX: 0,
    step: 340,
    track: 340 * CLOSING_MOMENTS_SLIDES.length,
    vwHalf: 600,
    activeIdx: -1,
    inView: false,
    palette: CLOSING_MOMENTS_SLIDES.map((_, i) => fallbackFromIndex(i)) as ExtractedPalette[],
    gradCurrent: { r1: 185, g1: 154, b1: 101, r2: 135, g2: 102, b2: 55 },
    bgFastUntil: 0,
  });

  const activeSlide = CLOSING_MOMENTS_SLIDES[activeIndex] ?? CLOSING_MOMENTS_SLIDES[0];

  const extractSlidePalette = useCallback((idx: number) => {
    const card = cardRefs.current[idx];
    const img = card?.querySelector('img') ?? null;
    const slide = CLOSING_MOMENTS_SLIDES[idx];
    if (!slide) return;
    stateRef.current.palette[idx] = extractImagePaletteCached(img, slide.src, idx);
  }, []);

  const setActiveGradient = useCallback((idx: number) => {
    const s = stateRef.current;
    if (idx < 0 || idx >= CLOSING_MOMENTS_SLIDES.length || idx === s.activeIdx) return;
    s.activeIdx = idx;
    setActiveIndex(idx);

    const pal = s.palette[idx] ?? fallbackFromIndex(idx);
    const to = {
      r1: pal.c1[0],
      g1: pal.c1[1],
      b1: pal.c1[2],
      r2: pal.c2[0],
      g2: pal.c2[1],
      b2: pal.c2[2],
    };

    s.bgFastUntil = performance.now() + 800;
    gsap.killTweensOf(s.gradCurrent);
    if (reducedMotion) {
      Object.assign(s.gradCurrent, to);
    } else {
      gsap.to(s.gradCurrent, { ...to, duration: 0.48, ease: 'power2.out' });
    }
  }, [reducedMotion]);

  const stepCarousel = useCallback(
    (direction: -1 | 1) => {
      const s = stateRef.current;
      const baseIdx = s.activeIdx >= 0 ? s.activeIdx : 0;
      const nextIdx = mod(baseIdx + direction, CLOSING_MOMENTS_SLIDES.length);
      if (reducedMotion) {
        s.scrollX = nextIdx * s.step;
        setActiveGradient(nextIdx);
        return;
      }
      // Smoothly glide exactly 1 card step and land centered on the target card
      s.vX = 0;
      gsap.killTweensOf(s, 'scrollX');
      const currentNearest = Math.round(s.scrollX / Math.max(1, s.step));
      const targetScroll = (currentNearest + direction) * s.step;
      gsap.to(s, {
        scrollX: targetScroll,
        duration: 0.62,
        ease: 'power3.out',
        onComplete: () => {
          s.scrollX = mod(s.scrollX, s.track);
        },
      });
    },
    [reducedMotion, setActiveGradient],
  );

  // Main 3D Carousel + Reactive Gradient Canvas loops (paused when offscreen or hidden)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const s = stateRef.current;

    const measure = () => {
      const sample = cardRefs.current[0];
      const stageRect = stage.getBoundingClientRect();
      const gap = window.innerWidth < 640 ? -24 : 28;
      const cardW = sample?.getBoundingClientRect().width || Math.min(window.innerWidth * 0.74, 340);
      const prevStep = s.step || 1;
      const ratio = s.track > 0 ? s.scrollX / (CLOSING_MOMENTS_SLIDES.length * prevStep) : 0;

      s.step = cardW + gap;
      s.track = CLOSING_MOMENTS_SLIDES.length * s.step;
      s.vwHalf = Math.max(160, stageRect.width * 0.5);
      s.scrollX = mod(ratio * s.track, s.track);
    };

    const updateTransforms = () => {
      const count = CLOSING_MOMENTS_SLIDES.length;
      const half = s.track / 2;
      let closestIdx = 0;
      let closestDist = Number.POSITIVE_INFINITY;
      const wrappedPos = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        let pos = i * s.step - mod(s.scrollX, s.track);
        if (pos < -half) pos += s.track;
        if (pos > half) pos -= s.track;
        wrappedPos[i] = pos;

        const dist = Math.abs(pos);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }

      const prevIdx = (closestIdx - 1 + count) % count;
      const nextIdx = (closestIdx + 1) % count;

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const pos = wrappedPos[i];
        const { norm, ry, tz, scale } = computeTransformComponents(pos, s.vwHalf);
        el.style.transform = `translate3d(calc(-50% + ${pos.toFixed(2)}px), -50%, ${tz.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.zIndex = String(1000 + Math.round(tz));

        if (reducedMotion) {
          el.style.filter = 'none';
        } else {
          const isCore = i === closestIdx || i === prevIdx || i === nextIdx;
          const blur = isCore ? 0 : 2 * Math.pow(Math.abs(norm), 1.1);
          el.style.filter = blur > 0.02 ? `blur(${blur.toFixed(2)}px)` : 'none';
        }
      }

      if (closestIdx !== s.activeIdx) {
        setActiveGradient(closestIdx);
      }
    };

    // Extract colors once images load
    CLOSING_MOMENTS_SLIDES.forEach((_, idx) => {
      const img = cardRefs.current[idx]?.querySelector('img');
      if (!img) return;
      if (img.complete && img.naturalWidth > 0) {
        extractSlidePalette(idx);
      } else {
        img.addEventListener('load', () => extractSlidePalette(idx), { once: true });
      }
    });

    measure();
    updateTransforms();

    if (reducedMotion) {
      const onResizeStatic = () => {
        measure();
        updateTransforms();
      };
      window.addEventListener('resize', onResizeStatic, { passive: true });
      return () => {
        window.removeEventListener('resize', onResizeStatic);
        gsap.killTweensOf(s.gradCurrent);
      gsap.killTweensOf(s, 'scrollX');
      };
    }

    let carouselRaf = 0;
    let bgRaf = 0;
    let lastTime = 0;
    let lastBgDraw = 0;

    const resizeBg = () => {
      const canvas = bgCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      const dpr = Math.max(1, Math.min(1.5, window.devicePixelRatio || 1));
      const w = canvas.clientWidth || stage.clientWidth;
      const h = canvas.clientHeight || stage.clientHeight;
      const tw = Math.max(1, Math.floor(w * dpr));
      const th = Math.max(1, Math.floor(h * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const drawBackground = (now: number) => {
      if (!s.inView || document.hidden) {
        bgRaf = 0;
        return;
      }
      const canvas = bgCanvasRef.current;
      const ctx = canvas?.getContext('2d', { alpha: false });
      if (!canvas || !ctx) {
        bgRaf = 0;
        return;
      }

      const minInterval = now < s.bgFastUntil ? 16 : 36;
      if (now - lastBgDraw >= minInterval) {
        lastBgDraw = now;
        resizeBg();

        const w = canvas.clientWidth || stage.clientWidth;
        const h = canvas.clientHeight || stage.clientHeight;

        ctx.fillStyle = '#080808';
        ctx.fillRect(0, 0, w, h);

        const time = now * 0.00022;
        const cx = w * 0.5;
        const cy = h * 0.5;
        const a1 = Math.min(w, h) * 0.34;
        const a2 = Math.min(w, h) * 0.28;

        const x1 = cx + Math.cos(time) * a1;
        const y1 = cy + Math.sin(time * 0.8) * a1 * 0.4;
        const x2 = cx + Math.cos(-time * 0.9 + 1.2) * a2;
        const y2 = cy + Math.sin(-time * 0.7 + 0.7) * a2 * 0.5;

        const r1 = Math.max(w, h) * 0.72;
        const r2 = Math.max(w, h) * 0.62;

        const g1 = ctx.createRadialGradient(x1, y1, 0, x1, y1, r1);
        g1.addColorStop(
          0,
          `rgba(${Math.round(s.gradCurrent.r1)},${Math.round(s.gradCurrent.g1)},${Math.round(s.gradCurrent.b1)},0.42)`,
        );
        g1.addColorStop(1, 'rgba(8,8,8,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, r2);
        g2.addColorStop(
          0,
          `rgba(${Math.round(s.gradCurrent.r2)},${Math.round(s.gradCurrent.g2)},${Math.round(s.gradCurrent.b2)},0.30)`,
        );
        g2.addColorStop(1, 'rgba(8,8,8,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
      }

      bgRaf = window.requestAnimationFrame(drawBackground);
    };

    const tickCarousel = (t: number) => {
      if (!s.inView || document.hidden) {
        carouselRaf = 0;
        return;
      }
      const dt = lastTime ? Math.min(0.05, (t - lastTime) / 1000) : 0;
      lastTime = t;

      if (Math.abs(s.vX) > 0.02) {
        s.scrollX = mod(s.scrollX + s.vX * dt, s.track);
        const decay = Math.pow(FRICTION, dt * 60);
        s.vX *= decay;
        if (Math.abs(s.vX) < 0.02) s.vX = 0;
      }

      updateTransforms();
      carouselRaf = window.requestAnimationFrame(tickCarousel);
    };

    const startLoops = () => {
      if (!carouselRaf && s.inView && !document.hidden) {
        lastTime = 0;
        carouselRaf = window.requestAnimationFrame(tickCarousel);
      }
      if (!bgRaf && s.inView && !document.hidden && canvasSupported) {
        bgRaf = window.requestAnimationFrame(drawBackground);
      }
    };

    const stopLoops = () => {
      if (carouselRaf) {
        window.cancelAnimationFrame(carouselRaf);
        carouselRaf = 0;
      }
      if (bgRaf) {
        window.cancelAnimationFrame(bgRaf);
        bgRaf = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        s.inView = entries.some((e) => e.isIntersecting);
        if (s.inView) startLoops();
        else stopLoops();
      },
      { rootMargin: '120px' },
    );
    io.observe(stage);

    const onVisibility = () => {
      if (document.hidden) stopLoops();
      else startLoops();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        measure();
        updateTransforms();
        resizeBg();
      }, 80);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Horizontal wheel ONLY (never blocks vertical page scroll!)
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 0) {
        e.preventDefault();
        s.vX += e.deltaX * WHEEL_SENS * 18;
      }
    };
    stage.addEventListener('wheel', onWheel, { passive: false });

    // Pointer drag with vertical-scroll preservation on touch
    let pointerActive = false;
    let pointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let lastDelta = 0;
    let gestureAxis: 'undecided' | 'horizontal' | 'vertical' = 'undecided';

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button, a')) return;
      pointerActive = true;
      pointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      lastDelta = 0;
      gestureAxis = e.pointerType === 'mouse' ? 'horizontal' : 'undecided';
      if (e.pointerType === 'mouse') {
        setDragging(true);
        stage.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;

      if (gestureAxis === 'undecided') {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          gestureAxis = 'vertical';
          pointerActive = false;
          return;
        }
        gestureAxis = 'horizontal';
        setDragging(true);
      }

      if (gestureAxis !== 'horizontal') return;
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      s.scrollX = mod(s.scrollX - dx * DRAG_SENS, s.track);
      lastDelta = dx / dt;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;
      updateTransforms();
    };

    const onPointerEnd = () => {
      if (!pointerActive) return;
      pointerActive = false;
      setDragging(false);
      if (pointerId !== null && stage.hasPointerCapture?.(pointerId)) {
        stage.releasePointerCapture(pointerId);
      }
      pointerId = null;
      if (gestureAxis === 'horizontal') {
        s.vX = -lastDelta * DRAG_SENS;
      }
    };

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerEnd);
    stage.addEventListener('pointercancel', onPointerEnd);

    return () => {
      stopLoops();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerEnd);
      stage.removeEventListener('pointercancel', onPointerEnd);
      gsap.killTweensOf(s.gradCurrent);
      gsap.killTweensOf(s, 'scrollX');
    };
  }, [canvasSupported, extractSlidePalette, reducedMotion, setActiveGradient]);

  // Keep static fallback transforms synced when reducedMotion changes active slide
  useEffect(() => {
    if (!reducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;
    const s = stateRef.current;
    const count = CLOSING_MOMENTS_SLIDES.length;
    const half = s.track / 2;
    for (let i = 0; i < count; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;
      let pos = i * s.step - s.scrollX;
      if (pos < -half) pos += s.track;
      if (pos > half) pos -= s.track;
      const { ry, tz, scale } = computeTransformComponents(pos, s.vwHalf);
      el.style.transform = `translate3d(calc(-50% + ${pos.toFixed(2)}px), -50%, ${tz.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      el.style.zIndex = String(1000 + Math.round(tz));
    }
  }, [activeIndex, reducedMotion]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCarousel(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCarousel(-1);
    }
  };

  const staticGradientBg = useMemo(() => {
    const pal = stateRef.current.palette[activeIndex] ?? fallbackFromIndex(activeIndex);
    return `radial-gradient(ellipse 68% 58% at 50% 48%, rgba(${pal.c1.join(',')}, 0.34), rgba(${pal.c2.join(',')}, 0.16) 45%, rgba(8,8,8,0) 76%)`;
  }, [activeIndex]);

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carrusel 3D"
      aria-label="Momentos que merecen ser recordados"
      className="relative outline-none focus-visible:ring-2 focus-visible:ring-[#D7BD91]/70"
    >
      {/* Indicador superior */}
      <div className="mb-4 text-center sm:mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D7BD91]">
          Momentos que merecen ser recordados
        </p>
      </div>

      {/* Escenario 3D con fondo Canvas reactivo a los colores de la fotografía activa */}
      <div
        ref={stageRef}
        className={`relative -mx-5 h-[380px] overflow-hidden border-y border-[#EDE2D2]/12 bg-[#080808] select-none sm:mx-0 sm:h-[460px] sm:w-full sm:rounded-[28px] sm:border lg:h-[520px] ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          perspective: '1800px',
          touchAction: 'pan-y',
        }}
      >
        {canvasSupported && !reducedMotion ? (
          <canvas
            ref={bgCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            style={{ filter: 'blur(26px) saturate(1.04)' }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-all duration-700"
            style={{ background: staticGradientBg }}
          />
        )}

        {/* Viñeta suave para mantener el contraste elegante de Aurevia */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#080808]/55 via-transparent to-[#080808]/75"
        />

        {/* Pista 3D de tarjetas fotográficas (solo visuales, sin enlaces) */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {CLOSING_MOMENTS_SLIDES.map((slide, idx) => (
            <article
              key={slide.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              aria-hidden={idx !== activeIndex}
              className="pointer-events-none absolute left-1/2 top-1/2 aspect-[4/5] w-[min(65vw,248px)] -translate-x-1/2 overflow-hidden rounded-[18px] border border-[#EDE2D2]/22 bg-[#141210] shadow-[0_26px_65px_rgba(0,0,0,0.58)] sm:w-[min(34vw,320px)] lg:w-[min(24vw,345px)]"
              style={{
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
                transformOrigin: '90% center',
                willChange: 'transform, filter',
              }}
            >
              <EditorialPicture
                src={slide.src}
                alt={slide.alt}
                loading="eager"
                style={{ objectPosition: slide.pos }}
                className="pointer-events-none h-full w-full select-none object-cover"
              />
            </article>
          ))}
        </div>

        {/* Frase emocional breve vinculada a la fotografía protagonista */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex justify-center sm:bottom-5">
          <div className="rounded-full border border-[#D7BD91]/50 bg-[#080808]/90 px-4 py-1.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-md">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7BD91]">
              {activeSlide.category}
            </span>
            <span className="mx-2 text-[#EDE2D2]/40" aria-hidden="true">
              ·
            </span>
            <span className="font-serif text-sm italic text-[#FAF7F2] sm:text-base">
              {activeSlide.phrase}
            </span>
          </div>
        </div>
      </div>

      {/* Indicación inferior + flechas discretas */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => stepCarousel(-1)}
          aria-label="Momento anterior"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE2D2]/22 bg-[#141210] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91] active:scale-95"
        >
          <ChevronLeft className={`h-4 w-4 ${reducedMotion ? '' : 'animate-[pulse_2.8s_ease-in-out_infinite]'}`} aria-hidden="true" />
        </button>

        <p className="text-xs font-medium tracking-[0.08em] text-[#EDE2D2]/78">
          Desliza para descubrir más momentos
        </p>

        <button
          type="button"
          onClick={() => stepCarousel(1)}
          aria-label="Siguiente momento"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE2D2]/22 bg-[#141210] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91] active:scale-95"
        >
          <ChevronRight className={`h-4 w-4 ${reducedMotion ? '' : 'animate-[pulse_2.8s_ease-in-out_infinite]'}`} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
