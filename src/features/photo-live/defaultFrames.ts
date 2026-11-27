import { PHOTO_FORMATS, type PhotoFrameDefinition } from './types';

/**
 * Marcos iniciales de referencia para Bodas, XV Años y Cumpleaños.
 * Se renderizan localmente en Canvas (sin dependencias CORS externas).
 */
export function getDefaultFramesForEvent(
  eventType: string,
  honorees: string,
): PhotoFrameDefinition[] {
  const cleanName = honorees.trim() || 'Nuestra Celebración';

  if (eventType === 'quinceanera') {
    return [
      {
        id: 'preset-xv-emerald-portrait',
        name: 'Esmeralda Real · Retrato',
        format: 'portrait_3_4',
        width: PHOTO_FORMATS.portrait_3_4.width,
        height: PHOTO_FORMATS.portrait_3_4.height,
        storagePath: null,
        presetStyle: 'xv_emerald',
        order: 1,
        active: true,
        safeArea: { topPct: 6, rightPct: 6, bottomPct: 16, leftPct: 6 },
        editableText: `Mis XV Años · ${cleanName}`,
        version: 1,
      },
      {
        id: 'preset-xv-story',
        name: 'Esmeralda Real · Historia 9:16',
        format: 'vertical_9_16',
        width: PHOTO_FORMATS.vertical_9_16.width,
        height: PHOTO_FORMATS.vertical_9_16.height,
        storagePath: null,
        presetStyle: 'xv_emerald',
        order: 2,
        active: true,
        safeArea: { topPct: 7, rightPct: 6, bottomPct: 15, leftPct: 6 },
        editableText: `XV · ${cleanName}`,
        version: 1,
      },
      {
        id: 'preset-xv-square',
        name: 'Destello Dorado · Cuadrado',
        format: 'square_1_1',
        width: PHOTO_FORMATS.square_1_1.width,
        height: PHOTO_FORMATS.square_1_1.height,
        storagePath: null,
        presetStyle: 'minimal_gold',
        order: 3,
        active: true,
        safeArea: { topPct: 5, rightPct: 5, bottomPct: 14, leftPct: 5 },
        editableText: cleanName,
        version: 1,
      },
    ];
  }

  if (eventType === 'birthday_vip') {
    return [
      {
        id: 'preset-gn-portrait',
        name: 'Golden Night · Gala Retrato',
        format: 'portrait_3_4',
        width: PHOTO_FORMATS.portrait_3_4.width,
        height: PHOTO_FORMATS.portrait_3_4.height,
        storagePath: null,
        presetStyle: 'birthday_gold',
        order: 1,
        active: true,
        safeArea: { topPct: 6, rightPct: 6, bottomPct: 16, leftPct: 6 },
        editableText: cleanName,
        version: 1,
      },
      {
        id: 'preset-gn-story',
        name: 'Golden Night · Vertical 9:16',
        format: 'vertical_9_16',
        width: PHOTO_FORMATS.vertical_9_16.width,
        height: PHOTO_FORMATS.vertical_9_16.height,
        storagePath: null,
        presetStyle: 'birthday_gold',
        order: 2,
        active: true,
        safeArea: { topPct: 7, rightPct: 6, bottomPct: 15, leftPct: 6 },
        editableText: cleanName,
        version: 1,
      },
      {
        id: 'preset-gn-landscape',
        name: 'Golden Night · Grupal 4:3',
        format: 'landscape_4_3',
        width: PHOTO_FORMATS.landscape_4_3.width,
        height: PHOTO_FORMATS.landscape_4_3.height,
        storagePath: null,
        presetStyle: 'birthday_gold',
        order: 3,
        active: true,
        safeArea: { topPct: 6, rightPct: 6, bottomPct: 16, leftPct: 6 },
        editableText: cleanName,
        version: 1,
      },
    ];
  }

  // Boda y otros eventos
  return [
    {
      id: 'preset-wed-ivory',
      name: 'Marfil & Oro · Retrato',
      format: 'portrait_3_4',
      width: PHOTO_FORMATS.portrait_3_4.width,
      height: PHOTO_FORMATS.portrait_3_4.height,
      storagePath: null,
      presetStyle: 'wedding_ivory',
      order: 1,
      active: true,
      safeArea: { topPct: 6, rightPct: 6, bottomPct: 16, leftPct: 6 },
      editableText: cleanName,
      version: 1,
    },
    {
      id: 'preset-wed-story',
      name: 'Romantic Cinema · Vertical 9:16',
      format: 'vertical_9_16',
      width: PHOTO_FORMATS.vertical_9_16.width,
      height: PHOTO_FORMATS.vertical_9_16.height,
      storagePath: null,
      presetStyle: 'wedding_ivory',
      order: 2,
      active: true,
      safeArea: { topPct: 7, rightPct: 6, bottomPct: 15, leftPct: 6 },
      editableText: cleanName,
      version: 1,
    },
    {
      id: 'preset-wed-square',
      name: 'Polaroid Editorial · Cuadrado',
      format: 'square_1_1',
      width: PHOTO_FORMATS.square_1_1.width,
      height: PHOTO_FORMATS.square_1_1.height,
      storagePath: null,
      presetStyle: 'minimal_gold',
      order: 3,
      active: true,
      safeArea: { topPct: 6, rightPct: 6, bottomPct: 17, leftPct: 6 },
      editableText: cleanName,
      version: 1,
    },
  ];
}

/**
 * Dibuja un marco editorial transparente en un Canvas 2D con texto personalizado y colores del evento.
 */
export function drawPresetFrameOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: PhotoFrameDefinition,
  theme: { primaryColor: string; accentColor: string },
) {
  const style = frame.presetStyle ?? 'wedding_ivory';
  const padX = Math.round(width * 0.045);
  const padY = Math.round(height * 0.045);
  const bottomBarH = Math.round(height * 0.125);

  const borderCol =
    style === 'birthday_gold'
      ? '#D4AF37'
      : style === 'xv_emerald'
        ? '#B99A61'
        : theme.accentColor || '#B99A61';

  const pillBg =
    style === 'birthday_gold'
      ? 'rgba(12, 14, 18, 0.84)'
      : style === 'xv_emerald'
        ? 'rgba(25, 59, 50, 0.86)'
        : 'rgba(250, 248, 243, 0.90)';

  const pillText =
    style === 'birthday_gold' || style === 'xv_emerald' ? '#FAF8F3' : '#193B32';

  // Doble marco fino elegante
  ctx.save();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = Math.max(3, Math.round(width * 0.004));
  ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);

  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.5, Math.round(width * 0.002));
  ctx.strokeRect(
    padX + 10,
    padY + 10,
    width - (padX + 10) * 2,
    height - (padY + 10) * 2,
  );
  ctx.globalAlpha = 1;

  // Banda inferior editorial con texto del evento
  const barY = height - padY - bottomBarH;
  ctx.fillStyle = pillBg;
  ctx.fillRect(padX + 12, barY, width - (padX + 12) * 2, bottomBarH - 12);

  ctx.fillStyle = pillText;
  const fontSize = Math.max(22, Math.round(width * 0.036));
  ctx.font = `600 ${fontSize}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    frame.editableText || 'AUREVIA',
    width / 2,
    barY + (bottomBarH - 12) / 2,
    width - padX * 4,
  );
  ctx.restore();
}
