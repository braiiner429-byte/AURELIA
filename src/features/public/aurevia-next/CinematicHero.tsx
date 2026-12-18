import { memo, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AureviaBrand } from '@/components/brand';
import DriftWall, { type DriftWallItem } from './DriftWall';
import { getHeroDriftMedia } from './media/celebrationMediaLibrary';
import {
  useSceneViewportActive,
} from './motionDesignSystem';

gsap.registerPlugin(ScrollTrigger);

interface CinematicHeroProps {
  reducedMotion: boolean;
}

const HERO_WALL_ITEMS: readonly DriftWallItem[] = getHeroDriftMedia().map((asset) => ({
  image: asset.webpSrc,
  fallbackImage: asset.src,
  objectPosition: asset.objectPosition,
}));

function useHeroWallMetrics() {
  const [width, setWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return useMemo(() => {
    if (width < 640) {
      return {
        columns: 3,
        tileWidth: Math.round(Math.max(122, width * 0.36)),
        tileHeight: Math.round(Math.max(162, width * 0.48)),
        gap: 12,
        tilt: 12,
        turn: -10,
        depth: 80,
        perspective: 1050,
        speed: 32,
        parallax: 0.2,
        lift: 32,
        fade: 0.42,
      };
    }
    if (width < 1024) {
      return {
        columns: 4,
        tileWidth: 190,
        tileHeight: 155,
        gap: 15,
        tilt: 14,
        turn: -12,
        depth: 105,
        perspective: 1150,
        speed: 38,
        parallax: 0.45,
        lift: 48,
        fade: 0.5,
      };
    }
    const desktopScale = width >= 1680 ? 1.2 : 1;
    return {
      columns: 5,
      tileWidth: Math.round(240 * desktopScale),
      tileHeight: Math.round(162 * desktopScale),
      gap: 18,
      tilt: 16,
      turn: -14,
      depth: 120,
      perspective: 1200,
      speed: 42,
      parallax: 0.6,
      lift: 64,
      fade: 0.56,
    };
  }, [width]);
}

/**
 * ESCENA 01 — APERTURA AUREVIA (`CinematicHero`)
 * Conserva la identidad visual exacta de Aurevia (monograma superior, logotipo AUREVIA,
 * oscurecimiento radial para legibilidad) integrando Drift Wall original de React Bits
 * como escenario fotográfico vivo sin navegación asociada.
 */
export const CinematicHero = memo(function CinematicHero({ reducedMotion }: CinematicHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const isViewportActive = useSceneViewportActive(sectionRef, '120px 0px');
  const wallMetrics = useHeroWallMetrics();

  useGSAP(
    () => {
      const section = sectionRef.current;
      const copy = copyRef.current;
      if (reducedMotion || !section || !copy) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.to(copy, {
          scale: 0.93,
          opacity: 0.08,
          yPercent: -14,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 1,
          },
        });
      });

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      id="inicio"
      className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#080808] text-[#FAF7F2]"
    >
      {/* Escenario fotográfico Drift Wall puramente decorativo */}
      <div className="absolute inset-0 z-0">
        <DriftWall
          items={[...HERO_WALL_ITEMS]}
          columns={wallMetrics.columns}
          tileWidth={wallMetrics.tileWidth}
          tileHeight={wallMetrics.tileHeight}
          gap={wallMetrics.gap}
          radius={2}
          tilt={wallMetrics.tilt}
          turn={wallMetrics.turn}
          roll={0}
          perspective={wallMetrics.perspective}
          depth={wallMetrics.depth}
          speed={wallMetrics.speed}
          direction="up"
          variance={0.45}
          parallax={wallMetrics.parallax}
          pauseOnHover={false}
          lift={wallMetrics.lift}
          fade={wallMetrics.fade}
          dim={0.68}
          grayscale={false}
          overlayColor="#080808"
          active={isViewportActive}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Velos cinematográficos para legibilidad impecable del logotipo AUREVIA */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#080808]/90 via-[#080808]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#080808] via-[#080808]/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse 52% 46% at 50% 48%, rgba(8,8,8,0.82) 0%, rgba(8,8,8,0.42) 55%, rgba(8,8,8,0.08) 100%)',
        }}
      />

      {/* Firma oficial animada AUREVIA (Nivel 1 — apertura principal) */}
      <div
        ref={copyRef}
        className="pointer-events-none relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center px-5 text-center sm:px-8"
      >
        <h1 className="sr-only">AUREVIA — El Arte de Celebrar</h1>
        <div data-hero-emblem="" className="w-full max-w-[680px]">
          <AureviaBrand
            variant="animated"
            tone="light"
            size="hero"
            autoplay={!reducedMotion}
            reducedMotion={reducedMotion}
            ariaLabel="AUREVIA"
          />
        </div>
      </div>
    </section>
  );
});
