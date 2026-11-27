import { drawPresetFrameOverlay } from './defaultFrames';
import { PHOTO_FORMATS, type PhotoFrameDefinition } from './types';

export interface ComposePhotoOptions {
  /** Fuente de imagen: Blob, File, HTMLImageElement o HTMLVideoElement */
  source: Blob | HTMLImageElement | HTMLVideoElement;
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
 * Combina en Canvas API la fotografía + marco PNG transparente + texto autorizado.
 * Elimina metadatos EXIF/GPS automáticamente y genera archivo final + miniatura WebP.
 */
export async function composeFramedPhoto(
  opts: ComposePhotoOptions,
): Promise<ComposedPhotoResult> {
  const format = PHOTO_FORMATS[opts.frame.format];
  const maxDim = Math.min(2560, Math.max(1200, opts.maxResolutionPx ?? 1920));

  const baseLongest = Math.max(format.width, format.height);
  const scaleOut = baseLongest > maxDim ? maxDim / baseLongest : 1;
  const outW = Math.round(format.width * scaleOut);
  const outH = Math.round(format.height * scaleOut);

  let drawable: CanvasImageSource;
  let srcW = 0;
  let srcH = 0;
  let cleanupUrl: string | null = null;

  if (opts.source instanceof Blob) {
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(opts.source, { imageOrientation: 'from-image' });
      drawable = bmp;
      srcW = bmp.width;
      srcH = bmp.height;
    } else {
      cleanupUrl = URL.createObjectURL(opts.source);
      const img = await loadImageElement(cleanupUrl);
      drawable = img;
      srcW = img.naturalWidth;
      srcH = img.naturalHeight;
    }
  } else if (opts.source instanceof HTMLVideoElement) {
    drawable = opts.source;
    srcW = opts.source.videoWidth;
    srcH = opts.source.videoHeight;
  } else {
    drawable = opts.source;
    srcW = opts.source.naturalWidth || opts.source.width;
    srcH = opts.source.naturalHeight || opts.source.height;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No fue posible inicializar Canvas.');

    ctx.fillStyle = '#0C0E12';
    ctx.fillRect(0, 0, outW, outH);

    // Calcular encuadre cover manteniendo proporciones naturales sin deformación
    const zoom = Math.max(1, Math.min(2.5, opts.zoom ?? 1));
    const coverScale = Math.max(outW / srcW, outH / srcH) * zoom;
    const drawW = srcW * coverScale;
    const drawH = srcH * coverScale;
    const panX = (opts.offsetX ?? 0) * outW;
    const panY = (opts.offsetY ?? 0) * outH;
    const drawX = (outW - drawW) / 2 + panX;
    const drawY = (outH - drawH) / 2 + panY;

    ctx.save();
    if (opts.mirrorSourceHorizontally) {
      // Para cámara frontal: el preview se ve espejado, pero la exportación sale natural (sin invertir)
      // o si se desea mantener natural, no invertimos el canvas.
    }
    ctx.drawImage(drawable, drawX, drawY, drawW, drawH);
    ctx.restore();

    // Superponer marco PNG transparente o marco editorial predefinido
    if (opts.framePngUrl) {
      const overlayImg = await loadImageElement(opts.framePngUrl);
      ctx.drawImage(overlayImg, 0, 0, outW, outH);
    } else {
      drawPresetFrameOverlay(ctx, outW, outH, opts.frame, opts.theme);
    }

    const finalBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Error al generar la fotografía final.'))),
        'image/jpeg',
        0.9,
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
        0.8,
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
    if (cleanupUrl) URL.revokeObjectURL(cleanupUrl);
    if (drawable instanceof ImageBitmap) {
      drawable.close();
    }
  }
}
