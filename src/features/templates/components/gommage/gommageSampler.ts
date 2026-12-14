export interface GommageParticle {
  /** Posición normalizada [0..1] sobre el lienzo del glifo */
  nx: number;
  ny: number;
  /** Umbral de disolución [0..1] sincronizado con el ruido del glifo */
  threshold: number;
  size: number;
  depth: number;
  /** 0 = polvo luminoso, 1 = fragmento metálico, 2 = pétalo estilizado */
  kind: 0 | 1 | 2;
  phase: number;
  speed: number;
  vx: number;
  vy: number;
}

export interface GommageSampleResult {
  canvas: HTMLCanvasElement;
  noiseGrid: Float32Array;
  gridW: number;
  gridH: number;
  particles: GommageParticle[];
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x: number, y: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    value += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  fontFamily: string,
  fillStyle: string,
) {
  const clean = text.trim() || 'A';
  const maxLines = clean.length > 14 ? 2 : 1;
  let fontSize = clean.length <= 5 ? Math.min(width * 0.24, 190) : Math.min(width * 0.14, 112);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fillStyle;

  const splitIntoLines = (size: number): string[] => {
    ctx.font = `500 ${size}px "${fontFamily}", "Cormorant Garamond", Georgia, serif`;
    if (maxLines === 1 || ctx.measureText(clean).width <= width * 0.84) {
      return [clean];
    }
    const words = clean.split(/\s+/);
    if (words.length <= 1) return [clean];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  };

  let lines = splitIntoLines(fontSize);
  while (
    fontSize > 28 &&
    lines.some((line) => {
      ctx.font = `500 ${fontSize}px "${fontFamily}", "Cormorant Garamond", Georgia, serif`;
      return ctx.measureText(line).width > width * 0.86;
    })
  ) {
    fontSize -= 4;
    lines = splitIntoLines(fontSize);
  }

  ctx.font = `500 ${fontSize}px "${fontFamily}", "Cormorant Garamond", Georgia, serif`;
  const lineHeight = fontSize * 1.12;
  const startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, startY + idx * lineHeight);
  });
}

async function loadImageSafe(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function sampleGlyphOrLogo(params: {
  text: string;
  fontFamily: string;
  color: string;
  accentColor: string;
  logoUrl?: string;
  allowPetals: boolean;
  maxParticles: number;
  width?: number;
  height?: number;
}): Promise<GommageSampleResult> {
  const width = params.width ?? 760;
  const height = params.height ?? 340;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const gridW = 190;
  const gridH = 85;
  const noiseGrid = new Float32Array(gridW * gridH);
  for (let gy = 0; gy < gridH; gy++) {
    for (let gx = 0; gx < gridW; gx++) {
      const nx = gx / gridW;
      const ny = gy / gridH;
      // Combinación de ruido procedural + deriva orgánica diagonal
      const n = fbm2D(nx * 6.5 + 1.3, ny * 3.8 + 0.7);
      const directional = nx * 0.36 + (1 - ny) * 0.14;
      noiseGrid[gy * gridW + gx] = Math.min(0.98, Math.max(0.02, n * 0.68 + directional));
    }
  }

  if (!ctx) {
    return { canvas, noiseGrid, gridW, gridH, particles: [] };
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => window.setTimeout(r, 450)),
      ]);
    } catch {
      // noop
    }
  }

  let drewLogo = false;
  if (params.logoUrl) {
    const img = await loadImageSafe(params.logoUrl);
    if (img && img.naturalWidth > 0) {
      const ratio = Math.min((width * 0.62) / img.naturalWidth, (height * 0.72) / img.naturalHeight);
      const dw = img.naturalWidth * ratio;
      const dh = img.naturalHeight * ratio;
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
      drewLogo = true;
    }
  }

  if (!drewLogo) {
    // Sutil gradiente metálico con el color del evento
    const grad = ctx.createLinearGradient(width * 0.15, 0, width * 0.85, height);
    grad.addColorStop(0, params.color);
    grad.addColorStop(0.52, params.accentColor);
    grad.addColorStop(1, params.color);
    drawWrappedText(ctx, params.text, width, height, params.fontFamily, grad as unknown as string);
  }

  const imgData = ctx.getImageData(0, 0, width, height).data;
  const candidates: Array<{ nx: number; ny: number; threshold: number }> = [];
  const step = 3;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = imgData[(y * width + x) * 4 + 3];
      if (alpha > 45) {
        const nx = x / width;
        const ny = y / height;
        const gx = Math.min(gridW - 1, Math.floor(nx * gridW));
        const gy = Math.min(gridH - 1, Math.floor(ny * gridH));
        candidates.push({
          nx,
          ny,
          threshold: noiseGrid[gy * gridW + gx],
        });
      }
    }
  }

  // Submuestreo uniforme para respetar el presupuesto móvil/escritorio
  const particles: GommageParticle[] = [];
  if (candidates.length > 0) {
    const stride = Math.max(1, candidates.length / params.maxParticles);
    for (let i = 0; i < candidates.length && particles.length < params.maxParticles; i += stride) {
      const c = candidates[Math.floor(i)];
      const r1 = hash2D(c.nx * 97, c.ny * 53);
      const r2 = hash2D(c.nx * 41, c.ny * 113);
      const kind: 0 | 1 | 2 =
        params.allowPetals && r1 > 0.78 ? 2 : r1 > 0.56 ? 1 : 0;

      particles.push({
        nx: c.nx,
        ny: c.ny,
        threshold: c.threshold,
        size: kind === 2 ? 4.2 + r2 * 3.8 : kind === 1 ? 2.1 + r2 * 2.2 : 1.4 + r2 * 2.4,
        depth: 0.45 + r2 * 0.75,
        kind,
        phase: r1 * Math.PI * 2,
        speed: 0.75 + r2 * 0.75,
        vx: 0.35 + (r1 - 0.2) * 0.85, // deriva artística hacia la derecha y arriba
        vy: -0.55 - r2 * 0.85,
      });
    }
  }

  return { canvas, noiseGrid, gridW, gridH, particles };
}
