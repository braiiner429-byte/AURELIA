import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { OpeningRuntimeContext } from './OpeningShell';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [197, 165, 114];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/* ============================================================================
   01 — LIQUID LUXURY (Onda líquida especular en Canvas 2D revelando portada)
   ============================================================================ */
export function LiquidLuxuryScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const monogramRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const c = canvas.getContext('2d');
    if (!c) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const [ar, ag, ab] = hexToRgb(ctx.accent);
    const [sr, sg, sb] = hexToRgb(ctx.secondary);
    let raf = 0;
    const startTime = performance.now();
    let animStart: number | null = null;

    const draw = (now: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, vw, vh);

      const elapsedIdle = (now - startTime) * 0.001;
      if (ctx.phase === 'animating' && animStart === null) {
        animStart = now;
      }
      const prog = animStart !== null ? Math.min(1, (now - animStart) / ctx.durationMs) : 0;

      // Superficie líquida base con ondas metálicas suaves
      const bgAlpha = Math.max(0, 1 - Math.max(0, (prog - 0.35) / 0.65));
      c.save();
      c.globalAlpha = bgAlpha;
      c.fillStyle = ctx.bg;
      c.fillRect(0, 0, vw, vh);

      // Anillos especulares líquidos expansivos
      const maxR = Math.hypot(vw, vh) * 0.72;
      const cx = vw / 2;
      const cy = vh / 2;

      for (let i = 0; i < 4; i++) {
        const waveR =
          ctx.phase === 'animating'
            ? prog * maxR * (1 + i * 0.14)
            : 95 + i * 58 + Math.sin(elapsedIdle * 1.4 + i) * 14;
        const grad = c.createRadialGradient(cx, cy, Math.max(1, waveR - 42), cx, cy, waveR + 42);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.45, `rgba(${ar}, ${ag}, ${ab}, ${ctx.phase === 'animating' ? 0.34 : 0.16})`);
        grad.addColorStop(0.55, `rgba(${sr}, ${sg}, ${sb}, ${ctx.phase === 'animating' ? 0.42 : 0.18})`);
        grad.addColorStop(1, 'transparent');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(cx, cy, waveR + 42, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      if (monogramRef.current && ctx.phase === 'animating') {
        const fade = Math.max(0, 1 - prog * 1.65);
        monogramRef.current.style.opacity = String(fade);
        monogramRef.current.style.transform = `scale(${(1 + prog * 0.12).toFixed(3)})`;
      }

      if (ctx.phase === 'animating' && prog >= 1) {
        ctx.finish();
        return;
      }
      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, [ctx.phase, ctx.durationMs, ctx.bg, ctx.accent, ctx.secondary, ctx.finish]);

  return (
    <div ref={rootRef} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div ref={monogramRef} className="relative z-20 px-6 text-center will-change-transform">
        <p className="text-[10px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
          {ctx.title}
        </p>
        <div
          className="mt-2 font-serif text-6xl font-light tracking-[0.14em] sm:text-7xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.monogram}
        </div>
        <p className="mt-2 text-xs tracking-[0.22em] uppercase opacity-75">{ctx.honorees}</p>
      </div>
    </div>
  );
}

/* ============================================================================
   03 — CRYSTAL REFRACTION (Planos ópticos translúcidos con refracción perlada)
   ============================================================================ */
export function CrystalRefractionScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const paneLeftRef = useRef<HTMLDivElement | null>(null);
  const paneCenterRef = useRef<HTMLDivElement | null>(null);
  const paneRightRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      tl.to(paneLeftRef.current, { xPercent: -108, opacity: 0.2, duration: dur * 0.68, ease: 'power3.inOut' }, 0)
        .to(paneRightRef.current, { xPercent: 108, opacity: 0.2, duration: dur * 0.68, ease: 'power3.inOut' }, 0)
        .to(paneCenterRef.current, { scale: 1.12, opacity: 0, duration: dur * 0.62, ease: 'power2.inOut' }, dur * 0.08)
        .to(textRef.current, { y: -14, opacity: 0, duration: dur * 0.45 }, dur * 0.16)
        .to(rootRef.current, { opacity: 0, duration: dur * 0.3, ease: 'power2.out' }, dur * 0.7);
    }, rootRef);
    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div ref={rootRef} className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ backgroundColor: ctx.bg }}>
      {ctx.heroUrl && (
        <img src={ctx.heroUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40" />
      )}

      {/* Tres planos prismáticos translúcidos */}
      <div className="pointer-events-none absolute inset-0 grid grid-cols-3">
        <div
          ref={paneLeftRef}
          className="h-full border-r backdrop-blur-md"
          style={{
            borderColor: `${ctx.accent}45`,
            background: `linear-gradient(135deg, ${ctx.bg}E0 0%, ${ctx.secondary}66 52%, ${ctx.bg}CC 100%)`,
          }}
        />
        <div
          ref={paneCenterRef}
          className="h-full border-r backdrop-blur-lg"
          style={{
            borderColor: `${ctx.accent}55`,
            background: `linear-gradient(160deg, rgba(255,255,255,0.22) 0%, ${ctx.bg}D4 50%, ${ctx.accent}26 100%)`,
          }}
        />
        <div
          ref={paneRightRef}
          className="h-full backdrop-blur-md"
          style={{
            background: `linear-gradient(225deg, ${ctx.bg}E0 0%, ${ctx.secondary}66 48%, ${ctx.bg}CC 100%)`,
          }}
        />
      </div>

      <div ref={textRef} className="relative z-20 px-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
          {ctx.monogram}
        </p>
        <h2
          className="mt-2 font-serif text-4xl font-light sm:text-6xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.honorees}
        </h2>
      </div>
    </div>
  );
}

/* ============================================================================
   04 — SILK MOTION (Seda procedural iluminada en Canvas 2D)
   ============================================================================ */
export function SilkMotionScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const c = canvas.getContext('2d');
    if (!c) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const [ar, ag, ab] = hexToRgb(ctx.accent);
    const [sr, sg, sb] = hexToRgb(ctx.secondary);
    let raf = 0;
    const startTime = performance.now();
    let animStart: number | null = null;

    const draw = (now: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, vw, vh);

      const t = (now - startTime) * 0.0012;
      if (ctx.phase === 'animating' && animStart === null) {
        animStart = now;
      }
      const prog = animStart !== null ? Math.min(1, (now - animStart) / ctx.durationMs) : 0;

      const veilAlpha = Math.max(0, 1 - Math.max(0, (prog - 0.35) / 0.65));
      c.save();
      c.globalAlpha = veilAlpha;
      c.fillStyle = ctx.bg;
      c.fillRect(0, 0, vw, vh);

      // Ondas de seda iluminadas que se desplazan suavemente hacia arriba y afuera
      const lift = prog * vh * 0.85;
      for (let band = 0; band < 5; band++) {
        c.beginPath();
        const baseY = vh * (0.2 + band * 0.16) - lift * (0.7 + band * 0.12);
        c.moveTo(0, baseY);
        for (let x = 0; x <= vw + 40; x += 40) {
          const wave = Math.sin(x * 0.0055 + t + band * 0.9) * (24 + prog * 36);
          c.lineTo(x, baseY + wave);
        }
        c.lineTo(vw, vh);
        c.lineTo(0, vh);
        c.closePath();
        const g = c.createLinearGradient(0, baseY - 40, vw, baseY + 120);
        g.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.28)`);
        g.addColorStop(0.5, `rgba(${ar}, ${ag}, ${ab}, 0.22)`);
        g.addColorStop(1, 'rgba(255, 250, 240, 0.12)');
        c.fillStyle = g;
        c.fill();
      }
      c.restore();

      if (textRef.current && ctx.phase === 'animating') {
        const fade = Math.max(0, 1 - prog * 1.7);
        textRef.current.style.opacity = String(fade);
        textRef.current.style.transform = `translate3d(0, ${(-prog * 28).toFixed(1)}px, 0)`;
      }

      if (ctx.phase === 'animating' && prog >= 1) {
        ctx.finish();
        return;
      }
      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, [ctx.phase, ctx.durationMs, ctx.bg, ctx.accent, ctx.secondary, ctx.finish]);

  return (
    <div ref={rootRef} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div ref={textRef} className="relative z-20 px-6 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
          {ctx.title}
        </p>
        <h2
          className="mt-2 font-serif text-5xl font-light sm:text-6xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.honorees}
        </h2>
      </div>
    </div>
  );
}
