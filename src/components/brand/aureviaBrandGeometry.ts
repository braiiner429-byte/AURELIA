/**
 * AUREVIA · Geometría Oficial y Motor de Movimiento Centralizado
 * --------------------------------------------------------------
 * Fuente única de verdad basada en AUREVIA-A-Recta.svg (viewBox 22 22 608 109).
 * Ambas letras "A" son simétricas con lados del mismo grosor.
 * Paleta oficial: Verde profundo #193B32, Marfil #FAF8F3, Oro champaña #B99A61, Grafito #202320.
 */

export const AUREVIA_BRAND_COLORS = {
  emerald: '#193B32',
  ivory: '#FAF8F3',
  champagne: '#B99A61',
  graphite: '#202320',
  sand: '#EDE5D8',
} as const;

export type AureviaBrandTone =
  | 'light'
  | 'dark'
  | 'emerald'
  | 'photo'
  | 'mono-dark'
  | 'mono-light';

export interface ResolvedBrandColors {
  ink: string;
  gold: string;
  glintStart: string;
  glintPeak: string;
}

export function resolveBrandColors(tone: AureviaBrandTone = 'light'): ResolvedBrandColors {
  switch (tone) {
    case 'dark':
      return {
        ink: AUREVIA_BRAND_COLORS.graphite,
        gold: AUREVIA_BRAND_COLORS.champagne,
        glintStart: '#FFF9EA',
        glintPeak: '#FFFFFF',
      };
    case 'emerald':
      return {
        ink: AUREVIA_BRAND_COLORS.emerald,
        gold: AUREVIA_BRAND_COLORS.champagne,
        glintStart: '#FFF9EA',
        glintPeak: '#FFFFFF',
      };
    case 'photo':
      return {
        ink: AUREVIA_BRAND_COLORS.ivory,
        gold: AUREVIA_BRAND_COLORS.champagne,
        glintStart: '#FFF9EB',
        glintPeak: '#FFFFFF',
      };
    case 'mono-dark':
      return {
        ink: '#000000',
        gold: '#000000',
        glintStart: '#444444',
        glintPeak: '#777777',
      };
    case 'mono-light':
      return {
        ink: '#FFFFFF',
        gold: '#FFFFFF',
        glintStart: '#FFFFFF',
        glintPeak: '#FFFFFF',
      };
    case 'light':
    default:
      return {
        ink: AUREVIA_BRAND_COLORS.ivory,
        gold: AUREVIA_BRAND_COLORS.champagne,
        glintStart: '#FFF9EB',
        glintPeak: '#FFFFFF',
      };
  }
}

export const AUREVIA_OFFICIAL_PATHS = {
  // Primera A simétrica (eje central x = 63)
  estructuraInicial:
    'M 22 92 H 45 V 90.2 C 39 90 36.35 88.5 38.25 84.5 L 63 32.394737 L 87.75 84.5 C 89.65 88.5 87 90 81 90.2 V 92 H 104 V 90.2 C 98.5 90 96.4875 88.5 94.35 84 L 64.9 22 H 61.1 L 31.65 84 C 29.5125 88.5 27.5 90 22 90.2 Z',
  trazoIzquierdoInicial: 'M 49 66 h 7.5 v 2 h -7.5 Z',
  trazoDerechoInicial: 'M 69.5 66 h 7.5 v 2 h -7.5 Z',
  romboInicial: 'M 63 61 l 4 6 l -4 6 l -4 -6 Z',

  // Bloque UREVIA
  letraU:
    'M 124 24 L 149 24 L 149 25.8 C 143 26 141 28 141 34 L 141 66 C 141 82 149 90.8 163.5 90.8 C 178 90.8 187.2 82 187.2 66 L 187.2 34 C 187.2 28 185.2 26 179.5 25.8 L 179.5 24 L 198 24 L 198 25.8 C 192.5 26 190 28 190 34 L 190 66 C 190 84 178.5 93.5 160.5 93.5 C 142.5 93.5 132 84 132 66 L 132 34 C 132 28 130 26 124 25.8 Z',
  letraR:
    'M 222 24 L 260 24 C 276 24 285 31 285 41.2 C 285 50.2 278.5 56.5 267 58.2 C 274 60 278 65 282.5 74.5 L 287.5 85 C 290 89.5 292.5 90.2 296.5 90.2 L 296.5 92 L 281.5 92 C 277.5 92 275 89.5 272.5 84 L 265.5 68.5 C 261.5 60.2 258.5 58.5 251.5 58.5 L 239 58.5 L 239 82 C 239 88 241 90 247 90.2 L 247 92 L 222 92 L 222 90.2 C 228 90 230 88 230 82 L 230 34 C 230 28 228 26 222 25.8 Z M 239 26.4 L 239 56.2 L 257.5 56.2 C 269 56.2 275.2 50.8 275.2 41.2 C 275.2 31.6 269 26.4 257.5 26.4 Z',
  letraE:
    'M 318 24 L 378 24 L 378.8 38 L 377 38 C 375.5 30 371 26.4 361 26.4 L 335 26.4 L 335 55.8 L 357 55.8 C 364 55.8 366.5 53.5 367.5 49 L 369.3 49 L 369.3 65 L 367.5 65 C 366.5 60.5 364 58.2 357 58.2 L 335 58.2 L 335 89.6 L 363 89.6 C 373.5 89.6 378.5 85.5 380.2 76.5 L 382 76.5 L 381 92 L 318 92 L 318 90.2 C 324 90 326 88 326 82 L 326 34 C 326 28 324 26 318 25.8 Z',
  letraV:
    'M 401 24 L 428 24 L 428 25.8 C 422 26 420.5 28 422.5 33.2 L 443.5 84 L 468.2 33 C 470.2 28 468 26 462 25.8 L 462 24 L 481 24 L 481 25.8 C 475.5 26 473.2 28 470.8 33 L 443 93.5 L 439.5 93.5 L 411.5 33.2 C 409.2 28 407 26 401 25.8 Z',
  letraI:
    'M 502 24 L 527 24 L 527 25.8 C 521 26 519 28 519 34 L 519 82 C 519 88 521 90 527 90.2 L 527 92 L 502 92 L 502 90.2 C 508 90 510 88 510 82 L 510 34 C 510 28 508 26 502 25.8 Z',

  // Segunda A simétrica (eje central x = 589)
  estructuraFinal:
    'M 548 92 H 571 V 90.2 C 565 90 562.35 88.5 564.25 84.5 L 589 32.394737 L 613.75 84.5 C 615.65 88.5 613 90 607 90.2 V 92 H 630 V 90.2 C 624.5 90 622.4875 88.5 620.35 84 L 590.9 22 H 587.1 L 557.65 84 C 555.5125 88.5 553.5 90 548 90.2 Z',
  trazoIzquierdoFinal: 'M 575 66 h 7.5 v 2 h -7.5 Z',
  trazoDerechoFinal: 'M 595.5 66 h 7.5 v 2 h -7.5 Z',
  romboFinal: 'M 589 61 l 4 6 l -4 6 l -4 -6 Z',

  // Ornamento inferior oficial (eje central x = 326, y = 123.5)
  romboCentral: 'M326 116L331 123.5L326 131L321 123.5Z',
  lineaIzquierda: 'M299 122.75H314V124.25H299Z',
  lineaDerecha: 'M338 122.75H353V124.25H338Z',
} as const;

export const AUREVIA_MOTION_CONFIG = {
  duration: 4.0,
  outerViewBox: '4 -2 644 172',
  staticViewBox: '22 22 608 109',
  compactViewBox: '22 22 608 72',
  monogramViewBox: '16 18 94 78',

  timing: {
    leftLegStart: 0.06,
    leftLegEnd: 0.21,
    leftBarStart: 0.11,
    leftBarEnd: 0.19,

    rightLegStart: 0.13,
    rightLegEnd: 0.27,
    rightBarStart: 0.19,
    rightBarEnd: 0.26,

    glintOpenStart: 0.22,
    glintOpenEnd: 0.32,

    openStart: 0.32,
    openEnd: 1.30,
    revealRightEnd: 1.28,

    arcStart: 0.60,
    arcEnd: 1.48,

    glintCloseStart: 1.48,
    glintCloseEnd: 1.62,

    linesStart: 1.55,
    linesEnd: 1.72,

    loopRetractStart: 3.12,
    loopRetractEnd: 3.96,
  },

  geometry: {
    aStartTx: 263,
    ureviaStartTx: 208,
    ureviaRightTopStart: 115,
    ureviaRightTopEnd: 636,
    revealSlopeDx: 41.3,

    romboInitCenter: { x: 63, y: 67 },
    romboCentralCenter: { x: 326, y: 123.5 },
    romboStartScale: 0.8,

    arcC1Dx: -18,
    arcC1Y: 142,
    arcC2X: 222,
    arcC2Y: 156,
  },

  curves: {
    legDraw: [0.22, 1.0, 0.36, 1.0] as const,
    barDraw: [0.25, 0.9, 0.35, 1.0] as const,
    glint: [0.38, 0.0, 0.62, 1.0] as const,
    aSlide: [0.24, 0.06, 0.16, 1.0] as const,
    ureviaSlide: [0.24, 0.06, 0.16, 1.0] as const,
    ureviaReveal: [0.22, 0.04, 0.18, 1.0] as const,
    arcPath: [0.16, 0.22, 0.16, 1.0] as const,
    arcScale: [0.22, 0.85, 0.32, 1.0] as const,
    linesOpen: [0.16, 1.0, 0.30, 1.0] as const,
    loopRetract: [0.55, 0.0, 0.25, 1.0] as const,
  },
} as const;

export function createCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDerivX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return function solve(x: number): number {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - x;
      if (Math.abs(err) < 1e-6) break;
      const d = sampleDerivX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    if (u < 0 || u > 1 || Number.isNaN(u)) {
      let lo = 0;
      let hi = 1;
      u = x;
      for (let i = 0; i < 12; i++) {
        const val = sampleX(u);
        if (Math.abs(val - x) < 1e-6) break;
        if (x > val) lo = u;
        else hi = u;
        u = 0.5 * (lo + hi);
      }
    }
    return sampleY(u);
  };
}

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

export function segmentProgress(t: number, start: number, end: number): number {
  if (t <= start) return 0;
  if (t >= end) return 1;
  return (t - start) / (end - start);
}

export interface Point2D {
  x: number;
  y: number;
}

export function cubicBezierPoint(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  u: number,
): Point2D {
  const m = 1 - u;
  const m2 = m * m;
  const u2 = u * u;
  return {
    x: m2 * m * p0.x + 3 * m2 * u * p1.x + 3 * m * u2 * p2.x + u2 * u * p3.x,
    y: m2 * m * p0.y + 3 * m2 * u * p1.y + 3 * m * u2 * p2.y + u2 * u * p3.y,
  };
}
