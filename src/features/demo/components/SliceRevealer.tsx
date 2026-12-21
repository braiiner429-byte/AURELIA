import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import gsap from 'gsap';
import './sliceRevealer.css';

export type SliceOrientation = 'vertical' | 'horizontal';
export type SliceOrigin = 'top' | 'bottom' | 'left' | 'right' | 'alternate';

export interface SliceRevealerProps {
  children: ReactNode;
  slicesTotal?: number;
  slicesColor?: string;
  orientation?: SliceOrientation;
  origin?: SliceOrigin;
  duration?: number;
  stagger?: number;
  delay?: number;
  className?: string;
}

/**
 * Faithful React + GSAP + IntersectionObserver implementation of Codrops SliceRevealer (Uncover).
 * Works bidirectionally on scroll (both down and up): reveals photographs whenever they enter
 * the viewport by sliding coordinated vertical or horizontal slices in sequence while settling
 * the image scale (1.12 -> 1.0), and cleanly re-arms once completely off-screen.
 */
export function SliceRevealer({
  children,
  slicesTotal = 5,
  slicesColor = '#071b12',
  orientation = 'vertical',
  origin = 'bottom',
  duration = 0.88,
  stagger = 0.064,
  delay = 0,
  className = '',
}: SliceRevealerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgWrapRef = useRef<HTMLDivElement | null>(null);
  const slicesRef = useRef<HTMLDivElement | null>(null);
  const isRevealedRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  // Keep DOM lightweight on mobile (max 4 slices)
  const sliceCount = useMemo(() => {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth <= 767;
    return isNarrow ? Math.min(slicesTotal, 4) : Math.min(Math.max(slicesTotal, 3), 7);
  }, [slicesTotal]);

  const sliceIndices = useMemo(
    () => Array.from({ length: sliceCount }, (_, i) => i),
    [sliceCount],
  );

  useEffect(() => {
    const container = containerRef.current;
    const imgWrap = imgWrapRef.current;
    const slicesHost = slicesRef.current;
    if (!container || !imgWrap || !slicesHost) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      slicesHost.style.visibility = 'hidden';
      gsap.set(imgWrap, { clearProps: 'transform' });
      return;
    }

    const sliceNodes = Array.from(slicesHost.children) as HTMLElement[];

    const resetCovered = () => {
      tlRef.current?.kill();
      tlRef.current = null;
      isRevealedRef.current = false;
      slicesHost.style.visibility = 'visible';
      gsap.set(imgWrap, { scale: 1.12 });
      gsap.set(sliceNodes, { xPercent: 0, yPercent: 0 });
    };

    const runReveal = (enteringFromTop: boolean) => {
      if (isRevealedRef.current) return;
      isRevealedRef.current = true;
      tlRef.current?.kill();
      slicesHost.style.visibility = 'visible';

      const tl = gsap.timeline({
        delay,
        onComplete: () => {
          slicesHost.style.visibility = 'hidden';
        },
      });
      tlRef.current = tl;

      // Slide each slice out according to orientation, origin & scroll direction
      sliceNodes.forEach((slice, idx) => {
        let targetVars: gsap.TweenVars;
        if (orientation === 'vertical') {
          let goUp =
            origin === 'top' || (origin === 'alternate' && idx % 2 === 0);
          if (enteringFromTop && origin !== 'alternate') {
            goUp = !goUp;
          }
          targetVars = { yPercent: goUp ? -102 : 102 };
        } else {
          let goLeft =
            origin === 'left' || (origin === 'alternate' && idx % 2 === 0);
          if (enteringFromTop && origin !== 'alternate') {
            goLeft = !goLeft;
          }
          targetVars = { xPercent: goLeft ? -102 : 102 };
        }

        const orderIdx = enteringFromTop ? sliceNodes.length - 1 - idx : idx;
        tl.to(
          slice,
          {
            ...targetVars,
            duration,
            ease: 'power4.inOut',
          },
          orderIdx * stagger,
        );
      });

      // Simultaneous editorial image settle (1.12 -> 1.0)
      tl.to(
        imgWrap,
        {
          scale: 1,
          duration: duration + 0.22,
          ease: 'power3.out',
        },
        0.04,
      );
    };

    resetCovered();

    if (typeof IntersectionObserver === 'undefined') {
      runReveal(false);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.12) {
          const enteringFromTop = entry.boundingClientRect.top < 0;
          runReveal(enteringFromTop);
        } else if (!entry.isIntersecting) {
          resetCovered();
        }
      },
      { threshold: [0, 0.12] },
    );

    io.observe(container);

    return () => {
      io.disconnect();
      tlRef.current?.kill();
      gsap.killTweensOf(sliceNodes);
      gsap.killTweensOf(imgWrap);
    };
  }, [delay, duration, orientation, origin, sliceCount, stagger]);

  return (
    <div ref={containerRef} className={`asx-uncover ${className}`}>
      <div ref={imgWrapRef} className="asx-uncover__img">
        {children}
      </div>

      <div
        ref={slicesRef}
        className={`asx-uncover__slices asx-uncover__slices--${orientation}`}
        aria-hidden="true"
      >
        {sliceIndices.map((idx) => (
          <div
            key={idx}
            className="asx-uncover__slice"
            style={{ backgroundColor: slicesColor }}
          />
        ))}
      </div>
    </div>
  );
}
