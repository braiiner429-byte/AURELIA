import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const MAX_SCALE_Y = 1.65;
const MIN_SCALE_Y = 0.75;
const ELASTIC_DROP_OFF = 0.8;
const RETURN_DURATION = 0.7;
const RETURN_EASE = 'elastic.out(0.35, 0.18)';

export interface AureviaElasticTitleProps {
  /** Visible title markup (supports <em> for gold italics, <br /> etc.) */
  children: ReactNode;
  /** Accessible full text read by screen readers */
  ariaLabel: string;
  /** Heading tag or wrapper */
  as?: 'h2' | 'h3' | 'div';
  /** Extra classes for the heading (e.g. "asx-title asx-captura-title") */
  className?: string;
  /** Render and animate the Aurevia golden diamond + expanding lines divider */
  withDivider?: boolean;
  /** Extra class for the divider container */
  dividerClassName?: string;
  /** Mode: 'text' uses GSAP SplitText per char; 'logo' animates official logo image cleanly without font substitution */
  mode?: 'text' | 'logo';
}

/**
 * Reusable elastic typography + golden divider system inspired by Pete Barr's
 * GSAP SplitText elastic pen (LYzBoeg), tailored to Aurevia's editorial identity.
 * - Entrance: yPercent -140, scaleY 1.8, scaleX 0.88 -> resting with elastic.out(0.35, 0.18) & random stagger
 * - ScrollTrigger: toggleActions "restart reset restart reset" (works bidirectionally, never loops)
 * - Desktop: grab & vertical stretch with neighbor distance dispersion + elastic snap-back
 * - Mobile: non-blocking brief elastic tap response (preserves natural vertical scroll)
 */
export function AureviaElasticTitle({
  children,
  ariaLabel,
  as = 'h2',
  className = 'asx-title',
  withDivider = false,
  dividerClassName = 'asx-captura-divider',
  mode = 'text',
}: AureviaElasticTitleProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrapEl = wrapRef.current;
    const titleEl = titleRef.current;
    if (!wrapEl || !titleEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let cancelled = false;
    let splitInstance: SplitText | null = null;
    let ctx: gsap.Context | null = null;
    const cleanups: Array<() => void> = [];

    const setup = () => {
      if (cancelled || !wrapRef.current || !titleRef.current) return;

      ctx = gsap.context(() => {
        let targets: HTMLElement[] = [];

        if (mode === 'text') {
          splitInstance = new SplitText(titleEl, {
            type: 'words,chars',
            wordsClass: 'aet-word',
            charsClass: 'aet-char',
          });
          targets = (splitInstance.chars as HTMLElement[]) ?? [];
        } else {
          targets = Array.from(titleEl.querySelectorAll<HTMLElement>('.aet-logo-band'));
          if (targets.length === 0) targets = [titleEl];
        }

        if (targets.length === 0) return;

        // Initial resting geometry
        gsap.set(targets, {
          transformOrigin: 'center bottom',
          display: mode === 'text' ? 'inline-block' : undefined,
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapEl,
            start: 'top bottom',
            end: 'bottom top',
            toggleActions: 'restart reset restart reset',
            once: false,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(
          targets,
          {
            yPercent: mode === 'logo' ? -60 : -140,
            scaleY: mode === 'logo' ? 1.45 : 1.8,
            scaleX: 0.88,
            opacity: 0,
          },
          {
            yPercent: 0,
            scaleY: 1,
            scaleX: 1,
            opacity: 1,
            duration: 0.95,
            ease: RETURN_EASE,
            stagger: {
              amount: mode === 'logo' ? 0.16 : 0.32,
              from: 'random',
            },
          },
          0,
        );

        // Optional animated golden divider synced with final part of typography entrance
        const divEl = dividerRef.current;
        if (withDivider && divEl) {
          const diamond = divEl.querySelector('.aet-div-diamond');
          const lineLeft = divEl.querySelector('.aet-div-line--left');
          const lineRight = divEl.querySelector('.aet-div-line--right');
          const sheen = divEl.querySelector('.aet-div-sheen');

          gsap.set(diamond, { scale: 0, opacity: 0, rotation: 0 });
          gsap.set(lineLeft, { scaleX: 0, transformOrigin: 'right center' });
          gsap.set(lineRight, { scaleX: 0, transformOrigin: 'left center' });
          gsap.set(sheen, { xPercent: -120, opacity: 0 });

          tl.to(
            diamond,
            {
              scale: 1,
              opacity: 1,
              rotation: 45,
              duration: 0.24,
              ease: 'power2.out',
            },
            0.72,
          )
            .to(
              [lineLeft, lineRight],
              {
                scaleX: 1,
                duration: 0.32,
                ease: 'power3.out',
              },
              0.86,
            )
            .fromTo(
              sheen,
              { xPercent: -120, opacity: 0.9 },
              {
                xPercent: 220,
                opacity: 0,
                duration: 0.42,
                ease: 'power2.inOut',
              },
              0.92,
            );
        }

        // ── Interactive Elastic Stretch (Desktop drag + Mobile non-blocking tap) ──
        let isDragging = false;
        let selectedIdx = -1;
        let startY = 0;
        const numTargets = targets.length;
        const spreadDenom = Math.max(2, Math.min(numTargets, 9) * ELASTIC_DROP_OFF);

        const applyDragStretch = (clientY: number) => {
          const baseH = Math.max(44, titleEl.offsetHeight * 0.65);
          const maxDragDist = baseH * (MAX_SCALE_Y - 1);
          const distY = startY - clientY; // upward drag stretches positively
          let dragDelta = distY / maxDragDist;
          if (dragDelta > MAX_SCALE_Y - 1) dragDelta = MAX_SCALE_Y - 1;
          if (dragDelta < MIN_SCALE_Y - 1) dragDelta = MIN_SCALE_Y - 1;

          gsap.to(targets, {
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
          titleEl.classList.remove('is-aet-grabbing');
          gsap.to(targets, {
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
            targets,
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

        targets.forEach((el, idx) => {
          const onPointerDown = (e: PointerEvent) => {
            if (e.pointerType === 'touch') {
              // Non-blocking brief elastic tap response on mobile
              triggerTouchPulse(idx);
              return;
            }
            if (e.button !== 0) return;
            isDragging = true;
            selectedIdx = idx;
            startY = e.clientY;
            titleEl.classList.add('is-aet-grabbing');
          };

          el.addEventListener('pointerdown', onPointerDown);
          cleanups.push(() => el.removeEventListener('pointerdown', onPointerDown));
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
      }, wrapEl);
    };

    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    void fontsReady.then(() => {
      if (!cancelled) setup();
    });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      ctx?.revert();
      splitInstance?.revert();
    };
  }, [mode, withDivider]);

  const Tag = as;

  return (
    <div ref={wrapRef} className="aet-wrap">
      <Tag
        ref={titleRef as React.RefObject<HTMLHeadingElement & HTMLDivElement>}
        className={`aet-title ${mode === 'logo' ? 'aet-title--logo' : ''} ${className}`}
        aria-label={ariaLabel}
      >
        {children}
      </Tag>

      {withDivider && (
        <div ref={dividerRef} className={`aet-divider ${dividerClassName}`} aria-hidden="true">
          <span className="aet-div-line aet-div-line--left" />
          <span className="aet-div-diamond" />
          <span className="aet-div-line aet-div-line--right" />
          <span className="aet-div-sheen" />
        </div>
      )}
    </div>
  );
}
