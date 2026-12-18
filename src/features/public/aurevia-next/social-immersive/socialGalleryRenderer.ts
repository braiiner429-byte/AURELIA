export interface OrbitalPaletteStop {
  at: number;
  bg: readonly [number, number, number];
  glow: readonly [number, number, number];
  glowAlpha: number;
  stroke: readonly [number, number, number];
  strokeAlpha: number;
  dust: readonly [number, number, number];
  dustAlpha: number;
}

/**
 * Curva cromática progresiva de los 5 momentos:
 * M1 (#FAF7F2 Marfil) -> M2 (#EDE2D2 Champagne) -> M3 (#FFFDFA Blanco perla)
 * -> M4 (#080808 Negro cinematográfico con luz cálida de salón) -> M5 (#FAF7F2 / #EDE2D2 retorno luminoso).
 */
const PALETTE_STOPS: readonly OrbitalPaletteStop[] = [
  {
    at: 0.0,
    bg: [250, 247, 242], // #FAF7F2
    glow: [237, 226, 210], // #EDE2D2
    glowAlpha: 0.55,
    stroke: [135, 102, 55], // #876637
    strokeAlpha: 0.22,
    dust: [185, 154, 101], // #B99A65
    dustAlpha: 0.22,
  },
  {
    at: 0.16,
    bg: [250, 247, 242],
    glow: [237, 226, 210],
    glowAlpha: 0.55,
    stroke: [135, 102, 55],
    strokeAlpha: 0.22,
    dust: [185, 154, 101],
    dustAlpha: 0.22,
  },
  {
    at: 0.24,
    bg: [237, 226, 210], // #EDE2D2
    glow: [217, 200, 179], // #D9C8B3
    glowAlpha: 0.5,
    stroke: [135, 102, 55],
    strokeAlpha: 0.26,
    dust: [135, 102, 55],
    dustAlpha: 0.2,
  },
  {
    at: 0.36,
    bg: [237, 226, 210],
    glow: [217, 200, 179],
    glowAlpha: 0.5,
    stroke: [135, 102, 55],
    strokeAlpha: 0.26,
    dust: [135, 102, 55],
    dustAlpha: 0.2,
  },
  {
    at: 0.44,
    bg: [255, 253, 250], // #FFFDFA
    glow: [237, 226, 210], // #EDE2D2
    glowAlpha: 0.52,
    stroke: [185, 154, 101], // #B99A65
    strokeAlpha: 0.28,
    dust: [185, 154, 101],
    dustAlpha: 0.22,
  },
  {
    at: 0.56,
    bg: [255, 253, 250],
    glow: [237, 226, 210],
    glowAlpha: 0.52,
    stroke: [185, 154, 101],
    strokeAlpha: 0.28,
    dust: [185, 154, 101],
    dustAlpha: 0.22,
  },
  {
    at: 0.63,
    bg: [8, 8, 8], // #080808 — Aurevia Live
    glow: [185, 154, 101], // #B99A65 cálido de proyección
    glowAlpha: 0.26,
    stroke: [215, 189, 145], // #D7BD91
    strokeAlpha: 0.26,
    dust: [237, 226, 210],
    dustAlpha: 0.24,
  },
  {
    at: 0.78,
    bg: [8, 8, 8],
    glow: [185, 154, 101],
    glowAlpha: 0.26,
    stroke: [215, 189, 145],
    strokeAlpha: 0.26,
    dust: [237, 226, 210],
    dustAlpha: 0.24,
  },
  {
    at: 0.85,
    bg: [250, 247, 242], // Retorno luminoso #FAF7F2 + halo #EDE2D2
    glow: [237, 226, 210],
    glowAlpha: 0.65,
    stroke: [135, 102, 55],
    strokeAlpha: 0.2,
    dust: [185, 154, 101],
    dustAlpha: 0.2,
  },
  {
    at: 1.0,
    bg: [250, 247, 242],
    glow: [237, 226, 210],
    glowAlpha: 0.68,
    stroke: [135, 102, 55],
    strokeAlpha: 0.2,
    dust: [185, 154, 101],
    dustAlpha: 0.2,
  },
];

interface OrbitalNode {
  x: number;
  y: number;
  z: number;
}

const ORBITAL_NODES_DESKTOP: readonly OrbitalNode[] = [
  { x: 240, y: -10, z: 0 },
  { x: 310, y: 24, z: -560 },
  { x: 225, y: -22, z: -1120 },
  { x: 0, y: 36, z: -1720 },
  { x: 250, y: 8, z: -2320 },
];

const ORBITAL_NODES_MOBILE: readonly OrbitalNode[] = [
  { x: 0, y: 68, z: 0 },
  { x: 22, y: 74, z: -520 },
  { x: -18, y: 66, z: -1040 },
  { x: 0, y: 58, z: -1580 },
  { x: 0, y: 64, z: -2120 },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function samplePalette(p: number) {
  const clamped = clamp(p, 0, 1);
  let i = 0;
  while (i < PALETTE_STOPS.length - 2 && clamped > PALETTE_STOPS[i + 1].at) {
    i++;
  }
  const a = PALETTE_STOPS[i];
  const b = PALETTE_STOPS[i + 1];
  const span = Math.max(0.0001, b.at - a.at);
  const t = smoothstep((clamped - a.at) / span);

  return {
    bgR: Math.round(lerp(a.bg[0], b.bg[0], t)),
    bgG: Math.round(lerp(a.bg[1], b.bg[1], t)),
    bgB: Math.round(lerp(a.bg[2], b.bg[2], t)),
    glowR: Math.round(lerp(a.glow[0], b.glow[0], t)),
    glowG: Math.round(lerp(a.glow[1], b.glow[1], t)),
    glowB: Math.round(lerp(a.glow[2], b.glow[2], t)),
    glowAlpha: lerp(a.glowAlpha, b.glowAlpha, t),
    strokeR: Math.round(lerp(a.stroke[0], b.stroke[0], t)),
    strokeG: Math.round(lerp(a.stroke[1], b.stroke[1], t)),
    strokeB: Math.round(lerp(a.stroke[2], b.stroke[2], t)),
    strokeAlpha: lerp(a.strokeAlpha, b.strokeAlpha, t),
    dustR: Math.round(lerp(a.dust[0], b.dust[0], t)),
    dustG: Math.round(lerp(a.dust[1], b.dust[1], t)),
    dustB: Math.round(lerp(a.dust[2], b.dust[2], t)),
    dustAlpha: lerp(a.dustAlpha, b.dustAlpha, t),
  };
}

/**
 * Motor espacial y cromático inspirado en Deriva para Aurevia Social:
 * - Interpolación continua de color entre la paleta Luxury Light Editorial y el modo sala Aurevia Live.
 * - Trayectoria orbital punteada en perspectiva 3D y anillos concéntricos respirando en la zona visual,
 *   dejando completamente limpia la zona de lectura tipográfica.
 */
export function createDerivaSocialEngine(canvas: HTMLCanvasElement) {
  const rawCtx = canvas.getContext('2d', { alpha: false });
  if (!rawCtx) return null;
  const ctx: CanvasRenderingContext2D = rawCtx;

  const dust = Array.from({ length: 44 }, (_, i) => ({
    x: ((i * 67 + 13) % 100) / 100,
    y: ((i * 43 + 29) % 100) / 100,
    r: (i % 3) * 0.55 + 0.75,
    weight: 0.45 + (i % 4) * 0.18,
  }));

  let width = 0;
  let height = 0;
  let dpr = 1;
  let progress = 0;
  let targetProgress = 0;
  let cursorX = 0;
  let cursorY = 0;
  let smoothCursorX = 0;
  let smoothCursorY = 0;
  let timeSec = 0;
  let lastFrameMs = performance.now();
  let rafId = 0;
  let active = true;
  let reducedMotion = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  function sampleNodeCurve(p: number, isMobile: boolean): OrbitalNode {
    const nodes = isMobile ? ORBITAL_NODES_MOBILE : ORBITAL_NODES_DESKTOP;
    const clamped = clamp(p, 0, 1);
    const scaled = clamped * (nodes.length - 1);
    const idx = Math.min(nodes.length - 2, Math.floor(scaled));
    const t = smoothstep(scaled - idx);
    const a = nodes[idx];
    const b = nodes[idx + 1];
    return {
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      z: lerp(a.z, b.z, t),
    };
  }

  function renderFrame(now: number) {
    rafId = 0;
    if (!active) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    if (!reducedMotion) {
      timeSec += dt;
    }

    progress = lerp(progress, targetProgress, reducedMotion ? 1 : 0.18);
    smoothCursorX = lerp(smoothCursorX, cursorX, 0.08);
    smoothCursorY = lerp(smoothCursorY, cursorY, 0.08);

    if (width <= 0 || height <= 0) {
      resize();
    }
    if (width <= 0 || height <= 0) {
      rafId = requestAnimationFrame(renderFrame);
      return;
    }

    const isMobile = width < 1024;
    const nodes = isMobile ? ORBITAL_NODES_MOBILE : ORBITAL_NODES_DESKTOP;
    const fov = isMobile ? 620 : 860;
    const pal = samplePalette(progress);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Base cromática progresiva
    ctx.fillStyle = `rgb(${pal.bgR}, ${pal.bgG}, ${pal.bgB})`;
    ctx.fillRect(0, 0, width, height);

    // 2. Halo cálido focalizado en el escenario visual (centrado en Momento 04 Live, lateral en escritorio para M1-M3/M5)
    const liveWeight =
      progress > 0.58 && progress < 0.83
        ? smoothstep((progress - 0.58) / 0.06) * (1 - smoothstep((progress - 0.78) / 0.05))
        : 0;
    const glowX = isMobile ? width * 0.5 : lerp(width * 0.69, width * 0.5, liveWeight);
    const glowY = isMobile ? lerp(height * 0.58, height * 0.54, liveWeight) : height * 0.52;
    const glowRadius = Math.max(width, height) * (isMobile ? 0.68 : 0.56);

    const radial = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
    radial.addColorStop(0, `rgba(${pal.glowR}, ${pal.glowG}, ${pal.glowB}, ${pal.glowAlpha})`);
    radial.addColorStop(
      0.52,
      `rgba(${pal.glowR}, ${pal.glowG}, ${pal.glowB}, ${pal.glowAlpha * 0.34})`,
    );
    radial.addColorStop(1, `rgba(${pal.bgR}, ${pal.bgG}, ${pal.bgB}, 0)`);
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);

    // 3. Partículas editoriales sutiles con parallax suave
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      const sx = ((d.x * width - smoothCursorX * (14 * d.weight)) % width + width) % width;
      const sy = ((d.y * height - smoothCursorY * (10 * d.weight)) % height + height) % height;
      ctx.fillStyle = `rgba(${pal.dustR}, ${pal.dustG}, ${pal.dustB}, ${pal.dustAlpha * d.weight})`;
      ctx.beginPath();
      ctx.arc(sx, sy, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Cámara orbital + trayectoria curva punteada en 3D
    const camAnchor = sampleNodeCurve(progress, isMobile);
    const camX = camAnchor.x * 0.35 + smoothCursorX * (isMobile ? 0 : 34);
    const camY = camAnchor.y * 0.35 + smoothCursorY * (isMobile ? 0 : 22);
    const camZ = camAnchor.z + (isMobile ? 480 : 560);

    ctx.save();
    ctx.strokeStyle = `rgba(${pal.strokeR}, ${pal.strokeG}, ${pal.strokeB}, ${pal.strokeAlpha})`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    let started = false;
    const steps = 54;
    for (let i = 0; i <= steps; i++) {
      const pt = sampleNodeCurve(i / steps, isMobile);
      const relZ = camZ - pt.z;
      if (relZ < 70) continue;
      const persp = fov / relZ;
      const px = width * 0.5 + (pt.x - camX) * persp;
      const py = height * 0.5 + (pt.y - camY) * persp;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();

    // 5. Anillos orbitales concéntricos alrededor de cada nodo espacial (sin fotografías residuales en canvas)
    for (let idx = 0; idx < nodes.length; idx++) {
      const n = nodes[idx];
      const relZ = camZ - n.z;
      if (relZ < 100 || relZ > 1950) continue;

      const persp = fov / relZ;
      const px = width * 0.5 + (n.x - camX) * persp;
      const py = height * 0.5 + (n.y - camY) * persp;
      const distFade = clamp(1 - Math.abs(relZ - 540) / 1150, 0.12, 1);
      const pulse = reducedMotion ? 1 : 1 + Math.sin(timeSec * 1.15 + idx * 1.1) * 0.024;
      const baseR = (isMobile ? 155 : 235) * persp * pulse;

      ctx.save();
      ctx.strokeStyle = `rgba(${pal.strokeR}, ${pal.strokeG}, ${pal.strokeB}, ${
        pal.strokeAlpha * 1.15 * distFade
      })`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, baseR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${pal.strokeR}, ${pal.strokeG}, ${pal.strokeB}, ${
        pal.strokeAlpha * 0.58 * distFade
      })`;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.arc(px, py, baseR * 1.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    if (active && (!reducedMotion || Math.abs(progress - targetProgress) > 0.0015)) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function schedule() {
    if (!active || rafId) return;
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(renderFrame);
  }

  resize();
  schedule();

  return {
    setProgress(p: number) {
      targetProgress = clamp(p, 0, 1);
      schedule();
    },
    setCursor(nx: number, ny: number) {
      cursorX = clamp(nx, -0.5, 0.5);
      cursorY = clamp(ny, -0.5, 0.5);
      schedule();
    },
    clearPointer() {
      cursorX = 0;
      cursorY = 0;
      schedule();
    },
    setActive(nextActive: boolean) {
      active = nextActive;
      if (!active && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (active) {
        schedule();
      }
    },
    setReducedMotion(rm: boolean) {
      reducedMotion = rm;
      schedule();
    },
    resize() {
      resize();
      schedule();
    },
    destroy() {
      active = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
  };
}
