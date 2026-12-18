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
  radius = 12,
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

  // Sutil viñeta inferior editorial para lectura nítida de leyenda
  const grad = ctx.createLinearGradient(dx, dy + dh * 0.62, dx, dy + dh);
  grad.addColorStop(0, 'rgba(10, 12, 12, 0)');
  grad.addColorStop(1, 'rgba(10, 12, 12, 0.68)');
  ctx.fillStyle = grad;
  ctx.fillRect(dx, dy + dh * 0.62, dw, dh * 0.38);

  ctx.restore();
}

function drawCornerOrnaments(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  const len = 26;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // Bottom-left
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // Bottom-right
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

/**
 * Collage Editorial Signature descargable y compartible (1080×1080 Post y 1080×1920 Story).
 * Hereda automáticamente colores, tipografías y monograma de la plantilla activa.
 */
export async function generateFourMomentsCollage(params: {
  format: CollageFormat;
  theme: PlayV2ResolvedTheme;
  eventDateLabel: string;
  participantLabel: string;
  photos: Array<{ title: string; dataUrl: string }>;
}): Promise<string> {
  const isStory = params.format === 'story_1080_1920';
  const width = 1080;
  const height = isStory ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible.');

  const bg = params.theme.backgroundColor;
  const textCol = params.theme.textColor;
  const accent = params.theme.accentColor;
  const matBg = params.theme.isDarkSurface ? params.theme.elevatedSurfaceColor : '#FFFFFF';

  // 1. Lienzo base con iluminación radial sutil
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.16, 20, width / 2, height * 0.25, width * 0.72);
  glow.addColorStop(0, `${accent}24`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2. Doble filete editorial y esquineros
  ctx.strokeStyle = `${accent}55`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, width - 68, height - 68);

  ctx.strokeStyle = `${accent}26`;
  ctx.lineWidth = 1;
  ctx.strokeRect(44, 44, width - 88, height - 88);

  drawCornerOrnaments(ctx, 34, 34, width - 68, height - 68, accent);

  // 3. Cabecera editorial con monograma, título y subtítulo
  const headerTop = isStory ? 112 : 84;

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `600 ${isStory ? 24 : 20}px "${params.theme.fontHeading}", Georgia, serif`;
  ctx.fillText(params.theme.monogram.toUpperCase(), width / 2, headerTop);

  ctx.fillStyle = textCol;
  ctx.font = `600 ${isStory ? 56 : 44}px "Cormorant Garamond", "${params.theme.fontHeading}", Georgia, serif`;
  ctx.fillText(params.theme.eventTitle, width / 2, headerTop + (isStory ? 64 : 50));

  ctx.fillStyle = textCol;
  ctx.globalAlpha = 0.65;
  ctx.font = `500 ${isStory ? 21 : 18}px "${params.theme.fontBody}", sans-serif`;
  ctx.fillText(
    `${params.eventDateLabel.toUpperCase()}   ·   COLECCIÓN CUATRO MOMENTOS`,
    width / 2,
    headerTop + (isStory ? 104 : 82),
  );
  ctx.globalAlpha = 1;

  // Línea divisoria central
  ctx.strokeStyle = `${accent}70`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 90, headerTop + (isStory ? 128 : 100));
  ctx.lineTo(width / 2 + 90, headerTop + (isStory ? 128 : 100));
  ctx.stroke();

  // 4. Cuadrícula de retratos con paspartú de galería
  const loaded = await Promise.all(
    params.photos.slice(0, 4).map(async (item) => ({
      title: item.title,
      img: await loadImage(item.dataUrl),
    })),
  );

  const romans = ['I', 'II', 'III', 'IV'];
  const paddingX = isStory ? 74 : 70;
  const gap = isStory ? 28 : 22;
  const gridTop = isStory ? 276 : 208;
  const gridBottomMargin = isStory ? 186 : 112;
  const gridW = width - paddingX * 2;
  const gridH = height - gridTop - gridBottomMargin;

  const cellW = (gridW - gap) / 2;
  const cellH = (gridH - gap) / 2;
  const matPad = isStory ? 12 : 9;

  loaded.forEach((entry, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = paddingX + col * (cellW + gap);
    const y = gridTop + row * (cellH + gap);

    // Paspartú / marco fotográfico
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.16)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = matBg;
    ctx.beginPath();
    ctx.roundRect(x, y, cellW, cellH, 16);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = `${accent}38`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, cellW, cellH, 16);
    ctx.stroke();

    drawCoverCropped(
      ctx,
      entry.img,
      x + matPad,
      y + matPad,
      cellW - matPad * 2,
      cellH - matPad * 2,
      10,
    );

    // Numeración romana superior izquierda
    ctx.save();
    ctx.fillStyle = 'rgba(12, 15, 14, 0.62)';
    ctx.beginPath();
    ctx.roundRect(x + matPad + 14, y + matPad + 14, 44, 30, 8);
    ctx.fill();
    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.font = `600 15px "${params.theme.fontHeading}", Georgia, serif`;
    ctx.fillText(romans[idx] ?? '', x + matPad + 36, y + matPad + 34);
    ctx.restore();

    // Título editorial sobre la viñeta inferior
    ctx.save();
    ctx.fillStyle = '#FAF8F3';
    ctx.textAlign = 'left';
    ctx.font = `600 ${isStory ? 22 : 18}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(entry.title, x + matPad + 18, y + cellH - matPad - 18);
    ctx.restore();
  });

  // 5. Colofón editorial inferior
  const footerY = height - (isStory ? 104 : 62);
  ctx.textAlign = 'center';
  ctx.fillStyle = textCol;
  ctx.globalAlpha = 0.85;
  ctx.font = `600 ${isStory ? 22 : 18}px "${params.theme.fontBody}", sans-serif`;
  ctx.fillText(params.participantLabel, width / 2, footerY);

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.9;
  ctx.font = `600 ${isStory ? 16 : 13}px "${params.theme.fontBody}", sans-serif`;
  ctx.fillText('AUREVIA PLAY   ·   RECUERDO OFICIAL DE LA CELEBRACIÓN', width / 2, footerY + (isStory ? 34 : 24));
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/jpeg', 0.94);
}
