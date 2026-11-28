import type { PlayV2ResolvedTheme } from './themeAdapter';

export type CollageFormat = 'square_1080' | 'story_1080_1920';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la fotografía para el collage.'));
    img.src = src;
  });
}

function drawCoverCropped(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius = 24,
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

/**
 * Genera el collage oficial descargable de Cuatro Momentos
 * en formato 1080×1080 o 1080×1920 heredando identidad visual.
 */
export async function generateFourMomentsCollage(params: {
  format: CollageFormat;
  theme: PlayV2ResolvedTheme;
  eventDateLabel: string;
  participantLabel: string;
  photos: Array<{ title: string; dataUrl: string }>;
}): Promise<string> {
  const width = 1080;
  const height = params.format === 'square_1080' ? 1080 : 1920;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible.');

  // Fondo con identidad heredada
  ctx.fillStyle = params.theme.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  // Marco editorial sutil
  ctx.strokeStyle = params.theme.accentColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Encabezado
  ctx.textAlign = 'center';
  ctx.fillStyle = params.theme.accentColor;
  ctx.font = `600 24px ${params.theme.fontBody}, sans-serif`;
  ctx.fillText(params.theme.monogram.toUpperCase(), width / 2, 86);

  ctx.fillStyle = params.theme.textColor;
  ctx.font = `700 44px "${params.theme.fontHeading}", Georgia, serif`;
  ctx.fillText(params.theme.eventTitle, width / 2, 138);

  ctx.fillStyle = params.theme.textColor;
  ctx.globalAlpha = 0.72;
  ctx.font = `500 22px ${params.theme.fontBody}, sans-serif`;
  ctx.fillText(`${params.eventDateLabel} · Cuatro Momentos`, width / 2, 174);
  ctx.globalAlpha = 1;

  const loaded = await Promise.all(
    params.photos.slice(0, 4).map(async (item) => ({
      title: item.title,
      img: await loadImage(item.dataUrl),
    })),
  );

  const paddingX = 64;
  const gap = 24;
  const gridTop = params.format === 'square_1080' ? 210 : 240;
  const gridBottomMargin = params.format === 'square_1080' ? 105 : 150;
  const gridW = width - paddingX * 2;
  const gridH = height - gridTop - gridBottomMargin;

  const cellW = (gridW - gap) / 2;
  const cellH = (gridH - gap) / 2;

  loaded.forEach((entry, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = paddingX + col * (cellW + gap);
    const y = gridTop + row * (cellH + gap);

    drawCoverCropped(ctx, entry.img, x, y, cellW, cellH, 24);

    // Pie sutil sobre cada foto
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 12, 0.62)';
    ctx.beginPath();
    ctx.roundRect(x + 14, y + cellH - 52, cellW - 28, 38, 14);
    ctx.fill();
    ctx.fillStyle = '#FAF8F3';
    ctx.textAlign = 'center';
    ctx.font = `600 18px ${params.theme.fontBody}, sans-serif`;
    ctx.fillText(entry.title, x + cellW / 2, y + cellH - 27);
    ctx.restore();
  });

  // Pie de página
  ctx.fillStyle = params.theme.textColor;
  ctx.globalAlpha = 0.78;
  ctx.font = `600 20px ${params.theme.fontBody}, sans-serif`;
  ctx.fillText(`${params.participantLabel} · Aurevia Play`, width / 2, height - 56);
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/jpeg', 0.92);
}
