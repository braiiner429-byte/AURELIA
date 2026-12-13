import { useEffect, useRef } from 'react';

export function MosaicParticles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const scene = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !scene || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let frame = 0;
    let width = 0;
    let height = 0;
    let previous = 0;
    let time = 0;
    let steer = 0;
    let drift = 0;
    let touchTime = -10;
    let touchX = 0;
    let touchY = 0;
    const motes = Array.from({ length: 360 }, (_, i) => ({
      side: i % 2 ? 1 : -1,
      phase: Math.random(),
      spread: Math.random() - 0.5,
      size: 0.55 + Math.random() ** 3 * 1.55,
    }));

    function draw(now: number) {
      if (!ctx) return;
      time += previous ? Math.min(0.05, (now - previous) / 1000) : 0;
      previous = now;
      drift += (steer - drift) * 0.055;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffe1a6';
      const count = width < 650 ? 180 : motes.length;
      for (let i = 0; i < count; i++) {
        const { side, phase, spread, size } = motes[i];
        const p = (phase + time * 0.065) % 1;
        const angle = p * 7.2 + side * 0.42;
        const radius = (1 - p) ** 1.35;
        const cx = side === 1 ? 0.5 : 0.32;
        const cy = side === 1 ? 0.38 : 0.66;
        let x = width * (cx + side * Math.cos(angle) * (0.62 * radius + 0.027) + spread * 0.045 * radius);
        let y = height * (cy + Math.sin(angle) * (0.30 * radius + 0.018) + spread * 0.06 * radius + drift * 0.035);
        const age = time - touchTime;
        if (age < 1) {
          const dx = x - touchX;
          const dy = y - touchY;
          const distance = Math.hypot(dx, dy) || 1;
          const wave = 18 * (1 - age) * Math.exp(-((distance - age * 220) ** 2) / 1300);
          x += dx / distance * wave;
          y += dy / distance * wave;
        }
        const textBand = Math.abs(y / height - 0.53) < 0.085 && Math.abs(x / width - 0.5) < 0.35;
        ctx.globalAlpha = Math.sin(Math.PI * p) ** 0.55 * (textBand ? 0.18 : 0.85);
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    }

    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(draw);
      else ctx?.clearRect(0, 0, width, height);
    }
    function resize() {
      if (!canvas || !scene || !ctx) return;
      width = scene.clientWidth;
      height = scene.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'mouse' && scene)
        steer = (event.clientY - scene.getBoundingClientRect().top) / height * 2 - 1;
    }
    function leave() { steer = 0; }
    function pulse(event: PointerEvent) {
      if (!scene) return;
      const bounds = scene.getBoundingClientRect();
      touchX = event.clientX - bounds.left;
      touchY = event.clientY - bounds.top;
      touchTime = time;
    }
    const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const dimensions = new ResizeObserver(resize);
    resize();
    viewport.observe(canvas);
    dimensions.observe(scene);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerleave', leave);
    scene.addEventListener('pointerdown', pulse, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      viewport.disconnect();
      dimensions.disconnect();
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      scene.removeEventListener('pointermove', move);
      scene.removeEventListener('pointerleave', leave);
      scene.removeEventListener('pointerdown', pulse);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full" />;
}
