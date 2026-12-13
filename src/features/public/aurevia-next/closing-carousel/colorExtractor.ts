/**
 * Color Extraction & Gradient Utilities
 * Adapted from Clement Grellier's "Infinite Gradient 3D Carousel" (Codrops)
 * Copyright (c) 2009 - 2025 Clément Grellier (MIT License)
 * https://github.com/clementgrellier/gradientslider
 */

export interface ExtractedPalette {
  c1: [number, number, number];
  c2: [number, number, number];
}

const colorCache = new Map<string, ExtractedPalette>();

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return [h * 360, s, l];
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360;
  h /= 360;
  let r: number;
  let g: number;
  let b: number;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function fallbackFromIndex(idx: number): ExtractedPalette {
  const h = (idx * 37 + 34) % 360;
  const s = 0.42;
  return {
    c1: hslToRgb(h, s, 0.42),
    c2: hslToRgb(h, s, 0.58),
  };
}

/**
 * Extracts two harmonious dominant colors from an image using a weighted 2D H×S histogram,
 * caching the result per source URL so it is never recomputed per frame.
 */
export function extractImagePaletteCached(
  img: HTMLImageElement | null,
  cacheKey: string,
  idx: number,
): ExtractedPalette {
  const existing = colorCache.get(cacheKey);
  if (existing) return existing;

  if (!img || !img.complete || !img.naturalWidth) {
    return fallbackFromIndex(idx);
  }

  try {
    const MAX = 48;
    const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
    const tw = ratio >= 1 ? MAX : Math.max(16, Math.round(MAX * ratio));
    const th = ratio >= 1 ? Math.max(16, Math.round(MAX / ratio)) : MAX;

    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallbackFromIndex(idx);

    ctx.drawImage(img, 0, 0, tw, th);
    const data = ctx.getImageData(0, 0, tw, th).data;

    const H_BINS = 36;
    const S_BINS = 5;
    const SIZE = H_BINS * S_BINS;
    const wSum = new Float32Array(SIZE);
    const rSum = new Float32Array(SIZE);
    const gSum = new Float32Array(SIZE);
    const bSum = new Float32Array(SIZE);

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255;
      if (a < 0.05) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);

      if (l < 0.1 || l > 0.92 || s < 0.08) continue;

      const w = a * (s * s) * (1 - Math.abs(l - 0.5) * 0.6);
      const hi = Math.max(0, Math.min(H_BINS - 1, Math.floor((h / 360) * H_BINS)));
      const si = Math.max(0, Math.min(S_BINS - 1, Math.floor(s * S_BINS)));
      const bidx = hi * S_BINS + si;

      wSum[bidx] += w;
      rSum[bidx] += r * w;
      gSum[bidx] += g * w;
      bSum[bidx] += b * w;
    }

    let pIdx = -1;
    let pW = 0;
    for (let i = 0; i < SIZE; i++) {
      if (wSum[i] > pW) {
        pW = wSum[i];
        pIdx = i;
      }
    }

    if (pIdx < 0 || pW <= 0) {
      const fb = fallbackFromIndex(idx);
      colorCache.set(cacheKey, fb);
      return fb;
    }

    const pHue = Math.floor(pIdx / S_BINS) * (360 / H_BINS);
    let sIdx = -1;
    let sW = 0;
    for (let i = 0; i < SIZE; i++) {
      const w = wSum[i];
      if (w <= 0) continue;
      const h = Math.floor(i / S_BINS) * (360 / H_BINS);
      let dh = Math.abs(h - pHue);
      dh = Math.min(dh, 360 - dh);
      if (dh >= 25 && w > sW) {
        sW = w;
        sIdx = i;
      }
    }

    const avgRGB = (bidx: number): [number, number, number] => {
      const w = wSum[bidx] || 1e-6;
      return [
        Math.round(rSum[bidx] / w),
        Math.round(gSum[bidx] / w),
        Math.round(bSum[bidx] / w),
      ];
    };

    const [pr, pg, pb] = avgRGB(pIdx);
    const [h1, s1Raw] = rgbToHsl(pr, pg, pb);
    // Keep luxury moderation (avoid oversaturated neon)
    const s1 = Math.max(0.28, Math.min(0.68, s1Raw * 0.92));
    const c1 = hslToRgb(h1, s1, 0.44);

    let c2: [number, number, number];
    if (sIdx >= 0 && sW >= pW * 0.6) {
      const [sr, sg, sb] = avgRGB(sIdx);
      const [h2, s2Raw] = rgbToHsl(sr, sg, sb);
      const s2 = Math.max(0.26, Math.min(0.64, s2Raw * 0.9));
      c2 = hslToRgb(h2, s2, 0.58);
    } else {
      c2 = hslToRgb(h1, s1, 0.62);
    }

    const result = { c1, c2 };
    colorCache.set(cacheKey, result);
    return result;
  } catch {
    return fallbackFromIndex(idx);
  }
}
