import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { printFormats, type PrintDesign, type PrintFormat } from './printStudioCatalog';

export interface PrintArtwork {
  name: string;
  monogram: string;
  date: string;
  category: string;
  title: string;
  note: string;
  action: string;
  primary: string;
  paper: string;
  accent: string;
  heading: string;
  body: string;
  cover: string;
}

const font = (name: string, fallback: string) => `"${name.replace(/["\\]/g, '')}", ${fallback}`;

export async function prepareArtwork(art: PrintArtwork, target: string | null) {
  const qr = target ? document.createElement('canvas') : null;
  const cover = new Image();
  const loadCover = async () => {
    if (!art.cover) return null;
    cover.crossOrigin = 'anonymous';
    cover.src = art.cover;
    try { await cover.decode(); return cover; } catch { return null; }
  };
  const [, photo] = await Promise.all([
    qr && target ? QRCode.toCanvas(qr, target, { scale: 12, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#201A17', light: '#FFFFFF' } }) : null,
    loadCover(),
    document.fonts.load(`28px ${font(art.heading, 'Georgia')}`).catch(() => []),
    document.fonts.load(`15px ${font(art.body, 'sans-serif')}`).catch(() => []),
  ]);
  return { qr, photo };
}

function textBlock(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, width: number, size: number, face: string, lines = 2, weight = 400) {
  if (!value) return;
  const wrap = () => {
    const rows: string[] = [];
    let row = '';
    for (const word of value.split(/\s+/)) {
      const next = row ? `${row} ${word}` : word;
      if (row && ctx.measureText(next).width > width) { rows.push(row); row = word; }
      else row = next;
    }
    if (row) rows.push(row);
    return rows;
  };
  let rows: string[];
  do {
    ctx.font = `${weight} ${size}px ${face}`;
    rows = wrap();
    if (rows.length <= lines) break;
    size *= 0.9;
  } while (size > 8);
  rows.slice(0, lines).forEach((row, i) => ctx.fillText(row, x, y + size * 1.12 * i, width));
}

function drawOrnament(ctx: CanvasRenderingContext2D, design: PrintDesign, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  switch (design.ornament) {
    case 'arch':
      ctx.moveTo(-32, 22); ctx.bezierCurveTo(-32, -38, 32, -38, 32, 22);
      ctx.moveTo(-24, 22); ctx.bezierCurveTo(-24, -28, 24, -28, 24, 22);
      break;
    case 'leaves':
      ctx.moveTo(-40, 18); ctx.quadraticCurveTo(-12, -23, 37, -17);
      for (let i = 0; i < 5; i++) {
        ctx.moveTo(-30 + i * 13, 8 - i * 5);
        ctx.quadraticCurveTo(-38 + i * 15, -26 + i * 5, -16 + i * 13, -i * 5);
      }
      break;
    case 'diamond':
      ctx.moveTo(0, -25); ctx.lineTo(34, 0); ctx.lineTo(0, 25); ctx.lineTo(-34, 0); ctx.closePath();
      ctx.moveTo(-55, 0); ctx.lineTo(-42, 0); ctx.moveTo(42, 0); ctx.lineTo(55, 0);
      break;
    case 'orbit':
      ctx.ellipse(0, 0, 42, 17, -0.3, 0, Math.PI * 2);
      ctx.moveTo(28, 0); ctx.ellipse(0, 0, 28, 12, 0.3, 0, Math.PI * 2);
      break;
    case 'rays':
      for (let i = 0; i <= 8; i++) {
        const theta = Math.PI + i * Math.PI / 8;
        ctx.moveTo(Math.cos(theta) * 17, Math.sin(theta) * 17);
        ctx.lineTo(Math.cos(theta) * 36, Math.sin(theta) * 36);
      }
      break;
    case 'rule':
      ctx.moveTo(-52, -4); ctx.lineTo(52, -4); ctx.moveTo(-35, 5); ctx.lineTo(35, 5);
  }
  ctx.stroke();
  ctx.restore();
}

type Prepared = Awaited<ReturnType<typeof prepareArtwork>>;

function paintPiece(ctx: CanvasRenderingContext2D, w: number, h: number, art: PrintArtwork, design: PrintDesign, { photo, qr }: Prepared) {
  const u = Math.min(w, h) / 600;
  const side = w / h > 1.16;
  const x = side ? w * (design.layout === 'column' ? 0.15 : 0.29) : w * (design.layout === 'column' ? 0.13 : 0.5);
  const left = design.layout === 'column';
  const limit = side ? w * (left ? 0.43 : 0.46) : w * (left ? 0.74 : 0.80);
  const heading = font(art.heading, 'Georgia, serif');
  const body = font(art.body, 'Arial, sans-serif');
  const photoBand = design.layout === 'portrait';
  const fill = ctx.createLinearGradient(0, 0, w, h);
  fill.addColorStop(0, art.paper);
  fill.addColorStop(1, '#FFFDFA');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = design.tint;
  if (photoBand) {
    ctx.fillRect(0, 0, w, h * (side ? 1 : 0.33));
  } else if (left) {
    ctx.fillRect(0, 0, w * (side ? 0.61 : 0.1), h);
    ctx.beginPath();
    ctx.ellipse(w * 0.98, h * 0.14, w * 0.31, h * 0.25, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(0, h * 0.12, w, h * 0.19);
    ctx.fillRect(0, h * 0.86, w, h * 0.14);
  }
  ctx.restore();

  if (photoBand && photo) {
    const bw = w * (side ? 0.36 : 0.76);
    const bh = h * (side ? 0.30 : 0.22);
    const bx = side ? w * 0.61 : (w - bw) / 2;
    const by = h * (side ? 0.06 : 0.045);
    const ratio = Math.max(bw / photo.width, bh / photo.height);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, [bw * 0.14, bw * 0.14, 0, 0]);
    ctx.clip();
    ctx.drawImage(photo, bx + (bw - photo.width * ratio) / 2, by + (bh - photo.height * ratio) / 2, photo.width * ratio, photo.height * ratio);
    ctx.restore();
  }

  ctx.strokeStyle = art.accent;
  ctx.lineWidth = 1.25 * u;
  if (!left) ctx.strokeRect(w * 0.032, h * 0.032, w * 0.936, h * 0.936);
  else ctx.strokeRect(w * 0.09, h * 0.06, u, h * 0.88);
  if (!photoBand || !photo || side) drawOrnament(ctx, design, x + (left ? u * 38 : 0), h * (side ? 0.19 : 0.13), u);

  ctx.textAlign = left ? 'left' : 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = art.primary;
  const detailY = side ? 0.28 : photoBand ? 0.285 : 0.18;
  textBlock(ctx, [art.category, art.monogram].filter(Boolean).join('  ·  ').toLocaleUpperCase('es-CO'), x, h * detailY, limit, 16 * u, body, 1, 600);
  textBlock(ctx, art.name, x, h * (detailY + 0.055), limit, (side ? 49 : 43) * u, heading, 2, 600);
  textBlock(ctx, art.date, x, h * (side ? 0.53 : photoBand ? 0.47 : 0.38), limit, 16 * u, body, 1);
  textBlock(ctx, art.title, x, h * (side ? 0.61 : photoBand ? 0.52 : 0.44), limit, (side ? 30 : 27) * u, heading, 2, 600);

  const availableQr = Math.floor(Math.min(w * (side ? 0.30 : 0.43), h * (side ? photoBand && photo ? 0.48 : 0.58 : photoBand ? 0.225 : 0.27)));
  const modules = qr ? qr.width / 12 : 1;
  const qrSize = Math.floor(availableQr / modules) * modules;
  const qrX = Math.round(w * (side ? 0.79 : 0.5) - qrSize / 2);
  const qrY = Math.round(h * (side ? photoBand && photo ? 0.38 : 0.20 : photoBand ? 0.64 : 0.56));
  if (qr) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, qrX, qrY, qrSize, qrSize);
    ctx.imageSmoothingEnabled = true;
  } else {
    ctx.setLineDash([5 * u, 5 * u]); ctx.strokeRect(qrX, qrY, qrSize, qrSize); ctx.setLineDash([]);
  }
  textBlock(ctx, art.note, x, h * (side ? 0.76 : 0.875), limit, 16 * u, body, 2);
  textBlock(ctx, art.action.toLocaleUpperCase('es-CO'), x, h * (side ? 0.89 : 0.937), limit, 13 * u, body, 1, 700);
}

export function renderPrintCanvas(canvas: HTMLCanvasElement, art: PrintArtwork, design: PrintDesign, format: PrintFormat, prepared: Prepared, options: { cut?: boolean; single?: boolean; thumbnail?: boolean } = {}) {
  const spec = printFormats[format];
  const [columns, rows] = spec.grid;
  const gap = Math.round(spec.pixels[0] * 0.029);
  const cellW = Math.floor((spec.pixels[0] - gap * (columns + 1)) / columns);
  const cellH = Math.floor((spec.pixels[1] - gap * (rows + 1)) / rows);
  const single = options.single || options.thumbnail;
  const scale = options.thumbnail ? 0.19 : 1;
  canvas.width = Math.round((single ? cellW : spec.pixels[0]) * scale);
  canvas.height = Math.round((single ? cellH : spec.pixels[1]) * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no puede preparar la pieza gráfica.');
  ctx.scale(scale, scale);
  if (single) { paintPiece(ctx, cellW, cellH, art, design, prepared); return; }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      ctx.save();
      ctx.translate(gap + col * (cellW + gap), gap + row * (cellH + gap));
      paintPiece(ctx, cellW, cellH, art, design, prepared);
      ctx.restore();
    }
  }
  if (!options.cut) return;
  ctx.strokeStyle = '#8F857A';
  ctx.lineWidth = 2;
  for (let row = 0; row <= rows; row++) {
    const y = gap + row * (cellH + gap) - gap / 2;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(gap * 0.8, y);
    ctx.moveTo(canvas.width - gap * 0.8, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  for (let col = 0; col <= columns; col++) {
    const x = gap + col * (cellW + gap) - gap / 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, gap * 0.8);
    ctx.moveTo(x, canvas.height - gap * 0.8); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
}

export async function exportPrintPng(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) =>
    value ? resolve(value) : reject(new Error('No se pudo codificar la imagen.')), 'image/png'));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const src = new DataView(bytes.buffer);
  const density = new Uint8Array(21);
  const fields = new DataView(density.buffer);
  fields.setUint32(0, 9);
  density.set([112, 72, 89, 115], 4); // pHYs
  fields.setUint32(8, 11811);
  fields.setUint32(12, 11811);
  density[16] = 1;
  let crc = 0xffffffff;
  for (const byte of density.subarray(4, 17)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  fields.setUint32(17, crc ^ 0xffffffff);
  const headerEnd = 20 + src.getUint32(8);
  const chunks = [bytes.subarray(0, headerEnd), density];
  for (let offset = headerEnd; offset < bytes.length;) {
    const end = offset + src.getUint32(offset) + 12;
    if (src.getUint32(offset + 4) !== 0x70485973) chunks.push(bytes.subarray(offset, end));
    offset = end;
  }
  return new Blob(chunks, { type: 'image/png' });
}

export function exportPrintPdf(canvas: HTMLCanvasElement, format: PrintFormat) {
  const [width, height] = printFormats[format].mm;
  const pdf = new jsPDF({ unit: 'mm', orientation: width > height ? 'landscape' : 'portrait', format: [width, height], compress: true });
  pdf.addImage(canvas, 'PNG', 0, 0, width, height);
  return pdf;
}
