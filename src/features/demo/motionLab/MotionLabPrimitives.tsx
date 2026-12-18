import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AmbientGlow,
  CinematicLight,
  GoldenBokeh,
  GoldenDust,
} from '@/components/cinematic/LightingEffects';

gsap.registerPlugin(ScrollTrigger);

export type LabIntensityPreset = 'subtle' | 'elegant' | 'cinematic';

export interface LabMotionSettings {
  preset: LabIntensityPreset;
  speed: number; // 0.5 to 2.0 (1 = normal)
  intensity: number; // 0.3 to 1.4
  particleCount: number; // 4 to 36
  glow: number; // 0.4 to 1.5
}

export const LAB_PRESET_DEFAULTS: Record<LabIntensityPreset, Omit<LabMotionSettings, 'preset'>> = {
  subtle: {
    speed: 0.75,
    intensity: 0.55,
    particleCount: 8,
    glow: 0.65,
  },
  elegant: {
    preset: 'elegant',
    speed: 1,
    intensity: 0.9,
    particleCount: 16,
    glow: 1,
  } as unknown as Omit<LabMotionSettings, 'preset'>,
  cinematic: {
    speed: 1.25,
    intensity: 1.25,
    particleCount: 28,
    glow: 1.35,
  },
};

export function getPresetSettings(preset: LabIntensityPreset): LabMotionSettings {
  const base =
    preset === 'subtle'
      ? { speed: 0.75, intensity: 0.55, particleCount: 8, glow: 0.65 }
      : preset === 'cinematic'
        ? { speed: 1.25, intensity: 1.25, particleCount: 28, glow: 1.35 }
        : { speed: 1, intensity: 0.9, particleCount: 16, glow: 1 };
  return { preset, ...base };
}

/**
 * 1. Polvo dorado flotando lentamente
 */
export function LabGoldenDustStage({ settings }: { settings: LabMotionSettings }) {
  return (
    <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-[#B99A65]/35 bg-gradient-to-b from-[#132C25] via-[#193B32] to-[#0E221C]">
      <AmbientGlow color={`rgba(212, 175, 55, ${0.12 * settings.glow})`} position="center" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: Math.min(0.95, 0.52 * settings.intensity) }}
      >
        <GoldenDust
          density={Math.max(4, Math.min(36, Math.round(settings.particleCount)))}
          color="232, 198, 128"
        />
      </div>
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 text-center">
        <span className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#E6C98F]">
          Polvo Dorado · Atmósfera
        </span>
        <p
          className="mt-2 text-2xl font-semibold text-[#FAF7F2]"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Isabella Restrepo
        </p>
        <p className="mt-1 text-xs text-[#FAF7F2]/75">
          Partículas ligeras que flotan sin cubrir rostros ni botones
        </p>
      </div>
    </div>
  );
}

/**
 * 2. Destellos dorados con movimiento orgánico
 */
export function LabOrganicSparklesStage({ settings }: { settings: LabMotionSettings }) {
  const count = Math.max(4, Math.min(24, Math.round(settings.particleCount * 0.65)));
  return (
    <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-[#B99A65]/35 bg-[#102620]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: Math.min(0.95, 0.65 * settings.glow) }}
      >
        <GoldenBokeh count={count} tone="champagne" />
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 45%, rgba(230,201,143,${0.16 * settings.glow}), transparent 62%)`,
        }}
      />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 text-center">
        <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#E6C98F]">
          Bokeh Orgánico · Calidez
        </span>
        <p
          className="mt-2 text-2xl italic text-[#FFFDFA]"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          “Una noche real entre esmeraldas y luz”
        </p>
      </div>
    </div>
  );
}

/**
 * 3. Reflejos metálicos recorriendo textos y marcos
 */
export function LabMetallicSweepStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const sweepRef = useRef<HTMLDivElement>(null);
  const frameSweepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const duration = Math.max(0.7, 1.55 / settings.speed);
    const ctx = gsap.context(() => {
      if (sweepRef.current) {
        gsap.fromTo(
          sweepRef.current,
          { xPercent: -125, opacity: 0 },
          {
            xPercent: 135,
            opacity: Math.min(0.95, 0.72 * settings.glow),
            duration,
            ease: 'power2.inOut',
            repeat: -1,
            repeatDelay: 2.2 / settings.speed,
          },
        );
      }
      if (frameSweepRef.current) {
        gsap.fromTo(
          frameSweepRef.current,
          { xPercent: -140, opacity: 0 },
          {
            xPercent: 140,
            opacity: Math.min(0.9, 0.6 * settings.glow),
            duration: duration * 1.15,
            delay: 0.25,
            ease: 'power2.inOut',
            repeat: -1,
            repeatDelay: 2.2 / settings.speed,
          },
        );
      }
    });
    return () => ctx.revert();
  }, [settings.speed, settings.glow, replayKey]);

  return (
    <div className="relative flex h-56 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#B99A65]/40 bg-[#FAF7F2] px-5">
      <div className="relative overflow-hidden rounded-2xl border border-[#B99A65]/70 bg-[#FFFDFA] px-7 py-5 text-center shadow-sm">
        <div
          ref={frameSweepRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.28) 50%, transparent 100%)',
          }}
        />
        <p className="text-[10px] font-bold uppercase tracking-[0.34em] text-[#7A5E35]">
          MIS XV AÑOS
        </p>
        <div className="relative mt-1 inline-block overflow-hidden px-2">
          <h4
            className="text-3xl font-bold tracking-wide text-[#193B32]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Isabella Restrepo
          </h4>
          <div
            ref={sweepRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-2/5 -skew-x-12"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,250,235,0.9) 50%, transparent 100%)',
            }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-[#68574A]">Destello metálico puntual sin saturar</p>
      </div>
    </div>
  );
}

/**
 * 4. Líneas de luz que dibujan ornamentos
 */
export function LabLineDrawOrnamentStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const paths = containerRef.current?.querySelectorAll<SVGPathElement | SVGLineElement>(
        '[data-draw-path]',
      );
      if (!paths) return;
      paths.forEach((el) => {
        const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 120;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len, opacity: 0.9 });
      });
      gsap.to(paths, {
        strokeDashoffset: 0,
        duration: Math.max(0.8, 1.8 / settings.speed),
        stagger: 0.14 / settings.speed,
        ease: 'power2.out',
      });
    }, containerRef);
    return () => ctx.revert();
  }, [settings.speed, settings.intensity, replayKey]);

  return (
    <div
      ref={containerRef}
      className="flex h-56 w-full flex-col items-center justify-center rounded-2xl border border-[#B99A65]/35 bg-[#FFFDFA] px-6 text-center"
    >
      <svg
        viewBox="0 0 260 96"
        className="h-28 w-full max-w-[260px]"
        fill="none"
        aria-hidden="true"
      >
        {/* Líneas laterales */}
        <line
          data-draw-path
          x1="12"
          y1="48"
          x2="84"
          y2="48"
          stroke="#B99A65"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          data-draw-path
          x1="248"
          y1="48"
          x2="176"
          y2="48"
          stroke="#B99A65"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Corona / Laurel clásico */}
        <path
          data-draw-path
          d="M130 78 C110 66, 98 48, 102 26 C114 34, 124 46, 130 62"
          stroke="#876637"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          data-draw-path
          d="M130 78 C150 66, 162 48, 158 26 C146 34, 136 46, 130 62"
          stroke="#876637"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          data-draw-path
          d="M130 16 L130 78"
          stroke="#B99A65"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          data-draw-path
          d="M108 18 Q130 6 152 18"
          stroke="#B99A65"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
      <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.22em] text-[#7A5E35]">
        Trazo Dorado de Filigrana y Laurel
      </p>
    </div>
  );
}

/**
 * 5. Monogramas con iluminación animada
 */
export function LabIlluminatedMonogramStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const crestRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (crestRef.current) {
        gsap.fromTo(
          crestRef.current,
          { scale: 0.9, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: Math.max(0.55, 1 / settings.speed),
            ease: 'power3.out',
          },
        );
      }
      if (shineRef.current) {
        gsap.fromTo(
          shineRef.current,
          { xPercent: -130 },
          {
            xPercent: 140,
            duration: Math.max(0.8, 1.5 / settings.speed),
            delay: 0.3,
            ease: 'power2.inOut',
            repeat: -1,
            repeatDelay: 2.6 / settings.speed,
          },
        );
      }
    });
    return () => ctx.revert();
  }, [settings.speed, settings.glow, replayKey]);

  return (
    <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#B99A65]/40 bg-[#142D26]">
      <div
        className="pointer-events-none absolute h-44 w-44 rounded-full blur-2xl"
        style={{
          background: `radial-gradient(circle, rgba(230,201,143,${0.32 * settings.glow}), transparent 70%)`,
        }}
      />
      <div
        ref={crestRef}
        className="relative flex h-32 w-32 flex-col items-center justify-center overflow-hidden rounded-full border-2 border-[#D4AF37]/75 bg-[#0F231E]/90 shadow-[0_0_35px_rgba(212,175,55,0.28)]"
      >
        <div
          ref={shineRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(255,244,214,0.45), transparent)',
          }}
        />
        <span
          className="text-2xl font-bold tracking-[0.28em] text-[#F5DFAA]"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          XV · I
        </span>
        <span className="mt-1 text-[9px] uppercase tracking-[0.26em] text-[#D4AF37]">
          Isabella
        </span>
      </div>
    </div>
  );
}

/**
 * 6. Fotografías que aparecen mediante máscaras cinematográficas
 */
export function LabMaskPhotoStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const dur = Math.max(0.7, 1.35 / settings.speed);
    const ctx = gsap.context(() => {
      if (frameRef.current) {
        gsap.fromTo(
          frameRef.current,
          { clipPath: 'inset(100% 0% 0% 0% round 16px)', opacity: 0.4 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            opacity: 1,
            duration: dur,
            ease: 'power3.out',
          },
        );
      }
      if (imgRef.current) {
        gsap.fromTo(
          imgRef.current,
          { scale: 1 + 0.08 * settings.intensity },
          {
            scale: 1,
            duration: dur * 1.25,
            ease: 'power2.out',
          },
        );
      }
    });
    return () => ctx.revert();
  }, [settings.speed, settings.intensity, replayKey]);

  return (
    <div className="flex h-56 w-full items-center justify-center rounded-2xl border border-[#B99A65]/35 bg-[#FAF7F2] p-3">
      <div
        ref={frameRef}
        className="relative h-full w-44 overflow-hidden rounded-2xl border border-[#B99A65]/60 shadow-lg"
      >
        <img
          ref={imgRef}
          src="/images/editorial/demo-xv-cover.jpg"
          alt="Isabella Restrepo · Revelado por máscara"
          className="h-full w-full object-cover object-top"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F231E]/80 to-transparent px-3 py-2 text-center text-[10px] font-semibold uppercase tracking-widest text-[#FAF7F2]">
          Cortina Vertical
        </div>
      </div>
    </div>
  );
}

/**
 * 7. Fotografías con profundidad y parallax
 */
export function LabParallaxPhotoStage({ settings }: { settings: LabMotionSettings }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const amp = 10 * settings.intensity;

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ x: nx, y: ny });
      }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#B99A65]/35 bg-[#122822] p-4"
      style={{ perspective: '900px' }}
    >
      {/* Capa fondo */}
      <div
        className="pointer-events-none absolute inset-4 rounded-2xl border border-[#D4AF37]/25 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${-tilt.x * amp * 0.7}px, ${-tilt.y * amp * 0.7}px, 0)`,
        }}
      />
      {/* Fotografía media */}
      <div
        className="relative h-44 w-64 overflow-hidden rounded-2xl border border-[#D4AF37]/60 shadow-2xl transition-transform duration-300 ease-out"
        style={{
          transform: `rotateY(${tilt.x * 7 * settings.intensity}deg) rotateX(${-tilt.y * 6 * settings.intensity}deg) translate3d(${tilt.x * amp}px, ${tilt.y * amp}px, 12px)`,
        }}
      >
        <img
          src="/images/demo/xv-glam-gala.jpg"
          alt="Salón de gala Isabella"
          className="h-full w-full object-cover"
        />
      </div>
      {/* Etiqueta en primer plano */}
      <div
        className="pointer-events-none absolute bottom-4 right-5 rounded-full border border-[#D4AF37]/65 bg-[#FAF7F2]/95 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#193B32] shadow-md transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${tilt.x * amp * 1.6}px, ${tilt.y * amp * 1.6}px, 24px)`,
        }}
      >
        Mueve el cursor · 3D
      </div>
    </div>
  );
}

/**
 * 8. Textos que se revelan progresivamente durante el scroll
 */
export function LabScrollTextStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const lines = containerRef.current?.querySelectorAll('[data-lab-line]');
      if (!lines) return;
      gsap.fromTo(
        lines,
        { y: 18 * settings.intensity, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: Math.max(0.45, 0.85 / settings.speed),
          stagger: 0.14 / settings.speed,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top 90%',
            once: true,
          },
        },
      );
    }, containerRef);
    return () => ctx.revert();
  }, [settings.speed, settings.intensity, replayKey]);

  return (
    <div
      ref={containerRef}
      className="flex h-56 w-full flex-col items-center justify-center rounded-2xl border border-[#B99A65]/35 bg-[#FFFDFA] px-6 text-center"
    >
      <p
        data-lab-line
        className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#7A5E35]"
      >
        Capítulo Editorial
      </p>
      <p
        data-lab-line
        className="mt-2 text-2xl font-bold leading-snug text-[#193B32]"
        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
      >
        Cada detalle guarda el brillo
      </p>
      <p
        data-lab-line
        className="text-2xl italic leading-snug text-[#876637]"
        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
      >
        de una noche inolvidable.
      </p>
    </div>
  );
}

/**
 * 9. Elementos decorativos con movimiento ambiental
 */
export function LabBotanicalAmbientStage({ settings }: { settings: LabMotionSettings }) {
  const leftRef = useRef<SVGSVGElement>(null);
  const rightRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const dur = Math.max(2, 4.2 / settings.speed);
    const angle = 4 * settings.intensity;
    const ctx = gsap.context(() => {
      if (leftRef.current) {
        gsap.to(leftRef.current, {
          rotation: angle,
          y: -4 * settings.intensity,
          duration: dur,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
      if (rightRef.current) {
        gsap.to(rightRef.current, {
          rotation: -angle,
          y: 4 * settings.intensity,
          duration: dur * 1.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    });
    return () => ctx.revert();
  }, [settings.speed, settings.intensity]);

  return (
    <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#B99A65]/35 bg-[#FAF7F2] px-6 text-center">
      <svg
        ref={leftRef}
        viewBox="0 0 80 80"
        className="pointer-events-none absolute top-2 left-2 h-16 w-16 text-[#876637]/65"
        fill="none"
      >
        <path
          d="M12 68 C16 40, 32 22, 62 14 M22 48 C18 36, 22 24, 34 20 M36 34 C38 24, 46 18, 56 16"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <svg
        ref={rightRef}
        viewBox="0 0 80 80"
        className="pointer-events-none absolute right-2 bottom-2 h-16 w-16 rotate-180 text-[#876637]/65"
        fill="none"
      >
        <path
          d="M12 68 C16 40, 32 22, 62 14 M22 48 C18 36, 22 24, 34 20 M36 34 C38 24, 46 18, 56 16"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="relative z-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#7A5E35]">
          Botánica Viva
        </p>
        <p
          className="mt-1.5 text-xl font-semibold text-[#193B32]"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Balanceo Orgánico Continuo
        </p>
        <p className="mt-1 text-xs text-[#68574A]">
          Ramas y ornamentos que respiran sin distraer
        </p>
      </div>
    </div>
  );
}

/**
 * 10. Transiciones elegantes entre secciones
 */
export function LabSectionTransitionStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const [scene, setScene] = useState<'a' | 'b'>('a');
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScene('a');
    const timer = window.setTimeout(() => setScene('b'), 900);
    return () => window.clearTimeout(timer);
  }, [replayKey]);

  useEffect(() => {
    if (!cardRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 14 * settings.intensity, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: Math.max(0.4, 0.75 / settings.speed),
          ease: 'power3.out',
        },
      );
    });
    return () => ctx.revert();
  }, [scene, settings.speed, settings.intensity]);

  return (
    <div className="flex h-56 w-full flex-col items-center justify-between rounded-2xl border border-[#B99A65]/35 bg-[#FFFDFA] p-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setScene('a')}
          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
            scene === 'a'
              ? 'bg-[#193B32] text-[#FAF7F2]'
              : 'border border-[#B99A65]/40 text-[#68574A]'
          }`}
        >
          Escena I · Recepción
        </button>
        <button
          type="button"
          onClick={() => setScene('b')}
          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
            scene === 'b'
              ? 'bg-[#193B32] text-[#FAF7F2]'
              : 'border border-[#B99A65]/40 text-[#68574A]'
          }`}
        >
          Escena II · El Vals
        </button>
      </div>

      <div
        ref={cardRef}
        className="flex w-full items-center gap-3 rounded-xl border border-[#B99A65]/35 bg-[#FAF7F2] p-3"
      >
        <img
          src={
            scene === 'a'
              ? '/images/editorial/hero-celebration.jpg'
              : '/images/demo/xv-glam-portrait.jpg'
          }
          alt={scene === 'a' ? 'Recepción' : 'El Vals'}
          className="h-24 w-20 shrink-0 rounded-lg object-cover"
        />
        <div className="text-left">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7A5E35]">
            {scene === 'a' ? '19:00 · Alfombra Esmeralda' : '20:15 · Entrada Real'}
          </p>
          <p
            className="mt-1 text-lg font-bold text-[#193B32]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            {scene === 'a' ? 'Bienvenida entre luces cálidas' : 'El primer vals de Isabella'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#68574A]">
            {scene === 'a'
              ? 'Estación de fotos y cóctel de bienvenida.'
              : 'Protocolo familiar y brindis en el salón.'}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * 11. Fondos con iluminación dinámica
 */
export function LabDynamicLightingStage({ settings }: { settings: LabMotionSettings }) {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!glowRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(glowRef.current, {
        xPercent: 22,
        yPercent: -12,
        scale: 1.14,
        duration: Math.max(2.5, 5.5 / settings.speed),
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    });
    return () => ctx.revert();
  }, [settings.speed]);

  return (
    <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#B99A65]/35 bg-[#FAF7F2] px-6 text-center">
      <CinematicLight intensity={settings.glow > 1.1 ? 'medium' : 'soft'} />
      <div
        ref={glowRef}
        className="pointer-events-none absolute -top-10 -left-10 h-56 w-56 rounded-full blur-2xl"
        style={{
          background: `radial-gradient(circle, rgba(185,154,101,${0.32 * settings.glow}), transparent 70%)`,
        }}
      />
      <div className="relative z-10">
        <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#7A5E35]">
          Luz de Museo · Gradiente Vivo
        </span>
        <p
          className="mt-2 text-2xl font-bold text-[#193B32]"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Iluminación Ambiental Champagne
        </p>
        <p className="mt-1 text-xs text-[#68574A]">
          Respiración luminosa suave sobre fondo marfil
        </p>
      </div>
    </div>
  );
}

/**
 * 12. Entrada cinematográfica de la invitación
 */
export function LabCinematicEntryStage({
  settings,
  replayKey,
}: {
  settings: LabMotionSettings;
  replayKey: number;
}) {
  const veilRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const durScale = 1 / settings.speed;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      if (veilRef.current && sealRef.current && heroRef.current) {
        gsap.set(veilRef.current, { opacity: 1, pointerEvents: 'auto' });
        gsap.set(sealRef.current, { scale: 0.84, opacity: 0 });
        gsap.set(heroRef.current, { scale: 1.06, opacity: 0.2 });

        tl.to(sealRef.current, {
          scale: 1,
          opacity: 1,
          duration: 0.55 * durScale,
          ease: 'power3.out',
        })
          .to(sealRef.current, {
            scale: 1.08,
            opacity: 0,
            duration: 0.45 * durScale,
            delay: 0.45 * durScale,
            ease: 'power2.in',
          })
          .to(
            veilRef.current,
            {
              opacity: 0,
              duration: 0.65 * durScale,
              ease: 'power2.inOut',
              onComplete: () => {
                if (veilRef.current) veilRef.current.style.pointerEvents = 'none';
              },
            },
            '-=0.15',
          )
          .to(
            heroRef.current,
            {
              scale: 1,
              opacity: 1,
              duration: 0.85 * durScale,
              ease: 'power3.out',
            },
            '-=0.45',
          );
      }
    });
    return () => ctx.revert();
  }, [settings.speed, replayKey]);

  return (
    <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-[#B99A65]/40 bg-[#FAF7F2]">
      {/* Escena revelada */}
      <div
        ref={heroRef}
        className="flex h-full w-full items-center justify-center gap-4 px-5"
      >
        <img
          src="/images/editorial/demo-xv-cover.jpg"
          alt="Portada Isabella"
          className="h-44 w-32 rounded-2xl border border-[#B99A65]/70 object-cover object-top shadow-md"
        />
        <div className="text-left">
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#7A5E35]">
            Los XV de Isabella
          </p>
          <p
            className="mt-1 text-2xl font-bold leading-tight text-[#193B32]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Isabella Restrepo
          </p>
          <p className="mt-1 text-xs text-[#68574A]">14 de Febrero · Palacio Esmeralda</p>
        </div>
      </div>

      {/* Velo de apertura */}
      <div
        ref={veilRef}
        className="absolute inset-0 z-10 flex items-center justify-center bg-[#0F231E]"
      >
        <div
          ref={sealRef}
          className="flex flex-col items-center rounded-full border border-[#D4AF37]/70 bg-[#193B32] px-6 py-4 text-center shadow-[0_0_40px_rgba(212,175,55,0.28)]"
        >
          <span
            className="text-xl font-bold tracking-[0.28em] text-[#F5DFAA]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            XV · I
          </span>
          <span className="mt-0.5 text-[9px] uppercase tracking-[0.25em] text-[#D4AF37]">
            Abriendo Invitación
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Tarjeta contenedora del laboratorio con controles por módulo
 */
export function LabEffectCard({
  index,
  title,
  subtitle,
  localPreset,
  onChangePreset,
  onReplay,
  children,
}: {
  index: number;
  title: string;
  subtitle: string;
  localPreset: LabIntensityPreset;
  onChangePreset: (p: LabIntensityPreset) => void;
  onReplay: () => void;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col justify-between rounded-3xl border border-[#B99A65]/35 bg-[#FFFDFA] p-4 shadow-sm sm:p-5">
      <div>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#7A5E35]">
              Efecto {String(index).padStart(2, '0')}
            </span>
            <h3
              className="text-lg font-bold text-[#193B32] sm:text-xl"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              {title}
            </h3>
            <p className="text-xs text-[#68574A]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onReplay}
            className="shrink-0 rounded-full border border-[#B99A65]/55 bg-[#FAF7F2] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#193B32] transition hover:bg-[#EDE2D2]"
          >
            ↻ Repetir
          </button>
        </div>

        {children}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#B99A65]/20 pt-3">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#68574A]">
          Nivel:
        </span>
        <div className="flex gap-1.5">
          {(
            [
              { id: 'subtle', label: 'Sutil' },
              { id: 'elegant', label: 'Elegante' },
              { id: 'cinematic', label: 'Cinematográfico' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangePreset(opt.id)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                localPreset === opt.id
                  ? 'bg-[#193B32] text-[#FAF7F2]'
                  : 'border border-[#B99A65]/35 bg-[#FAF7F2] text-[#68574A] hover:border-[#876637]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
