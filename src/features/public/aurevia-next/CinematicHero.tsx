import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ChevronDown } from 'lucide-react';
import { AureviaAmbient3D } from '@/animations';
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
        columns: 5,
        tileWidth: Math.round(Math.max(120, width * 0.34)),
        tileHeight: Math.round(Math.max(158, width * 0.46)),
        gap: 12,
        tilt: 11,
        turn: -9,
        depth: 70,
        perspective: 1100,
        speed: 32,
        parallax: 0.2,
        lift: 32,
        fade: 0.34,
      };
    }
    if (width < 1024) {
      return {
        columns: 7,
        tileWidth: 190,
        tileHeight: 155,
        gap: 15,
        tilt: 13,
        turn: -11,
        depth: 95,
        perspective: 1180,
        speed: 38,
        parallax: 0.45,
        lift: 48,
        fade: 0.38,
      };
    }
    const desktopScale = width >= 1680 ? 1.18 : 1;
    return {
      columns: 9,
      tileWidth: Math.round(236 * desktopScale),
      tileHeight: Math.round(162 * desktopScale),
      gap: 18,
      tilt: 14,
      turn: -12,
      depth: 110,
      perspective: 1250,
      speed: 42,
      parallax: 0.55,
      lift: 64,
      fade: 0.42,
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
  const scrollCueRef = useRef<HTMLButtonElement>(null);
  const isViewportActive = useSceneViewportActive(sectionRef, '120px 0px');
  const wallMetrics = useHeroWallMetrics();

  const handleScrollDown = useCallback(() => {
    const nextSection = sectionRef.current?.nextElementSibling as HTMLElement | null;
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    window.scrollBy({
      top: Math.round(window.innerHeight * 0.92),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [reducedMotion]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const copy = copyRef.current;
      const scrollCue = scrollCueRef.current;
      if (reducedMotion || !section || !copy) return;

      if (scrollCue) {
        gsap.to(scrollCue, {
          opacity: 0,
          y: 12,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: '22% top',
            scrub: 0.4,
          },
        });
      }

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
      <AureviaAmbient3D section="portada" reducedMotion={reducedMotion} className="z-[12]" />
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

      {/* Indicador cinematográfico «Desliza hacia abajo» */}
      <button
        ref={scrollCueRef}
        type="button"
        onClick={handleScrollDown}
        className="aurevia-hero-scroll-cue"
        aria-label="Desliza hacia abajo para explorar Aurevia"
      >
        <span className="aurevia-hero-scroll-label">Desliza hacia abajo</span>
        <span className="aurevia-hero-scroll-mouse" aria-hidden="true">
          <span className="aurevia-hero-scroll-dot" />
        </span>
        <span className="aurevia-hero-scroll-chevrons" aria-hidden="true">
          <ChevronDown className="h-4 w-4 aurevia-hero-scroll-chev aurevia-hero-scroll-chev--1" />
          <ChevronDown className="h-4 w-4 aurevia-hero-scroll-chev aurevia-hero-scroll-chev--2" />
        </span>
      </button>
    </section>
  );
});
