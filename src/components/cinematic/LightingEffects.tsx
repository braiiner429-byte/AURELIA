import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useMotionPreferences, useViewportVisibility } from './MotionContext';

/**
 * 1. GoldenDust: Partículas doradas flotantes en Canvas ligero.
 * Se pausa automáticamente cuando sale del viewport o cuando reducedMotion está activo.
 */
export function GoldenDust({
  density = 24,
  color = '185, 154, 97',
  className = '',
}: {
  density?: number;
  color?: string;
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref: containerRef, isVisible } = useViewportVisibility<HTMLDivElement>({
    once: false,
    threshold: 0.05,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (reducedMotion || !isVisible) return;
    const canvas = canvasRef.current;
    const parent = containerRef.current;
    if (!canvas || !parent) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles = Array.from({ length: density }, () => ({
      x: Math.random() * parent.clientWidth,
      y: Math.random() * parent.clientHeight,
      r: 0.8 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.15 - Math.random() * 0.35,
      alpha: 0.2 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    const render = () => {
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.02;

        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const twinkle = p.alpha * (0.65 + 0.35 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${twinkle.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, isVisible, density, color, containerRef]);

  if (reducedMotion) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}

/**
 * 2. GoldenBokeh: Luces cálidas desenfocadas flotando suavemente.
 */
export function GoldenBokeh({
  count = 6,
  tone = 'champagne',
  className = '',
}: {
  count?: number;
  tone?: 'champagne' | 'emerald' | 'warm';
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({ once: false });

  const colorMap = {
    champagne: 'rgba(185, 154, 97, 0.22)',
    emerald: 'rgba(35, 80, 68, 0.25)',
    warm: 'rgba(250, 240, 215, 0.28)',
  };

  const orbs = Array.from({ length: count }, (_, i) => ({
    left: `${(i * 19 + 8) % 90}%`,
    top: `${(i * 27 + 12) % 85}%`,
    size: 90 + (i % 3) * 55,
    delay: `${i * 1.1}s`,
    duration: `${10 + (i % 4) * 3}s`,
  }));

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {orbs.map((orb, idx) => (
        <span
          key={idx}
          className="absolute rounded-full blur-2xl"
          style={{
            left: orb.left,
            top: orb.top,
            width: orb.size,
            height: orb.size,
            background: `radial-gradient(circle, ${colorMap[tone]} 0%, transparent 70%)`,
            animation:
              !reducedMotion && isVisible
                ? `aureviaBokehFloat ${orb.duration} ease-in-out ${orb.delay} infinite alternate`
                : 'none',
          }}
        />
      ))}
    </div>
  );
}

/**
 * 3. CrystalLight: Reflejos sutiles similares al agua cristalina.
 */
export function CrystalLight({ className = '' }: { className?: string }) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({ once: false });

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden opacity-40 ${className}`}
    >
      <div
        className="absolute -inset-1/2"
        style={{
          background:
            'radial-gradient(ellipse at 30% 40%, rgba(255,255,255,0.22), transparent 55%), radial-gradient(ellipse at 70% 60%, rgba(185,154,97,0.16), transparent 50%)',
          animation:
            !reducedMotion && isVisible
              ? 'aureviaCrystalDrift 16s ease-in-out infinite alternate'
              : 'none',
        }}
      />
    </div>
  );
}

/**
 * 4. SilkMotion: Ondas delicadas de seda en movimiento orgánico.
 */
export function SilkMotion({
  tone = 'ivory',
  className = '',
}: {
  tone?: 'ivory' | 'emerald' | 'dark';
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({ once: false });

  const gradients = {
    ivory: 'linear-gradient(125deg, rgba(237,229,216,0.45) 0%, rgba(250,248,243,0.1) 50%, rgba(185,154,97,0.12) 100%)',
    emerald: 'linear-gradient(125deg, rgba(25,59,50,0.45) 0%, rgba(15,37,31,0.15) 50%, rgba(185,154,97,0.16) 100%)',
    dark: 'linear-gradient(125deg, rgba(32,35,32,0.5) 0%, rgba(12,14,18,0.2) 50%, rgba(185,154,97,0.14) 100%)',
  };

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute -inset-[25%]"
        style={{
          background: gradients[tone],
          animation:
            !reducedMotion && isVisible
              ? 'aureviaSilkWave 18s ease-in-out infinite alternate'
              : 'none',
        }}
      />
    </div>
  );
}

/**
 * 5. MetallicShine: Reflejo metálico dorado diagonal sutil sobre tarjetas o contenedores.
 */
export function MetallicShine({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {children}
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#B99A61]/15 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
        />
      )}
    </div>
  );
}

/**
 * 6. AmbientGlow: Iluminación ambiental cálida de fondo.
 */
export function AmbientGlow({
  color = 'rgba(185, 154, 97, 0.22)',
  position = 'top',
  className = '',
}: {
  color?: string;
  position?: 'top' | 'center' | 'bottom';
  className?: string;
}) {
  const posStyles: Record<string, CSSProperties> = {
    top: { background: `radial-gradient(ellipse at 50% 0%, ${color} 0%, transparent 65%)` },
    center: { background: `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 60%)` },
    bottom: { background: `radial-gradient(ellipse at 50% 100%, ${color} 0%, transparent 65%)` },
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
      style={posStyles[position]}
    />
  );
}

/**
 * 7. PetalFlow: Pétalos blancos suaves flotando (ideal para Boda Romantic Cinema).
 */
export function PetalFlow({
  count = 12,
  className = '',
}: {
  count?: number;
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({ once: false });

  if (reducedMotion) return null;

  const petals = Array.from({ length: count }, (_, i) => ({
    left: `${(i * 8.5 + 4) % 94}%`,
    delay: `${(i * 0.9) % 7}s`,
    duration: `${10 + (i % 5) * 2.5}s`,
    size: 10 + (i % 3) * 4,
  }));

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {petals.map((p, idx) => (
        <span
          key={idx}
          className="absolute -top-6 rounded-full bg-white/75 shadow-sm"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 0.65,
            borderRadius: '70% 30% 60% 40% / 50% 60% 40% 50%',
            animation: isVisible
              ? `aureviaPetalFall ${p.duration} linear ${p.delay} infinite`
              : 'none',
          }}
        />
      ))}
    </div>
  );
}

/**
 * 8. CinematicLight: Haces suaves de luz diagonal cinematográfica.
 */
export function CinematicLight({
  intensity = 'soft',
  className = '',
}: {
  intensity?: 'soft' | 'medium';
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({ once: false });
  const alpha = intensity === 'medium' ? '0.18' : '0.10';

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute -top-1/2 left-1/4 h-[200%] w-1/2 -rotate-12 blur-3xl"
        style={{
          background: `linear-gradient(90deg, transparent 0%, rgba(185, 154, 97, ${alpha}) 50%, transparent 100%)`,
          animation:
            !reducedMotion && isVisible
              ? 'aureviaLightSweep 14s ease-in-out infinite alternate'
              : 'none',
        }}
      />
    </div>
  );
}

/**
 * 9. SoftParallax: Profundidad mediante movimiento sutil entre capas al desplazarse.
 */
export function SoftParallax({
  speed = 0.08,
  children,
  className = '',
}: {
  speed?: number;
  children: ReactNode;
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const update = () => {
      const container = containerRef.current;
      const inner = innerRef.current;
      if (!container || !inner) return;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom < 0 || rect.top > vh) return;
      const centerOffset = rect.top + rect.height / 2 - vh / 2;
      const offset = Math.max(-48, Math.min(48, -centerOffset * speed));
      inner.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        update();
        rafId = 0;
      });
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, speed]);

  return (
    <div ref={containerRef} className={className}>
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}
