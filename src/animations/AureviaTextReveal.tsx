import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useAureviaMotion } from './AureviaMotionProvider';
import './aureviaAnimations.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const MAX_SCALE_Y = 1.65;
const MIN_SCALE_Y = 0.75;
const ELASTIC_DROP_OFF = 0.8;
const RETURN_DURATION = 0.7;
const RETURN_EASE = 'elastic.out(0.35, 0.18)';

export interface AureviaTextRevealProps {
  children: ReactNode;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** Optional override; falls back to AureviaMotionProvider context */
  reducedMotion?: boolean;
  /** Optional entrance delay in seconds */
  delay?: number;
  /** 'title' (default) uses full elastic drop + interactive stretch; 'subtitle' uses refined drop for body/subtitles */
  variant?: 'title' | 'subtitle';
}

/**
 * Reusable GSAP SplitText + ScrollTrigger elastic falling-letter typography system
 * replicating the signature Aurevia Social effect (`AureviaElasticTitle`):
 * - Characters drop from above (`yPercent: -140`, `scaleY: 1.8`, `scaleX: 0.88`, `opacity: 0`)
 * - Elastic landing with `elastic.out(0.35, 0.18)` & random stagger (`amount: 0.32`)
 * - Bidirectional ScrollTrigger (`restart reset restart reset`, `once: false`)
 * - Interactive elastic drag-stretch on desktop & brief non-blocking tap pulse on mobile (for titles)
 * - Instant static final state when `reducedMotion` or `prefers-reduced-motion` is active
 */
export function AureviaTextReveal({
  children,
  as = 'h2',
  id,
  className = '',
  style,
  reducedMotion: reducedProp,
  delay = 0,
  variant = 'title',
}: AureviaTextRevealProps) {
  const elRef = useRef<HTMLElement | null>(null);
  const { reducedMotion: ctxReduced } = useAureviaMotion();
  const isReduced = reducedProp ?? ctxReduced;

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isReduced || prefersReduced) {
      gsap.set(el, { clearProps: 'all' });
      return;
    }

    let cancelled = false;
    let split: SplitText | null = null;
    let ctx: gsap.Context | null = null;
    let resizeTimer: number | null = null;
    let lastWidth = window.innerWidth;
    let cleanups: Array<() => void> = [];

    const teardown = () => {
      cleanups.forEach((fn) => fn());
      cleanups = [];
      if (ctx) {
        ctx.revert();
        ctx = null;
      }
      if (split) {
        split.revert();
        split = null;
      }
    };

    const buildSplit = () => {
      if (cancelled || !elRef.current) return;
      teardown();

      try {
        ctx = gsap.context(() => {
          split = SplitText.create(el, {
            type: 'words,chars',
            wordsClass: 'aurevia-reveal-word',
            charsClass: 'aurevia-reveal-char',
          });

          const chars = (split.chars as HTMLElement[]) ?? [];
          if (chars.length === 0) return;

          const isSubtitle = variant === 'subtitle';

          gsap.set(chars, {
            transformOrigin: 'center bottom',
            display: 'inline-block',
          });

          gsap.fromTo(
            chars,
            {
              yPercent: isSubtitle ? -105 : -140,
              scaleY: isSubtitle ? 1.5 : 1.8,
              scaleX: isSubtitle ? 0.92 : 0.88,
              opacity: 0,
            },
            {
              yPercent: 0,
              scaleY: 1,
              scaleX: 1,
              opacity: 1,
              duration: isSubtitle ? 0.85 : 0.95,
              delay,
              ease: RETURN_EASE,
              stagger: {
                amount: isSubtitle ? 0.28 : 0.32,
                from: 'random',
              },
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                toggleActions: 'restart reset restart reset',
                once: false,
                invalidateOnRefresh: true,
              },
            },
          );

          // Interactive elastic stretch for headlines (matching AureviaElasticTitle)
          if (!isSubtitle) {
            let isDragging = false;
            let selectedIdx = -1;
            let startY = 0;
            const numTargets = chars.length;
            const spreadDenom = Math.max(2, Math.min(numTargets, 9) * ELASTIC_DROP_OFF);

            const applyDragStretch = (clientY: number) => {
              const baseH = Math.max(44, el.offsetHeight * 0.65);
              const maxDragDist = baseH * (MAX_SCALE_Y - 1);
              const distY = startY - clientY;
              let dragDelta = distY / maxDragDist;
              if (dragDelta > MAX_SCALE_Y - 1) dragDelta = MAX_SCALE_Y - 1;
              if (dragDelta < MIN_SCALE_Y - 1) dragDelta = MIN_SCALE_Y - 1;

              gsap.to(chars, {
                scaleY: (idx: number) => {
                  const dispersion = Math.max(0, 1 - Math.abs(idx - selectedIdx) / spreadDenom);
                  const val = 1 + dispersion * dragDelta;
                  return Math.max(MIN_SCALE_Y, Math.min(MAX_SCALE_Y, val));
                },
                scaleX: (idx: number) => {
                  const dispersion = Math.max(0, 1 - Math.abs(idx - selectedIdx) / spreadDenom);
                  return Math.max(0.82, Math.min(1.12, 1 - dispersion * dragDelta * 0.22));
                },
                y: (idx: number) => {
                  const dispersion = Math.max(0, 1 - Math.abs(idx - selectedIdx) / spreadDenom);
                  return dispersion * dragDelta * -22;
                },
                duration: 0.35,
                ease: 'power3.out',
                overwrite: 'auto',
              });
            };

            const snapBack = () => {
              const originIdx = selectedIdx >= 0 ? selectedIdx : Math.floor(numTargets / 2);
              isDragging = false;
              selectedIdx = -1;
              el.classList.remove('is-aurevia-elastic-grabbing');
              gsap.to(chars, {
                y: 0,
                scaleY: 1,
                scaleX: 1,
                duration: RETURN_DURATION,
                ease: RETURN_EASE,
                stagger: {
                  each: 0.018,
                  from: originIdx,
                },
                overwrite: 'auto',
              });
            };

            const triggerTouchPulse = (idx: number) => {
              gsap.fromTo(
                chars,
                {
                  scaleY: (i: number) => {
                    const d = Math.max(0, 1 - Math.abs(i - idx) / Math.min(spreadDenom, 4));
                    return 1 + d * 0.28;
                  },
                  scaleX: (i: number) => {
                    const d = Math.max(0, 1 - Math.abs(i - idx) / Math.min(spreadDenom, 4));
                    return 1 - d * 0.08;
                  },
                },
                {
                  scaleY: 1,
                  scaleX: 1,
                  duration: 0.65,
                  ease: RETURN_EASE,
                  stagger: { each: 0.015, from: idx },
                  overwrite: 'auto',
                },
              );
            };

            chars.forEach((charEl, idx) => {
              const onPointerDown = (e: PointerEvent) => {
                if (e.pointerType === 'touch') {
                  triggerTouchPulse(idx);
                  return;
                }
                if (e.button !== 0) return;
                isDragging = true;
                selectedIdx = idx;
                startY = e.clientY;
                el.classList.add('is-aurevia-elastic-grabbing');
              };

              charEl.addEventListener('pointerdown', onPointerDown);
              cleanups.push(() => charEl.removeEventListener('pointerdown', onPointerDown));
            });

            const onWindowPointerMove = (e: PointerEvent) => {
              if (!isDragging) return;
              applyDragStretch(e.clientY);
            };

            const onWindowPointerUp = () => {
              if (!isDragging) return;
              snapBack();
            };

            window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
            window.addEventListener('pointerup', onWindowPointerUp);
            window.addEventListener('pointercancel', onWindowPointerUp);
            window.addEventListener('blur', onWindowPointerUp);

            cleanups.push(() => {
              window.removeEventListener('pointermove', onWindowPointerMove);
              window.removeEventListener('pointerup', onWindowPointerUp);
              window.removeEventListener('pointercancel', onWindowPointerUp);
              window.removeEventListener('blur', onWindowPointerUp);
            });
          }
        }, el);
      } catch {
        teardown();
      }
    };

    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    void fontsReady.then(() => {
      if (!cancelled) buildSplit();
    });

    const onResize = () => {
      if (Math.abs(window.innerWidth - lastWidth) < 24) return;
      lastWidth = window.innerWidth;
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!cancelled) {
          buildSplit();
          ScrollTrigger.refresh();
        }
      }, 220);
    };

    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      teardown();
    };
  }, [isReduced, delay, variant]);

  const Tag = as;

  return (
    <Tag
      ref={elRef as React.RefObject<HTMLHeadingElement & HTMLParagraphElement & HTMLDivElement>}
      id={id}
      className={`${variant === 'title' ? 'aurevia-elastic-heading' : ''} ${className}`.trim()}
      style={style}
    >
      {children}
    </Tag>
  );
}
