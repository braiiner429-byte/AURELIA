import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { MOTION_CONFIG } from './motionConfig';
import { useAureviaMotion } from './AureviaMotionProvider';
import './aureviaAnimations.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

export interface AureviaTextRevealProps {
  children: ReactNode;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** Optional override; falls back to AureviaMotionProvider context */
  reducedMotion?: boolean;
  /** Optional external trigger element selector or default self */
  delay?: number;
}

/**
 * Reusable GSAP SplitText + ScrollTrigger character reveal faithfully adapted
 * from GreenSock pen bGEqbaQ:
 * - Masked line wrappers (`mask: 'lines'`, descender-safe CSS buffer)
 * - Characters rise from yPercent: 110 with `circ.out` & `duration: 0.6`
 * - Caps total sequence duration at ~1.4s for long titles
 * - Bidirectional ScrollTrigger (`restart reset restart reset`, `once: false`)
 * - Re-splits cleanly on resize, waits for `document.fonts.ready`, reverts on unmount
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
    let tween: gsap.core.Tween | null = null;
    let resizeTimer: number | null = null;
    let lastWidth = window.innerWidth;

    const teardown = () => {
      if (tween) {
        tween.scrollTrigger?.kill();
        tween.kill();
        tween = null;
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
        split = SplitText.create(el, {
          type: 'lines,words,chars',
          linesClass: 'aurevia-reveal-line',
          wordsClass: 'aurevia-reveal-word',
          charsClass: 'aurevia-reveal-char',
          mask: 'lines',
        });

        const chars = split.chars as HTMLElement[];
        if (!chars || chars.length === 0) return;

        // Limit total stagger + duration to ~1.4s on long headlines
        const maxStaggerBudget = Math.max(
          0.16,
          MOTION_CONFIG.textReveal.maxTotalDuration - MOTION_CONFIG.textReveal.duration,
        );
        const eachStagger = Math.min(
          MOTION_CONFIG.textReveal.baseStagger,
          maxStaggerBudget / Math.max(1, chars.length),
        );

        tween = gsap.from(chars, {
          yPercent: MOTION_CONFIG.textReveal.yPercent,
          duration: MOTION_CONFIG.textReveal.duration,
          delay,
          ease: MOTION_CONFIG.textReveal.ease,
          stagger: {
            each: eachStagger,
            from: 'start',
          },
          scrollTrigger: {
            trigger: el,
            start: MOTION_CONFIG.scrollTrigger.start,
            end: MOTION_CONFIG.scrollTrigger.end,
            toggleActions: MOTION_CONFIG.scrollTrigger.toggleActions,
            once: false,
            scrub: false,
            markers: false,
            invalidateOnRefresh: true,
          },
        });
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
  }, [isReduced, delay]);

  const Tag = as;

  return (
    <Tag
      ref={elRef as React.RefObject<HTMLHeadingElement & HTMLParagraphElement & HTMLDivElement>}
      id={id}
      className={className}
      style={style}
    >
      {children}
    </Tag>
  );
}
