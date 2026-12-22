import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAureviaMotion } from './AureviaMotionProvider';

gsap.registerPlugin(ScrollTrigger);

export interface AureviaScrollFadeProps {
  children: ReactNode;
  as?: 'p' | 'div' | 'span';
  className?: string;
  style?: CSSProperties;
  /** Optional override; falls back to AureviaMotionProvider context */
  reducedMotion?: boolean;
}

/**
 * Scroll-scrubbed editorial paragraph reveal & exit (`scrub: 0.6`):
 * - Fades and glides softly into focus when entering the viewport
 * - Holds 100% sharp and legible across the reading zone
 * - Fades and glides softly out when scrolling past (fully reversible in both directions)
 * - Instant static state when `reducedMotion` or `prefers-reduced-motion` is active
 */
export function AureviaScrollFade({
  children,
  as = 'p',
  className = '',
  style,
  reducedMotion: reducedProp,
}: AureviaScrollFadeProps) {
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

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: 'top 96%',
          end: 'bottom 8%',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });

      tl.fromTo(
        el,
        { opacity: 0, y: 22, filter: 'blur(6px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.3, ease: 'power2.out' },
      )
        .to(el, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.4 })
        .to(el, {
          opacity: 0,
          y: -18,
          filter: 'blur(6px)',
          duration: 0.3,
          ease: 'power2.in',
        });
    }, el);

    return () => {
      ctx.revert();
    };
  }, [isReduced]);

  const Tag = as;

  return (
    <Tag
      ref={elRef as React.RefObject<HTMLParagraphElement & HTMLDivElement & HTMLSpanElement>}
      className={`will-change-[transform,opacity,filter] ${className}`.trim()}
      style={style}
    >
      {children}
    </Tag>
  );
}
