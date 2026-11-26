const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_ORIGINAL_BYTES = 10 * 1024 * 1024; // 10MB

export interface OptimizeImageOptions {
  maxWidth: number;
  quality?: number;
}

export function validateImageFile(file: File): void {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error('Formato inválido. Solo se admiten imágenes JPEG, PNG o WebP.');
  }
  if (file.size <= 0 || file.size > MAX_ORIGINAL_BYTES) {
    throw new Error('La imagen supera el límite máximo permitido de 10 MB.');
  }
}

/**
 * Redimensiona y comprime imágenes en el navegador antes de subirlas al Storage privado
 * para optimizar la carga en dispositivos móviles y reducir consumo de red.
 */
export async function optimizeImageForMobile(
  file: File,
  { maxWidth, quality = 0.84 }: OptimizeImageOptions,
): Promise<File> {
  validateImageFile(file);

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo decodificar la imagen seleccionada.'));
    el.src = dataUrl;
  });

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return file;
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Preferir WebP cuando no es JPEG puro, manteniendo JPEG para compatibilidad universal
  const targetMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  const ext = targetMime === 'image/webp' ? 'webp' : 'jpg';

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), targetMime, quality),
  );

  if (!blob || blob.size >= file.size) {
    return file;
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '');
  return new File([blob], `${baseName}_opt.${ext}`, { type: targetMime });
}
