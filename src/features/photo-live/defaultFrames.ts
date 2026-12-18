import { PHOTO_FORMATS, type FrameFamily, type PhotoFrameDefinition } from './types';

export const FRAME_FAMILY_META: Record<
  FrameFamily,
  { label: string; description: string; badge: string }
> = {
  signature: {
    label: 'Signature Luxury',
    description: 'Minimalismo editorial con borde fino, nombre y monograma discreto.',
    badge: 'Minimalista',
  },
  royal_celebration: {
    label: 'Royal Celebration',
    description: 'Doble marco ceremonial con sello superior de monograma y líneas finas.',
    badge: 'Ceremonial',
  },
  golden_night: {
    label: 'Golden Night',
    description: 'Estética cinematográfica con acentos metálicos y viñeta nocturna.',
    badge: 'Cinematográfico',
  },
  editorial: {
    label: 'Editorial Cover',
    description: 'Portada de revista de lujo con margen marfil y tipografía editorial.',
    badge: 'Revista',
  },
  botanical: {
    label: 'Botanical Romance',
    description: 'Ornamentación botánica delicada en las esquinas sin cubrir rostros.',
    badge: 'Botánico',
  },
  photo_stories: {
    label: 'Photo Stories',
    description: 'Secuencia fotográfica limpia ideal para historias y capturas espontáneas.',
    badge: 'Historias',
  },
  memories_collection: {
    label: 'Memories Collection',
    description: 'Paspartú de álbum de colección con espacio editorial para fecha y nombres.',
    badge: 'Álbum',
  },
};

function resolveFamily(frame: PhotoFrameDefinition): FrameFamily {
  if (frame.family) return frame.family;
  if (frame.presetStyle === 'birthday_gold') return 'golden_night';
  if (frame.presetStyle === 'xv_emerald') return 'botanical';
  if (frame.presetStyle === 'wedding_ivory') return 'editorial';
  return 'signature';
}

/**
 * Genera las cuatro familias profesionales de marcos adaptadas a la identidad del evento.
 */
export function getDefaultFramesForEvent(
  eventType: string,
  honorees: string,
  options?: {
    monogram?: string;
    subtitleDate?: string;
    primaryColor?: string;
    accentColor?: string;
  },
): PhotoFrameDefinition[] {
  const cleanName = honorees.trim() || 'Nuestra Celebración';
  const monogram =
    options?.monogram?.trim() ||
    cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join(' · ') ||
    'A';
  const subtitleDate =
    options?.subtitleDate?.trim() ||
    (eventType === 'quinceanera'
      ? 'Mis XV Años'
      : eventType === 'birthday_vip'
        ? 'Edición Especial'
        : 'Celebración');

  const primaryColor = options?.primaryColor || '#68574A';
  const accentColor = options?.accentColor || '#B99A61';

  return [
    {
      id: 'frame-signature-portrait',
      name: 'Signature',
      format: 'portrait_3_4',
      width: PHOTO_FORMATS.portrait_3_4.width,
      height: PHOTO_FORMATS.portrait_3_4.height,
      storagePath: null,
      family: 'signature',
      order: 1,
      active: true,
      isDefault: true,
      safeArea: { topPct: 5, rightPct: 5, bottomPct: 12, leftPct: 5 },
      editableText: cleanName,
      subtitleDate,
      monogram,
      primaryColor,
      accentColor,
      textPosition: 'bottom',
      version: 2,
    },
    {
      id: 'frame-botanical-story',
      name: 'Botanical',
      format: 'vertical_9_16',
      width: PHOTO_FORMATS.vertical_9_16.width,
      height: PHOTO_FORMATS.vertical_9_16.height,
      storagePath: null,
      family: 'botanical',
      order: 2,
      active: true,
      isDefault: false,
      safeArea: { topPct: 6, rightPct: 5, bottomPct: 12, leftPct: 5 },
      editableText: cleanName,
      subtitleDate,
      monogram,
      primaryColor,
      accentColor,
      textPosition: 'bottom',
      version: 2,
    },
    {
      id: 'frame-editorial-square',
      name: 'Editorial',
      format: 'square_1_1',
      width: PHOTO_FORMATS.square_1_1.width,
      height: PHOTO_FORMATS.square_1_1.height,
      storagePath: null,
      family: 'editorial',
      order: 3,
      active: true,
      isDefault: false,
      safeArea: { topPct: 4, rightPct: 4, bottomPct: 14, leftPct: 4 },
      editableText: cleanName,
      subtitleDate,
      monogram,
      primaryColor,
      accentColor,
      textPosition: 'bottom',
      version: 2,
    },
    {
      id: 'frame-golden-night-landscape',
      name: 'Golden Night',
      format: 'landscape_4_3',
      width: PHOTO_FORMATS.landscape_4_3.width,
      height: PHOTO_FORMATS.landscape_4_3.height,
      storagePath: null,
      family: 'golden_night',
      order: 4,
      active: true,
      isDefault: false,
      safeArea: { topPct: 5, rightPct: 5, bottomPct: 12, leftPct: 5 },
      editableText: cleanName,
      subtitleDate,
      monogram,
      primaryColor,
      accentColor,
      textPosition: 'bottom',
      version: 2,
    },
  ];
}

function drawBotanicalCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  flipX: number,
  flipY: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.8, size * 0.022);
  ctx.lineCap = 'round';

  // Tallo curvo principal
  ctx.beginPath();
  ctx.moveTo(0, size * 0.88);
  ctx.quadraticCurveTo(size * 0.14, size * 0.22, size * 0.88, 0);
  ctx.stroke();

  // Hojas delicadas en esquina
  const leaves: Array<[number, number, number, number]> = [
    [size * 0.16, size * 0.56, -0.5, 0.22],
    [size * 0.34, size * 0.34, -0.3, 0.2],
    [size * 0.56, size * 0.16, 0.1, 0.19],
  ];
  for (const [lx, ly, angle, len] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * len * 0.5, -size * len * 0.38, size * len, 0);
    ctx.quadraticCurveTo(size * len * 0.5, size * len * 0.38, 0, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Dibuja en Canvas 2D cualquiera de las 4 familias de marcos adaptadas al evento.
 * Reserva entre el 85% y el 90% del área visual para la fotografía sin cubrir rostros.
 */
export function drawPresetFrameOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: PhotoFrameDefinition,
  theme: { primaryColor: string; accentColor: string },
) {
  const family = resolveFamily(frame);
  const primary = frame.primaryColor || theme.primaryColor || '#68574A';
  const accent = frame.accentColor || theme.accentColor || '#B99A61';
  const titleText = (frame.editableText || 'Nuestra Celebración').trim();
  const dateText = (frame.subtitleDate || '').trim();
  const monogramText = (frame.monogram || '').trim();
  const isTop = frame.textPosition === 'top';

  const padX = Math.round(width * ((frame.safeArea?.leftPct ?? 5) / 100));
  const padY = Math.round(height * ((frame.safeArea?.topPct ?? 5) / 100));
  const minDim = Math.min(width, height);
  const titleFontSize = Math.round(minDim * 0.036);
  const subFontSize = Math.round(minDim * 0.017);

  ctx.save();

  if (family === 'editorial') {
    // Estilo fotografía impresa de lujo con margen claro y tipografía editorial
    const sideBorder = Math.round(width * 0.042);
    const topBorder = Math.round(height * 0.042);
    const bottomMat = Math.round(height * 0.13);

    ctx.fillStyle = '#FAF8F3';
    // Top, left, right, bottom mat
    ctx.fillRect(0, 0, width, topBorder);
    ctx.fillRect(0, 0, sideBorder, height);
    ctx.fillRect(width - sideBorder, 0, sideBorder, height);
    ctx.fillRect(0, height - bottomMat, width, bottomMat);

    // Línea fina interior
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.5, minDim * 0.002);
    ctx.strokeRect(
      sideBorder,
      topBorder,
      width - sideBorder * 2,
      height - topBorder - bottomMat,
    );

    const textCenterY = isTop ? Math.round(topBorder * 0.55) : height - Math.round(bottomMat * 0.52);
    ctx.fillStyle = primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(titleText, width / 2, textCenterY - subFontSize * 0.55);

    const subLine = [monogramText, dateText].filter(Boolean).join('  ·  ');
    if (subLine) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(subLine.toUpperCase(), width / 2, textCenterY + titleFontSize * 0.62);
    }

    ctx.restore();
    return;
  }

  if (family === 'golden_night') {
    // Negro y dorado con reflejos metálicos discretos
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#F3E3B3');
    grad.addColorStop(0.5, '#D4AF37');
    grad.addColorStop(1, '#9E7B2F');

    // Viñeta sutil inferior o superior para legibilidad
    const scrimH = Math.round(height * 0.16);
    const scrimGrad = isTop
      ? ctx.createLinearGradient(0, 0, 0, scrimH)
      : ctx.createLinearGradient(0, height - scrimH, 0, height);
    scrimGrad.addColorStop(0, isTop ? 'rgba(10, 12, 16, 0.78)' : 'rgba(10, 12, 16, 0)');
    scrimGrad.addColorStop(1, isTop ? 'rgba(10, 12, 16, 0)' : 'rgba(10, 12, 16, 0.82)');
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, isTop ? 0 : height - scrimH, width, scrimH);

    // Doble marco dorado metálico
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(2.5, minDim * 0.0034);
    ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);

    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1.2, minDim * 0.0016);
    ctx.strokeRect(padX + 8, padY + 8, width - (padX + 8) * 2, height - (padY + 8) * 2);
    ctx.globalAlpha = 1;

    // Acentos de esquina dorados
    const cLen = Math.round(minDim * 0.045);
    ctx.lineWidth = Math.max(3, minDim * 0.004);
    const corners: Array<[number, number, number, number]> = [
      [padX, padY, 1, 1],
      [width - padX, padY, -1, 1],
      [padX, height - padY, 1, -1],
      [width - padX, height - padY, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * cLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * cLen, cy);
      ctx.stroke();
    }

    const baseY = isTop ? padY + titleFontSize * 1.4 : height - padY - titleFontSize * 1.1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F7E9C4';
    ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(titleText, width / 2, baseY);

    const meta = [monogramText, dateText].filter(Boolean).join('  ·  ');
    if (meta) {
      ctx.fillStyle = '#D4AF37';
      ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(meta.toUpperCase(), width / 2, baseY + titleFontSize * 0.85);
    }

    ctx.restore();
    return;
  }

  if (family === 'botanical') {
    // Ornamentos vegetales delicados en las esquinas + borde fino
    const scrimH = Math.round(height * 0.14);
    const scrimGrad = isTop
      ? ctx.createLinearGradient(0, 0, 0, scrimH)
      : ctx.createLinearGradient(0, height - scrimH, 0, height);
    scrimGrad.addColorStop(0, isTop ? 'rgba(15, 37, 31, 0.72)' : 'rgba(15, 37, 31, 0)');
    scrimGrad.addColorStop(1, isTop ? 'rgba(15, 37, 31, 0)' : 'rgba(15, 37, 31, 0.76)');
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, isTop ? 0 : height - scrimH, width, scrimH);

    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = Math.max(1.5, minDim * 0.0022);
    ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);
    ctx.globalAlpha = 0.9;

    const sprigSize = Math.round(minDim * 0.13);
    drawBotanicalCorner(ctx, padX + 4, padY + 4, sprigSize, 1, 1, accent);
    drawBotanicalCorner(ctx, width - padX - 4, padY + 4, sprigSize, -1, 1, accent);
    drawBotanicalCorner(ctx, padX + 4, height - padY - 4, sprigSize, 1, -1, accent);
    drawBotanicalCorner(ctx, width - padX - 4, height - padY - 4, sprigSize, -1, -1, accent);
    ctx.globalAlpha = 1;

    const baseY = isTop ? padY + titleFontSize * 1.45 : height - padY - titleFontSize * 1.15;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF8F3';
    ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(titleText, width / 2, baseY);

    const meta = [monogramText, dateText].filter(Boolean).join('  ·  ');
    if (meta) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(meta.toUpperCase(), width / 2, baseY + titleFontSize * 0.85);
    }

    ctx.restore();
    return;
  }

  if (family === 'royal_celebration') {
    const scrimH = Math.round(height * 0.16);
    const scrimGrad = isTop
      ? ctx.createLinearGradient(0, 0, 0, scrimH)
      : ctx.createLinearGradient(0, height - scrimH, 0, height);
    scrimGrad.addColorStop(0, isTop ? 'rgba(15, 22, 19, 0.72)' : 'rgba(15, 22, 19, 0)');
    scrimGrad.addColorStop(1, isTop ? 'rgba(15, 22, 19, 0)' : 'rgba(15, 22, 19, 0.78)');
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, isTop ? 0 : height - scrimH, width, scrimH);

    // Doble filete ceremonial con rombo superior de monograma
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2, minDim * 0.0028);
    ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1, minDim * 0.0014);
    ctx.strokeRect(padX + 10, padY + 10, width - (padX + 10) * 2, height - (padY + 10) * 2);
    ctx.globalAlpha = 1;

    if (monogramText) {
      const crestY = isTop ? height - padY - subFontSize * 1.6 : padY + subFontSize * 1.8;
      ctx.fillStyle = primary;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.5, minDim * 0.002);
      const pillW = Math.max(minDim * 0.14, monogramText.length * subFontSize * 1.15);
      const pillH = subFontSize * 2.1;
      ctx.beginPath();
      ctx.roundRect(width / 2 - pillW / 2, crestY - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FAF8F3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${subFontSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(monogramText.toUpperCase(), width / 2, crestY);
    }

    const baseY = isTop ? padY + titleFontSize * 1.45 : height - padY - titleFontSize * 1.15;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF8F3';
    ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(titleText, width / 2, baseY);

    if (dateText) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(dateText.toUpperCase(), width / 2, baseY + titleFontSize * 0.85);
    }

    ctx.restore();
    return;
  }

  if (family === 'photo_stories') {
    // Secuencia limpia sin bordes gruesos, ideal para historias
    const scrimH = Math.round(height * 0.14);
    const scrimGrad = isTop
      ? ctx.createLinearGradient(0, 0, 0, scrimH)
      : ctx.createLinearGradient(0, height - scrimH, 0, height);
    scrimGrad.addColorStop(0, isTop ? 'rgba(12, 14, 16, 0.58)' : 'rgba(12, 14, 16, 0)');
    scrimGrad.addColorStop(1, isTop ? 'rgba(12, 14, 16, 0)' : 'rgba(12, 14, 16, 0.65)');
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, isTop ? 0 : height - scrimH, width, scrimH);

    const baseY = isTop ? padY + titleFontSize * 1.1 : height - padY - titleFontSize * 0.9;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF8F3';
    ctx.font = `600 ${Math.round(titleFontSize * 0.86)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(titleText, padX, baseY);

    if (dateText || monogramText) {
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText([monogramText, dateText].filter(Boolean).join(' · ').toUpperCase(), width - padX, baseY);
    }

    ctx.restore();
    return;
  }

  if (family === 'memories_collection') {
    // Paspartú cálido inferior tipo álbum de colección
    const sideBorder = Math.round(width * 0.032);
    const topBorder = Math.round(height * 0.032);
    const bottomMat = Math.round(height * 0.145);

    ctx.fillStyle = '#F5EFE4';
    ctx.fillRect(0, 0, width, topBorder);
    ctx.fillRect(0, 0, sideBorder, height);
    ctx.fillRect(width - sideBorder, 0, sideBorder, height);
    ctx.fillRect(0, height - bottomMat, width, bottomMat);

    ctx.strokeStyle = primary;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = Math.max(1.2, minDim * 0.0018);
    ctx.strokeRect(sideBorder, topBorder, width - sideBorder * 2, height - topBorder - bottomMat);
    ctx.globalAlpha = 1;

    const textY = height - Math.round(bottomMat * 0.56);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = primary;
    ctx.font = `600 ${Math.round(titleFontSize * 0.92)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(titleText, sideBorder + 12, textY);

    const rightMeta = [monogramText, dateText].filter(Boolean).join(' · ');
    if (rightMeta) {
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(rightMeta.toUpperCase(), width - sideBorder - 12, textY);
    }

    ctx.restore();
    return;
  }

  // SIGNATURE: borde fino, nombre y monograma discreto (88-90% área libre)
  const scrimH = Math.round(height * 0.14);
  const scrimGrad = isTop
    ? ctx.createLinearGradient(0, 0, 0, scrimH)
    : ctx.createLinearGradient(0, height - scrimH, 0, height);
  scrimGrad.addColorStop(0, isTop ? 'rgba(12, 16, 14, 0.65)' : 'rgba(12, 16, 14, 0)');
  scrimGrad.addColorStop(1, isTop ? 'rgba(12, 16, 14, 0)' : 'rgba(12, 16, 14, 0.72)');
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, isTop ? 0 : height - scrimH, width, scrimH);

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = Math.max(2, minDim * 0.0026);
  ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);
  ctx.globalAlpha = 1;

  // Monograma discreto arriba
  if (monogramText) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF8F3';
    ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(monogramText.toUpperCase(), width / 2, isTop ? height - padY - subFontSize * 1.4 : padY + subFontSize * 1.6);
  }

  const baseY = isTop ? padY + titleFontSize * 1.4 : height - padY - titleFontSize * 1.15;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FAF8F3';
  ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(titleText, width / 2, baseY);

  if (dateText) {
    ctx.fillStyle = accent;
    ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(dateText.toUpperCase(), width / 2, baseY + titleFontSize * 0.85);
  }

  ctx.restore();
}
