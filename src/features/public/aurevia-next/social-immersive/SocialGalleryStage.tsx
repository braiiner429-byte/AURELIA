import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ArrowUpRight, Heart, QrCode, Sparkles } from 'lucide-react';
import { appendReturnTo } from '@/lib/demoReturnNavigation';
import type { CategorySocialBundle, SocialPhotoItem } from './socialGalleryContent';
import { createDerivaSocialEngine } from './socialGalleryRenderer';

gsap.registerPlugin(ScrollTrigger, SplitText);

interface SocialGalleryStageProps {
  bundle: CategorySocialBundle;
  reducedMotion: boolean;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function SmartPhoto({
  item,
  className = '',
}: {
  item: SocialPhotoItem;
  className?: string;
}) {
  return (
    <img
      src={item.image}
      alt={item.alt}
      decoding="async"
      loading="lazy"
      style={{
        objectPosition: `${item.focus[0] * 100}% ${item.focus[1] * 100}%`,
      }}
      onError={(e) => {
        if (e.currentTarget.getAttribute('src') !== item.fallbackImage) {
          e.currentTarget.src = item.fallbackImage;
        }
      }}
      className={className}
    />
  );
}

/**
 * Escenario comercial simplificado para `section#social` en la página principal:
 * - Conserva el motor orbital luminoso (#FAF7F2 -> #EDE2D2), anillos concéntricos y parallax de cursor.
 * - Mantiene siempre legibles y accesibles el titular, el mensaje secundario y el botón principal
 *   hacia `/social-experience/` (aislado, sin cargar Three.js en la página principal).
 */
export function SocialGalleryStage({
  bundle,
  reducedMotion,
}: SocialGalleryStageProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const actPhoneRef = useRef<HTMLDivElement>(null);
  const actStoriesRef = useRef<HTMLDivElement>(null);
  const leftOrbRef = useRef<HTMLDivElement>(null);
  const centerCardRef = useRef<HTMLDivElement>(null);
  const rightOrbRef = useRef<HTMLDivElement>(null);
  const storyLeftRef = useRef<HTMLDivElement>(null);
  const storyCenterRef = useRef<HTMLDivElement>(null);
  const storyRightRef = useRef<HTMLDivElement>(null);

  const engineRef = useRef<ReturnType<typeof createDerivaSocialEngine> | null>(null);
  const [inView, setInView] = useState(true);

  const photos = bundle.photos;

  const applyMotion = useCallback((p: number) => {
    const exitA = smoothstep((p - 0.52) / 0.08);
    const enterB = smoothstep((p - 0.62) / 0.1);

    if (actPhoneRef.current) {
      const alpha = 1 - exitA;
      const yShift = -exitA * 18;
      actPhoneRef.current.style.opacity = alpha.toFixed(3);
      actPhoneRef.current.style.visibility = alpha > 0.01 ? 'visible' : 'hidden';
      actPhoneRef.current.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${(
        1 -
        exitA * 0.03
      ).toFixed(3)})`;
    }

    if (actStoriesRef.current) {
      const alpha = enterB;
      const yShift = (1 - enterB) * 20;
      actStoriesRef.current.style.opacity = alpha.toFixed(3);
      actStoriesRef.current.style.visibility = alpha > 0.01 ? 'visible' : 'hidden';
      actStoriesRef.current.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${(
        0.96 +
        enterB * 0.04
      ).toFixed(3)})`;
    }

    const drift = clamp(p / 0.45, 0, 1);
    if (centerCardRef.current) {
      centerCardRef.current.style.transform = `translate3d(0, ${(-drift * 10).toFixed(1)}px, 0) rotate(${(
        -1.2 +
        drift * 2.1
      ).toFixed(2)}deg)`;
    }
    if (leftOrbRef.current) {
      leftOrbRef.current.style.transform = `translate3d(${(-drift * 8).toFixed(1)}px, ${(
        6 -
        drift * 14
      ).toFixed(1)}px, 0) rotate(-6deg)`;
    }
    if (rightOrbRef.current) {
      rightOrbRef.current.style.transform = `translate3d(${(drift * 8).toFixed(1)}px, ${(
        -4 +
        drift * 12
      ).toFixed(1)}px, 0) rotate(5.5deg)`;
    }

    const sDrift = smoothstep((p - 0.38) / 0.55);
    if (storyLeftRef.current) {
      storyLeftRef.current.style.transform = `translate3d(${(-6 - sDrift * 8).toFixed(1)}px, ${(
        8 -
        sDrift * 8
      ).toFixed(1)}px, 0) rotate(-5.5deg) scale(0.93)`;
    }
    if (storyCenterRef.current) {
      storyCenterRef.current.style.transform = `translate3d(0, ${(4 - sDrift * 10).toFixed(1)}px, 0)`;
    }
    if (storyRightRef.current) {
      storyRightRef.current.style.transform = `translate3d(${(6 + sDrift * 8).toFixed(1)}px, ${(
        10 -
        sDrift * 8
      ).toFixed(1)}px, 0) rotate(5.5deg) scale(0.93)`;
    }
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        setInView(visible);
        engineRef.current?.setActive(visible);
      },
      { rootMargin: '160px 0px', threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;

    const engine = createDerivaSocialEngine(canvas);
    engineRef.current = engine;
    engine?.setReducedMotion(reducedMotion);
    engine?.setActive(inView);

    const onResize = () => engine?.resize();
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      engine?.destroy();
      engineRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    engineRef.current?.setActive(inView);
  }, [inView]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || reducedMotion) return;

    applyMotion(0);

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        // Mapea 0..1 del recorrido simplificado a la curva luminosa Marfil (#FAF7F2) <-> Champagne (#EDE2D2)
        engineRef.current?.setProgress(p * 0.36);
        applyMotion(p);
      },
    });

    return () => {
      st.kill();
    };
  }, [reducedMotion, applyMotion]);

  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el || reducedMotion) return;

    let split: SplitText | null = null;
    const tweenCtx = gsap.context(() => {
      split = SplitText.create(el, { type: 'words', mask: 'words' });
      gsap.from(split.words, {
        yPercent: 95,
        opacity: 0,
        duration: 0.65,
        stagger: 0.04,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: trackRef.current,
          start: 'top 76%',
          once: true,
        },
        onComplete: () => {
          split?.revert();
          split = null;
        },
      });
    }, el);

    return () => {
      tweenCtx.revert();
      split?.revert();
      split = null;
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div className="bg-[#FAF7F2] px-5 py-20 text-[#342D27] sm:px-10 sm:py-24">
        <div className="mx-auto grid max-w-[1320px] items-center gap-10 lg:grid-cols-12">
          <div className="text-center lg:col-span-5 lg:text-left">
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
              <Sparkles className="h-3 w-3 text-[#B99A65]" aria-hidden="true" />
              <span>Aurevia Social</span>
            </p>
            <h2 className="mt-3 font-serif text-4xl font-light leading-[1.03] text-[#342D27] sm:text-5xl">
              Tu celebración.{' '}
              <span className="italic text-[#876637]">Tu propia red social.</span>
            </h2>
            <p className="mx-auto mt-3.5 max-w-md text-sm leading-relaxed text-[#68574A] lg:mx-0">
              Imagina a todos tus invitados compartiendo historias, fotografías y momentos en vivo.
            </p>
            <div className="mt-6">
              <a
                href={appendReturnTo('/social-experience/', '/#social')}
                className="inline-flex min-h-[48px] items-center gap-2 bg-[#342D27] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:bg-[#876637]"
              >
                <span>Vive la experiencia Aurevia Social</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:col-span-7">
            {[photos[0], photos[3], photos[2]].map((item) => (
              <div
                key={item.id}
                className="overflow-hidden border border-[#D9C8B3] bg-[#FFFDFA] p-2 shadow-sm"
              >
                <div className="aspect-[4/5] overflow-hidden bg-[#EDE2D2]">
                  <SmartPhoto item={item} className="h-full w-full object-cover" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={trackRef} className="aurevia-deriva-track relative w-full">
      <div
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          engineRef.current?.setCursor(nx, ny);
        }}
        onPointerLeave={() => engineRef.current?.clearPointer()}
        className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#FAF7F2]"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full touch-pan-y"
        />

        <div className="relative z-20 mx-auto flex h-full max-w-[1320px] flex-col justify-between px-5 pt-[84px] pb-8 sm:px-10 sm:pt-24 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-10">
          {/* ZONA DE LECTURA Y CONVERSIÓN LIMPIA */}
          <div className="mx-auto w-full max-w-xl shrink-0 text-center lg:col-span-5 lg:mx-0 lg:text-left">
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637] sm:text-[11px]">
              <Sparkles className="h-3 w-3 text-[#B99A65]" aria-hidden="true" />
              <span>Aurevia Social</span>
            </p>

            <h2
              ref={titleRef}
              className="mt-2.5 font-serif text-[clamp(2.25rem,4.8vw,4.35rem)] font-light leading-[1.03] tracking-[-0.02em] text-[#342D27]"
            >
              Tu celebración.{' '}
              <span className="italic text-[#876637]">Tu propia red social.</span>
            </h2>

            <p className="mx-auto mt-3.5 max-w-md text-base leading-relaxed text-[#57483D] sm:text-lg lg:mx-0">
              Imagina a todos tus invitados compartiendo historias, fotografías y momentos en vivo.
            </p>

            <div className="mt-6 flex justify-center lg:justify-start">
              <a
                href={appendReturnTo('/social-experience/', '/#social')}
                className="inline-flex min-h-[50px] items-center gap-2 bg-[#342D27] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] shadow-[0_14px_30px_rgba(52,45,39,0.16)] transition hover:bg-[#876637] sm:text-sm"
              >
                <span>Vive la experiencia Aurevia Social</span>
                <ArrowUpRight className="h-4 w-4 text-[#D7BD91]" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* ESCENARIO FOTOGRÁFICO VIVO (Orbital + Historias 9:16) */}
          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center lg:col-span-7 lg:h-[72svh] lg:max-h-[620px]">
            {/* Acto A: Invitados conectados en la celebración */}
            <div
              ref={actPhoneRef}
              className="aurevia-social-act absolute inset-0 flex items-center justify-center"
            >
              <div className="relative flex h-full w-full max-w-[600px] items-center justify-center">
                <div
                  ref={leftOrbRef}
                  className="hidden w-[164px] overflow-hidden border border-[#D9C8B3] bg-[#FFFDFA] p-2 shadow-[0_18px_40px_rgba(52,45,39,0.10)] sm:block lg:w-[186px]"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#EDE2D2]">
                    <SmartPhoto item={photos[1]} className="h-full w-full object-cover" />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#68574A]">
                    <span className="font-medium text-[#342D27]">{photos[1].guest}</span>
                    <span className="inline-flex items-center gap-1 text-[#876637]">
                      <QrCode className="h-3 w-3" /> QR Mesa
                    </span>
                  </div>
                </div>

                <div
                  ref={centerCardRef}
                  className="relative z-10 mx-2 w-[214px] overflow-hidden rounded-[22px] border border-[#B99A65]/65 bg-[#FFFDFA] p-2.5 text-left shadow-[0_26px_65px_rgba(52,45,39,0.16)] sm:w-[266px] sm:p-3 lg:w-[290px]"
                >
                  <div className="mb-2 flex items-center justify-between px-1">
                    <div>
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-[#876637]">
                        Red privada activa
                      </p>
                      <p className="font-serif text-sm font-medium text-[#342D27]">
                        {bundle.eventTitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EDE2D2] px-2 py-0.5 text-[9px] font-semibold text-[#342D27]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#876637]" />
                      En vivo
                    </span>
                  </div>

                  <div className="aspect-[4/5] overflow-hidden rounded-[14px] bg-[#EDE2D2]">
                    <SmartPhoto item={photos[0]} className="h-full w-full object-cover" />
                  </div>

                  <div className="mt-2 flex items-center justify-between px-1">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#342D27]">
                        {photos[0].caption}
                      </p>
                      <p className="text-[10px] text-[#68574A]">
                        {photos[0].guest} · {photos[0].timeAgo}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#876637]">
                      <Heart className="h-3.5 w-3.5 fill-[#B99A65] text-[#876637]" />
                      {photos[0].likes}
                    </span>
                  </div>
                </div>

                <div
                  ref={rightOrbRef}
                  className="hidden w-[160px] overflow-hidden border border-[#D9C8B3] bg-[#FFFDFA] p-2 shadow-[0_18px_40px_rgba(52,45,39,0.10)] sm:block lg:w-[182px]"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#EDE2D2]">
                    <SmartPhoto item={photos[2]} className="h-full w-full object-cover" />
                  </div>
                  <div className="mt-2 px-0.5">
                    <p className="truncate text-[10.5px] font-medium text-[#342D27]">
                      {photos[2].guest}
                    </p>
                    <p className="truncate text-[9.5px] text-[#68574A]">{photos[2].timeAgo}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Acto B: Historias y momentos en vivo */}
            <div
              ref={actStoriesRef}
              style={{ opacity: 0, visibility: 'hidden' }}
              className="aurevia-social-act absolute inset-0 flex items-center justify-center"
            >
              <div className="relative flex w-full max-w-[620px] items-center justify-center gap-2 sm:gap-4">
                <div
                  ref={storyLeftRef}
                  className="relative aspect-[9/16] w-[96px] shrink-0 overflow-hidden rounded-[18px] border border-[#B99A65]/50 bg-[#342D27] shadow-[0_18px_40px_rgba(52,45,39,0.16)] sm:w-[150px] lg:w-[168px]"
                >
                  <SmartPhoto item={photos[2]} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#080808]/55 via-transparent to-[#080808]/75" />
                  <p className="absolute inset-x-2.5 bottom-2.5 line-clamp-2 text-[9.5px] leading-snug text-[#FAF7F2]/95">
                    {photos[2].caption}
                  </p>
                </div>

                <div
                  ref={storyCenterRef}
                  className="relative z-20 aspect-[9/16] w-[132px] shrink-0 overflow-hidden rounded-[22px] border-2 border-[#B99A65] bg-[#342D27] text-left shadow-[0_28px_65px_rgba(52,45,39,0.22)] sm:w-[192px] lg:w-[214px]"
                >
                  <SmartPhoto item={photos[3]} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#080808]/55 via-transparent to-[#080808]/80" />
                  <div className="absolute inset-x-3 top-3 flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#D7BD91] bg-[#342D27] text-[9.5px] font-semibold text-[#FAF7F2]">
                      {photos[3].initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10.5px] font-semibold leading-none text-[#FAF7F2]">
                        {photos[3].guest}
                      </p>
                      <p className="mt-0.5 text-[9px] text-[#EDE2D2]/85">{photos[3].timeAgo}</p>
                    </div>
                  </div>
                  <div className="absolute inset-x-3 bottom-3">
                    <span className="inline-block rounded-full bg-[#080808]/65 px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#D7BD91]">
                      Historia en vivo
                    </span>
                    <p className="mt-1 font-serif text-xs leading-snug text-[#FAF7F2] sm:text-sm">
                      {photos[3].caption}
                    </p>
                  </div>
                </div>

                <div
                  ref={storyRightRef}
                  className="relative aspect-[9/16] w-[96px] shrink-0 overflow-hidden rounded-[18px] border border-[#B99A65]/50 bg-[#342D27] shadow-[0_18px_40px_rgba(52,45,39,0.16)] sm:w-[150px] lg:w-[168px]"
                >
                  <SmartPhoto item={photos[7]} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#080808]/55 via-transparent to-[#080808]/75" />
                  <p className="absolute inset-x-2.5 bottom-2.5 line-clamp-2 text-[9.5px] leading-snug text-[#FAF7F2]/95">
                    {photos[7].caption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
