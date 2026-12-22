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
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { AureviaScrollFade, AureviaTextReveal } from '@/animations';
import {
  extractImagePaletteCached,
  fallbackFromIndex,
  type ExtractedPalette,
} from './colorExtractor';
import { InvitationFragmentCard } from './InvitationFragmentCard';
import {
  buildCuratedFragmentDeck,
  INVITATION_FRAGMENTS_POOL,
  type InvitationFragmentItem,
} from './liveFragmentDeck';

export { INVITATION_FRAGMENTS_POOL as CLOSING_MOMENTS_SLIDES };
export type { InvitationFragmentItem as ClosingMomentSlide };

const ACTIVE_FRAGMENT_STORAGE_KEY = 'aurevia_closing_fragment_id_v1';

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

  const curatedDeck = useMemo(() => buildCuratedFragmentDeck(), []);
  const slides = curatedDeck.fragments;
  const [photoIndices, setPhotoIndices] = useState<number[]>(() => curatedDeck.initialPhotoIndices);
  const photoIndicesRef = useRef<number[]>(curatedDeck.initialPhotoIndices);
  photoIndicesRef.current = photoIndices;

  const initialActiveIndex = useMemo(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const savedId = window.sessionStorage.getItem(ACTIVE_FRAGMENT_STORAGE_KEY);
      if (!savedId) return 0;
      const found = slides.findIndex((item) => item.id === savedId);
      return found >= 0 ? found : 0;
    } catch {
      return 0;
    }
  }, [slides]);

  const [activeIndex, setActiveIndex] = useState(initialActiveIndex);
  const [dragging, setDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const lastDragMovedRef = useRef(false);
  const prevWrappedPosRef = useRef<Float32Array>(new Float32Array(slides.length));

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
    scrollX: initialActiveIndex * 340,
    vX: 0,
    step: 340,
    track: 340 * slides.length,
    vwHalf: 600,
    activeIdx: -1,
    inView: false,
    palette: slides.map((_, i) => fallbackFromIndex(i)) as ExtractedPalette[],
    gradCurrent: { r1: 185, g1: 154, b1: 101, r2: 135, g2: 102, b2: 55 },
    bgFastUntil: 0,
  });

  const activeSlide = slides[activeIndex] ?? slides[0];

  const extractSlidePalette = useCallback((idx: number) => {
    const card = cardRefs.current[idx];
    const img = card?.querySelector('img') ?? null;
    const slide = slides[idx];
    if (!slide) return;
    stateRef.current.palette[idx] = extractImagePaletteCached(img, slide.paletteSeedSrc, idx);
  }, [slides]);

  const setActiveGradient = useCallback((idx: number) => {
    const s = stateRef.current;
    if (idx < 0 || idx >= slides.length || idx === s.activeIdx) return;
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
  }, [reducedMotion, slides.length]);

  const stepCarousel = useCallback(
    (direction: -1 | 1) => {
      const s = stateRef.current;
      const baseIdx = s.activeIdx >= 0 ? s.activeIdx : 0;
      const nextIdx = mod(baseIdx + direction, slides.length);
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
    [reducedMotion, setActiveGradient, slides.length],
  );

  // Rotación viva automática controlada (pausa al pasar cursor, arrastrar, enfocar o en reduced-motion)
  useEffect(() => {
    if (reducedMotion || isPaused || dragging) return;
    const timer = window.setInterval(() => {
      if (!stateRef.current.inView || document.hidden) return;
      stepCarousel(1);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [dragging, isPaused, reducedMotion, stepCarousel]);

  // Main 3D Carousel + Reactive Gradient Canvas loops (paused when offscreen or hidden)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const s = stateRef.current;

    const measure = () => {
      const sample = cardRefs.current[0];
      const stageRect = stage.getBoundingClientRect();
      // En móvil mostramos 1 tarjeta protagonista + bordes visibles de las tarjetas laterales
      const gap = window.innerWidth < 640 ? 12 : 28;
      const cardW = sample?.getBoundingClientRect().width || Math.min(window.innerWidth * 0.64, 246);
      const prevStep = s.step || 1;
      const ratio = s.track > 0 ? s.scrollX / (slides.length * prevStep) : 0;

      s.step = cardW + gap;
      s.track = slides.length * s.step;
      s.vwHalf = Math.max(160, stageRect.width * 0.5);
      s.scrollX = mod(ratio * s.track, s.track);
    };

    let hasMeasuredOnce = false;
    const updateTransforms = () => {
      const count = slides.length;
      const half = s.track / 2;
      let closestIdx = 0;
      let closestDist = Number.POSITIVE_INFINITY;
      const wrappedPos = new Float32Array(count);
      const wrappedCardsToRotate: number[] = [];

      for (let i = 0; i < count; i++) {
        let pos = i * s.step - mod(s.scrollX, s.track);
        if (pos < -half) pos += s.track;
        if (pos > half) pos -= s.track;
        wrappedPos[i] = pos;

        // Cuando un fragmento con múltiples fotos se recicla fuera de pantalla, rotar su foto
        if (hasMeasuredOnce && slides[i].photos.length > 1) {
          const prevPos = prevWrappedPosRef.current[i];
          if (Math.abs(pos - prevPos) > half * 1.1) {
            wrappedCardsToRotate.push(i);
          }
        }
        prevWrappedPosRef.current[i] = pos;

        const dist = Math.abs(pos);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }
      hasMeasuredOnce = true;

      if (wrappedCardsToRotate.length > 0) {
        setPhotoIndices((prev) => {
          const next = [...prev];
          for (const idx of wrappedCardsToRotate) {
            const total = slides[idx].photos.length;
            if (total > 1) {
              next[idx] = ((next[idx] ?? 0) + 1) % total;
            }
          }
          return next;
        });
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
    slides.forEach((_, idx) => {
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
    let startX = 0;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let lastDelta = 0;
    let gestureAxis: 'undecided' | 'horizontal' | 'vertical' = 'undecided';

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      pointerActive = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      lastDelta = 0;
      lastDragMovedRef.current = false;
      gestureAxis = 'undecided';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;

      if (gestureAxis === 'undecided') {
        if (Math.abs(e.clientX - startX) < 7 && Math.abs(dy) < 7) return;
        if (Math.abs(dy) > Math.abs(e.clientX - startX)) {
          gestureAxis = 'vertical';
          pointerActive = false;
          return;
        }
        gestureAxis = 'horizontal';
        lastDragMovedRef.current = true;
        setDragging(true);
        if (e.pointerType === 'mouse' && pointerId !== null) {
          stage.setPointerCapture?.(pointerId);
        }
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
  }, [canvasSupported, extractSlidePalette, reducedMotion, setActiveGradient, slides]);

  // Keep static fallback transforms synced when reducedMotion changes active slide
  useEffect(() => {
    if (!reducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;
    const s = stateRef.current;
    const count = slides.length;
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
      {/* Encabezado comercial del showroom de fragmentos */}
      <div className="mb-5 text-center sm:mb-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D7BD91]">
          Momentos que merecen ser recordados
        </p>
        <AureviaTextReveal
          as="h3"
          reducedMotion={reducedMotion}
          className="mt-2 font-serif text-[clamp(1.75rem,3.6vw,2.75rem)] font-light leading-[1.08] tracking-[-0.02em] text-[#FAF7F2]"
        >
          Cada detalle cuenta una historia.
        </AureviaTextReveal>
        <AureviaScrollFade
          reducedMotion={reducedMotion}
          className="mt-1.5 text-sm text-[#EDE2D2]/78 sm:text-base"
        >
          Descubre una pequeña parte de tu próxima celebración.
        </AureviaScrollFade>
      </div>

      {/* Escenario 3D con fondo Canvas reactivo a los colores de la fotografía activa */}
      <div
        ref={stageRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        className={`relative -mx-5 h-[500px] overflow-hidden border-y border-[#EDE2D2]/12 bg-[#080808] select-none sm:mx-0 sm:h-[550px] sm:w-full sm:rounded-[28px] sm:border lg:h-[600px] ${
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
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#080808]/55 via-transparent to-[#080808]/80"
        />

        {/* Pista 3D de fragmentos reales de las invitaciones de Aurevia */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {slides.map((slide, idx) => {
            const isCenter = idx === activeIndex;
            return (
              <article
                key={slide.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                data-live-template-card={slide.templateId}
                data-live-template-category={slide.category}
                data-live-fragment-kind={slide.sectionKind}
                className={`pointer-events-auto absolute left-1/2 top-[43%] aspect-[9/14] w-[min(64vw,246px)] -translate-x-1/2 overflow-hidden rounded-[22px] border bg-[#141210] shadow-[0_26px_65px_rgba(0,0,0,0.65)] transition-colors sm:top-[46%] sm:w-[min(36vw,300px)] lg:w-[min(22vw,320px)] ${
                  isCenter
                    ? 'border-[#D7BD91]/70'
                    : 'border-[#EDE2D2]/22 hover:border-[#D7BD91]/55'
                }`}
                style={{
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                  transformOrigin: '90% center',
                  willChange: 'transform, filter',
                }}
              >
                <Link
                  to={slide.href}
                  draggable={false}
                  onClick={(e) => {
                    if (lastDragMovedRef.current) {
                      e.preventDefault();
                      return;
                    }
                    try {
                      window.sessionStorage.setItem(ACTIVE_FRAGMENT_STORAGE_KEY, slide.id);
                    } catch {
                      // ignore
                    }
                  }}
                  aria-label={`${slide.categoryLabel} · ${slide.sectionLabel} (${slide.templateName}). Descubrir invitación`}
                  className="block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D7BD91]"
                >
                  <InvitationFragmentCard
                    fragment={slide}
                    photoIndex={photoIndices[idx] ?? 0}
                    isActive={isCenter}
                    reducedMotion={reducedMotion}
                  />
                </Link>
              </article>
            );
          })}
        </div>

        {/* Acción discreta revelada únicamente para el fragmento central */}
        <div className="pointer-events-none absolute inset-x-4 bottom-3 z-20 flex justify-center sm:bottom-4">
          <Link
            to={activeSlide.href}
            onClick={() => {
              try {
                window.sessionStorage.setItem(ACTIVE_FRAGMENT_STORAGE_KEY, activeSlide.id);
              } catch {
                // ignore
              }
            }}
            className="pointer-events-auto inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#D7BD91]/60 bg-[#080808]/92 px-4 py-2 text-center shadow-[0_10px_28px_rgba(0,0,0,0.72)] backdrop-blur-md transition hover:border-[#D7BD91] hover:bg-[#141210]"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7BD91]">
              {activeSlide.categoryLabel}
            </span>
            <span className="text-[#EDE2D2]/35" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2]">
              Descubrir invitación
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#D7BD91]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Indicación inferior + flechas discretas */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => stepCarousel(-1)}
          aria-label="Fragmento anterior"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE2D2]/22 bg-[#141210] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91] active:scale-95"
        >
          <ChevronLeft className={`h-4 w-4 ${reducedMotion ? '' : 'animate-[pulse_2.8s_ease-in-out_infinite]'}`} aria-hidden="true" />
        </button>

        <p className="text-xs font-medium tracking-[0.08em] text-[#EDE2D2]/82">
          Desliza y descubre cada detalle.
        </p>

        <button
          type="button"
          onClick={() => stepCarousel(1)}
          aria-label="Siguiente fragmento"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE2D2]/22 bg-[#141210] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91] active:scale-95"
        >
          <ChevronRight className={`h-4 w-4 ${reducedMotion ? '' : 'animate-[pulse_2.8s_ease-in-out_infinite]'}`} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
