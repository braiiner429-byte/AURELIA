import { drawPresetFrameOverlay } from './defaultFrames';
import {
  PHOTO_FORMATS,
  type KitCaptionSpec,
  type KitHoleRect,
  type PhotoFrameDefinition,
} from './types';

export interface ComposeSlotSource {
  source: Blob | HTMLImageElement | HTMLVideoElement;
  mirrorSourceHorizontally?: boolean;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
}

export interface ComposePhotoOptions {
  /** Fuente de imagen única (compatible con llamadas existentes) */
  source?: Blob | HTMLImageElement | HTMLVideoElement;
  /** Lista ordenada de fuentes para marcos de múltiples espacios (1..4) */
  sources?: ComposeSlotSource[];
  frame: PhotoFrameDefinition;
  framePngUrl?: string;
  theme: { primaryColor: string; accentColor: string };
  /** Si viene de cámara frontal espejada, se corrige al exportar */
  mirrorSourceHorizontally?: boolean;
  /** Ajuste de usuario (zoom >= 1, pan en porcentaje -0.35 a 0.35) */
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
  maxResolutionPx?: number;
}

export interface ComposedPhotoResult {
  finalFile: File;
  thumbFile: File;
  previewUrl: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  sha256: string;
}

const overlayImageCache = new Map<string, Promise<HTMLImageElement>>();

async function computeSha256(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar el marco PNG.'));
    img.src = src;
  });
}

function loadCachedOverlayImage(src: string): Promise<HTMLImageElement> {
  const cached = overlayImageCache.get(src);
  if (cached) return cached;
  const promise = loadImageElement(src).catch((err) => {
    overlayImageCache.delete(src);
    throw err;
  });
  overlayImageCache.set(src, promise);
  return promise;
}

function resolveKitFontStack(font: KitCaptionSpec[4]): string {
  if (font === 'mono') return '"DejaVu Sans Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  if (font === 'sans') return '"Manrope", Arial, Helvetica, sans-serif';
  return 'Georgia, "Cormorant Garamond", "Times New Roman", serif';
}

/**
 * Dibuja el pie de foto del evento respetando las coordenadas exactas de `kit/marcos.json`
 * y ajustando progresivamente el tamaño de fuente cuando el nombre del evento es largo.
 */
function drawKitCaption(
  ctx: CanvasRenderingContext2D,
  caption: KitCaptionSpec,
  rawText: string,
  scale: number,
) {
  const text = rawText.trim();
  if (!text) return;

  const [cx, cy, baseSize, color, fontKind, maxWidth] = caption;
  const scaledCx = cx * scale;
  const scaledCy = cy * scale;
  const scaledMaxWidth = maxWidth * scale;
  const fontStack = resolveKitFontStack(fontKind);

  let fontSize = Math.max(12, Math.round(baseSize * scale));
  const minFontSize = Math.max(12, Math.round(fontSize * 0.56));

  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `${fontSize}px ${fontStack}`;
  while (fontSize > minFontSize && ctx.measureText(text).width > scaledMaxWidth) {
    fontSize -= 1;
    ctx.font = `${fontSize}px ${fontStack}`;
  }

  ctx.fillText(text, scaledCx, scaledCy, scaledMaxWidth);
  ctx.restore();
}

interface DecodedDrawable {
  drawable: CanvasImageSource;
  srcW: number;
  srcH: number;
  cleanup: () => void;
}

async function decodeDrawable(
  source: Blob | HTMLImageElement | HTMLVideoElement,
): Promise<DecodedDrawable> {
  if (source instanceof Blob) {
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(source, { imageOrientation: 'from-image' });
      return {
        drawable: bmp,
        srcW: bmp.width,
        srcH: bmp.height,
        cleanup: () => bmp.close(),
      };
    }
    const url = URL.createObjectURL(source);
    try {
      const img = await loadImageElement(url);
      return {
        drawable: img,
        srcW: img.naturalWidth,
        srcH: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
  }
  if (source instanceof HTMLVideoElement) {
    return {
      drawable: source,
      srcW: source.videoWidth,
      srcH: source.videoHeight,
      cleanup: () => {},
    };
  }
  return {
    drawable: source,
    srcW: source.naturalWidth || source.width,
    srcH: source.naturalHeight || source.height,
    cleanup: () => {},
  };
}

function drawCroppedIntoRect(
  ctx: CanvasRenderingContext2D,
  decoded: DecodedDrawable,
  rect: readonly [number, number, number, number],
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
) {
  const [x, y, w, h] = rect;
  const safeZoom = Math.max(1, Math.min(2.5, zoom));
  const coverScale = Math.max(w / decoded.srcW, h / decoded.srcH) * safeZoom;
  const drawW = decoded.srcW * coverScale;
  const drawH = decoded.srcH * coverScale;

  // Limitar desplazamiento para evitar bordes vacíos dentro del recorte
  const maxPanX = Math.max(0, (drawW - w) / 2);
  const maxPanY = Math.max(0, (drawH - h) / 2);
  const panX = Math.max(-maxPanX, Math.min(maxPanX, offsetX * w));
  const panY = Math.max(-maxPanY, Math.min(maxPanY, offsetY * h));

  const drawX = (w - drawW) / 2 + panX;
  const drawY = (h - drawH) / 2 + panY;

  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.drawImage(decoded.drawable, drawX, drawY, drawW, drawH);
  ctx.restore();
}

/**
 * Valida que un archivo PNG de marco tenga transparencia real y tamaño permitido (<= 5 MB).
 */
export async function validateTransparentPngFrame(file: File): Promise<{
  width: number;
  height: number;
  hasTransparency: boolean;
}> {
  if (file.type !== 'image/png') {
    throw new Error('El marco debe ser un archivo PNG con fondo transparente.');
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('El marco PNG debe pesar máximo 5 MB.');
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(url);
    const canvas = document.createElement('canvas');
    const sampleW = Math.min(200, img.width);
    const sampleH = Math.min(200, img.height);
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible.');
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const pixels = ctx.getImageData(0, 0, sampleW, sampleH).data;
    let hasTransparency = false;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] < 250) {
        hasTransparency = true;
        break;
      }
    }
    if (!hasTransparency) {
      throw new Error(
        'El PNG seleccionado no tiene área transparente para mostrar la fotografía del invitado.',
      );
    }
    return { width: img.width, height: img.height, hasTransparency };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Combina en Canvas API una o varias fotografías + marco PNG transparente + texto del evento.
 * Elimina metadatos EXIF/GPS automáticamente y genera archivo final + miniatura WebP.
 */
export async function composeFramedPhoto(
  opts: ComposePhotoOptions,
): Promise<ComposedPhotoResult> {
  const isKitFrame = Boolean(opts.frame.kitFrameId);
  const baseW = isKitFrame ? opts.frame.width : PHOTO_FORMATS[opts.frame.format].width;
  const baseH = isKitFrame ? opts.frame.height : PHOTO_FORMATS[opts.frame.format].height;
  const maxDim = Math.min(2560, Math.max(1200, opts.maxResolutionPx ?? 1920));

  const baseLongest = Math.max(baseW, baseH);
  const scaleOut = baseLongest > maxDim ? maxDim / baseLongest : 1;
  const outW = Math.round(baseW * scaleOut);
  const outH = Math.round(baseH * scaleOut);

  const slotInputs: ComposeSlotSource[] =
    opts.sources && opts.sources.length > 0
      ? opts.sources
      : opts.source
        ? [
            {
              source: opts.source,
              mirrorSourceHorizontally: opts.mirrorSourceHorizontally,
              zoom: opts.zoom,
              offsetX: opts.offsetX,
              offsetY: opts.offsetY,
            },
          ]
        : [];

  const holes: readonly KitHoleRect[] =
    opts.frame.kitHoles && opts.frame.kitHoles.length > 0
      ? opts.frame.kitHoles
      : [[0, 0, baseW, baseH]];

  if (slotInputs.length < holes.length) {
    throw new Error(
      `Este marco requiere ${holes.length} fotografía(s). Completa todas las tomas antes de continuar.`,
    );
  }

  const decodedList: DecodedDrawable[] = [];
  try {
    for (let i = 0; i < holes.length; i += 1) {
      decodedList.push(await decodeDrawable(slotInputs[i].source));
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No fue posible inicializar Canvas.');

    ctx.fillStyle = '#0C0E12';
    ctx.fillRect(0, 0, outW, outH);

    // 1. Recortar proporcionalmente cada foto dentro de su espacio exacto
    holes.forEach(([hx, hy, hw, hh], i) => {
      const slot = slotInputs[i];
      drawCroppedIntoRect(
        ctx,
        decodedList[i],
        [hx * scaleOut, hy * scaleOut, hw * scaleOut, hh * scaleOut],
        slot.zoom ?? 1,
        slot.offsetX ?? 0,
        slot.offsetY ?? 0,
      );
    });

    // 2. Superponer PNG transparente del marco (salvo opción "Sin marco")
    if (!opts.frame.isFrameless) {
      const resolvedOverlayUrl = opts.frame.kitOverlayUrl || opts.framePngUrl;
      if (resolvedOverlayUrl) {
        const overlayImg = await loadCachedOverlayImage(resolvedOverlayUrl);
        ctx.drawImage(overlayImg, 0, 0, outW, outH);
      } else {
        drawPresetFrameOverlay(ctx, outW, outH, opts.frame, opts.theme);
      }

      // 3. Dibujar el nombre o texto configurado del evento al pie (solo en marcos del kit)
      if (opts.frame.kitCaption && opts.frame.editableText) {
        drawKitCaption(ctx, opts.frame.kitCaption, opts.frame.editableText, scaleOut);
      }
    }

    const finalBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Error al generar la fotografía final.'))),
        'image/jpeg',
        0.92,
      );
    });

    // Miniatura optimizada (600px)
    const thumbScale = 600 / Math.max(outW, outH);
    const thumbW = Math.round(outW * thumbScale);
    const thumbH = Math.round(outH * thumbScale);
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = thumbW;
    thumbCanvas.height = thumbH;
    const tCtx = thumbCanvas.getContext('2d');
    tCtx?.drawImage(canvas, 0, 0, thumbW, thumbH);

    const thumbBlob = await new Promise<Blob>((resolve, reject) => {
      thumbCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Error al generar miniatura.'))),
        'image/webp',
        0.82,
      );
    });

    const sha256 = await computeSha256(finalBlob);
    const ts = Date.now();
    const finalFile = new File([finalBlob], `aurevia-photo-${ts}.jpg`, { type: 'image/jpeg' });
    const thumbFile = new File([thumbBlob], `aurevia-thumb-${ts}.webp`, { type: 'image/webp' });
    const previewUrl = URL.createObjectURL(finalBlob);

    return {
      finalFile,
      thumbFile,
      previewUrl,
      width: outW,
      height: outH,
      thumbWidth: thumbW,
      thumbHeight: thumbH,
      sha256,
    };
  } finally {
    decodedList.forEach((d) => d.cleanup());
  }
}
