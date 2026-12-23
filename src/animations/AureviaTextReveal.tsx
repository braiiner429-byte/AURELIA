import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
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
  /** Optional entrance delay in seconds */
  delay?: number;
  /** 'title' (default) or 'subtitle' — adjusts typewriter cadence */
  variant?: 'title' | 'subtitle';
}

/**
 * Editorial Typewriter Reveal powered by GSAP SplitText + ScrollTrigger:
 * - Reveals characters progressively left-to-right at a brisk, refined cadence.
 * - Zero vertical drop, bounce, scale distortion, or layout shift (characters remain
 *   in their exact final DOM flow, preserving italics, colors, and line wrapping).
 * - Respects `reducedMotion` and `prefers-reduced-motion: reduce`.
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

    const teardown = () => {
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
          // Brisk, fluid editorial typewriter cadence: short titles ~0.45–0.65s, longer titles ~0.75–0.95s
          const charStep = isSubtitle
            ? Math.min(0.02, Math.max(0.009, 0.55 / chars.length))
            : Math.min(0.03, Math.max(0.015, 0.72 / chars.length));

          gsap.set(chars, {
            opacity: 0,
          });

          gsap.to(chars, {
            opacity: 1,
            duration: 0.06,
            delay,
            ease: 'power1.out',
            stagger: {
              each: charStep,
              from: 'start',
            },
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              end: 'bottom top',
              toggleActions: 'play none none reset',
              once: false,
              invalidateOnRefresh: true,
            },
          });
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
      className={className}
      style={style}
    >
      {children}
    </Tag>
  );
}
