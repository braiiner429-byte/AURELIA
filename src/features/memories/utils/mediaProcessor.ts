const SUPPORTED_STANDARD_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 25 * 1024 * 1024; // 25 MB entrada antes de compresión cliente
const MAX_PROCESSED_BYTES = 10 * 1024 * 1024; // 10 MB límite Storage

export interface ProcessedMemoryImage {
  originalFile: File;
  thumbFile: File;
  previewUrl: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  sha256: string;
  wasHeicConverted: boolean;
}

function isHeicFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return (
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

async function computeSha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const digest = globalThis.crypto?.subtle
    ? await crypto.subtle.digest('SHA-256', buffer)
    : (await import('@noble/hashes/sha256')).sha256(new Uint8Array(buffer));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function decodeBitmapWithExifOrientation(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      // Fallback para navegadores sin imageOrientation o codecs específicos
    }
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(blob);
  });

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Formato de imagen no compatible o archivo dañado.'));
    img.src = dataUrl;
  });
}

function renderToCanvasBlob(
  source: ImageBitmap | HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  maxDim: number,
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png',
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const longest = Math.max(srcWidth, srcHeight);
  const scale = longest > maxDim ? maxDim / longest : 1;
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No fue posible inicializar el procesador gráfico del navegador.');
  }

  // Al dibujar en canvas se eliminan automáticamente todos los metadatos EXIF y GPS
  ctx.drawImage(source, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('No fue posible comprimir la fotografía.'));
          return;
        }
        resolve({ blob, width, height });
      },
      mimeType,
      quality,
    );
  });
}

/**
 * Valida, corrige orientación, elimina EXIF/GPS, comprime de forma adaptativa
 * y genera miniatura webp para carga rápida en redes móviles.
 */
export async function processMemoryPhoto(
  file: File,
  maxResolutionPx = 1920,
): Promise<ProcessedMemoryImage> {
  if (file.type.startsWith('video/')) {
    throw new Error('Los videos no están habilitados en esta fase. Sube únicamente fotografías.');
  }

  if (file.size <= 0 || file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('La fotografía supera el límite de entrada permitido (25 MB).');
  }

  const heic = isHeicFile(file);
  if (!heic && !SUPPORTED_STANDARD_MIMES.has(file.type.toLowerCase())) {
    throw new Error(
      `Formato no compatible (${file.type || file.name}). Usa JPEG, PNG, WebP o foto HEIC de iPhone.`,
    );
  }

  let workingBlob: Blob = file;
  let wasHeicConverted = false;

  if (heic) {
    try {
      const heic2anyModule = await import('heic2any');
      const convert = heic2anyModule.default;
      const converted = await convert({
        blob: file,
        toType: 'image/jpeg',
        quality: 0.88,
      });
      workingBlob = Array.isArray(converted) ? converted[0] : converted;
      wasHeicConverted = true;
    } catch {
      throw new Error(
        'Tu dispositivo no pudo convertir esta foto HEIC en el navegador. En iPhone puedes activarlo como "Más compatible" (JPEG) en Ajustes > Cámara > Formatos.',
      );
    }
  }

  const decoded = await decodeBitmapWithExifOrientation(workingBlob);
  const srcWidth = 'width' in decoded ? decoded.width : 0;
  const srcHeight = 'height' in decoded ? decoded.height : 0;

  if (srcWidth < 50 || srcHeight < 50) {
    if ('close' in decoded) decoded.close();
    throw new Error('La imagen es demasiado pequeña o está dañada.');
  }

  const targetMainMime: 'image/jpeg' | 'image/webp' =
    file.type === 'image/png' ? 'image/webp' : 'image/jpeg';

  // Compresión adaptativa según peso original
  const mainQuality = workingBlob.size > 3 * 1024 * 1024 ? 0.78 : 0.85;
  const mainResult = await renderToCanvasBlob(
    decoded,
    srcWidth,
    srcHeight,
    maxResolutionPx,
    targetMainMime,
    mainQuality,
  );

  // Miniatura optimizada para cuadrícula
  let thumbResult = await renderToCanvasBlob(
    decoded,
    srcWidth,
    srcHeight,
    480,
    'image/webp',
    0.76,
  );

  if (thumbResult.blob.type !== 'image/webp') {
    thumbResult = await renderToCanvasBlob(decoded, srcWidth, srcHeight, 480, 'image/jpeg', 0.76);
  }

  if ('close' in decoded) decoded.close();

  if (mainResult.blob.size > MAX_PROCESSED_BYTES) {
    throw new Error('Incluso tras comprimir, la fotografía supera los 10 MB permitidos.');
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  const ext = targetMainMime === 'image/webp' ? 'webp' : 'jpg';
  const originalFile = new File([mainResult.blob], `${baseName}.${ext}`, { type: targetMainMime });
  const thumbFile = new File([thumbResult.blob], `${baseName}_thumb.webp`, {
    type: thumbResult.blob.type || 'image/webp',
  });

  const sha256 = await computeSha256Hex(originalFile);
  const previewUrl = URL.createObjectURL(thumbFile);

  return {
    originalFile,
    thumbFile,
    previewUrl,
    width: mainResult.width,
    height: mainResult.height,
    thumbWidth: thumbResult.width,
    thumbHeight: thumbResult.height,
    sha256,
    wasHeicConverted,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
