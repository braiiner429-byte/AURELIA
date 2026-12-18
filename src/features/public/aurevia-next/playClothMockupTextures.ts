import * as THREE from 'three';

export type PlayClothSlideKind =
  | 'photo'
  | 'trivia'
  | 'dilemma'
  | 'four_moments'
  | 'live_podium';

export interface PlayClothSlideSpec {
  id: string;
  kind: PlayClothSlideKind;
  src: string;
  fallbackSrc: string;
  alt: string;
  objectPosition: string;
  title: string;
  subtitle: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadHtmlImage(src: string, fallbackSrc: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (src === fallbackSrc) {
        resolve(null);
        return;
      }
      const fb = new Image();
      fb.crossOrigin = 'anonymous';
      fb.onload = () => resolve(fb);
      fb.onerror = () => resolve(null);
      fb.src = fallbackSrc;
    };
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const ir = img.width / Math.max(1, img.height);
  const dr = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > dr) {
    sw = img.height * dr;
    sx = (img.width - sw) * 0.5;
  } else {
    sh = img.width / dr;
    sy = (img.height - sh) * 0.3;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Genera texturas editoriales del ecosistema Aurevia Play (Trivia, Gran Dilema,
 * Cuatro Momentos y Podio en Vivo) reutilizando únicamente fotografías existentes
 * del proyecto sobre la paleta oficial (#141210 / #FAF7F2 / #DFC69C / #B99A65).
 */
export async function buildPlayProductClothTexture(
  spec: PlayClothSlideSpec,
): Promise<THREE.CanvasTexture> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const W = 720;
  const H = 800;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Fondo editorial oscuro de Aurevia Play
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#1B1612');
  grad.addColorStop(0.55, '#120F0C');
  grad.addColorStop(1, '#090807');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Foto de base sutil con viñeta oscura
  const baseImg = await loadHtmlImage(spec.src, spec.fallbackSrc);
  if (baseImg) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    drawCoverImage(ctx, baseImg, 0, 0, W, H);
    ctx.restore();
  }

  const vignette = ctx.createLinearGradient(0, 0, 0, H);
  vignette.addColorStop(0, 'rgba(18,15,12,0.72)');
  vignette.addColorStop(0.5, 'rgba(18,15,12,0.58)');
  vignette.addColorStop(1, 'rgba(9,8,7,0.92)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // Marco fino champagne
  ctx.strokeStyle = 'rgba(185,154,101,0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  // Etiqueta superior editorial
  ctx.fillStyle = '#DFC69C';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AUREVIA PLAY · EXPERIENCIA EN VIVO', 56, 74);

  // Título del módulo
  ctx.fillStyle = '#FAF7F2';
  ctx.font = '300 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(spec.title, 56, 134);

  ctx.fillStyle = 'rgba(237,226,210,0.76)';
  ctx.font = '400 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(spec.subtitle, 56, 174);

  // Tarjeta mockup central según el tipo de experiencia Play
  if (spec.kind === 'trivia') {
    drawRoundedRect(ctx, 56, 224, W - 112, 496, 28);
    ctx.fillStyle = 'rgba(26,22,18,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(223,198,156,0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#B99A65';
    ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('PREGUNTA 01 · +300 PTS', 92, 278);

    ctx.fillStyle = '#FAF7F2';
    ctx.font = '400 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('¿Dónde comenzó esta historia?', 92, 330);

    const opts = [
      { label: 'A · En un café frente al mar', active: true },
      { label: 'B · Durante un concierto de verano', active: false },
      { label: 'C · En un viaje por carretera', active: false },
    ];
    opts.forEach((opt, i) => {
      const oy = 376 + i * 96;
      drawRoundedRect(ctx, 92, oy, W - 184, 74, 16);
      ctx.fillStyle = opt.active ? '#DFC69C' : 'rgba(250,247,242,0.06)';
      ctx.fill();
      ctx.strokeStyle = opt.active ? '#DFC69C' : 'rgba(217,200,179,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = opt.active ? '#080808' : '#FAF7F2';
      ctx.font = `${opt.active ? 700 : 500} 21px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(opt.label, 120, oy + 45);
    });
  } else if (spec.kind === 'dilemma') {
    const secondImg = await loadHtmlImage(
      '/images/editorial/demo-wedding-cover.webp',
      '/images/editorial/demo-wedding-cover.jpg',
    );
    const cards = [
      { label: 'Playa al atardecer', pct: '68%', win: true, img: baseImg },
      { label: 'Refugio en montaña', pct: '32%', win: false, img: secondImg ?? baseImg },
    ];
    cards.forEach((c, i) => {
      const cx = 56 + i * 316;
      drawRoundedRect(ctx, cx, 232, 292, 476, 24);
      ctx.fillStyle = 'rgba(26,22,18,0.94)';
      ctx.fill();
      ctx.strokeStyle = c.win ? '#DFC69C' : 'rgba(217,200,179,0.28)';
      ctx.lineWidth = c.win ? 2.5 : 1.5;
      ctx.stroke();

      if (c.img) {
        ctx.save();
        drawRoundedRect(ctx, cx + 14, 246, 264, 286, 16);
        ctx.clip();
        drawCoverImage(ctx, c.img, cx + 14, 246, 264, 286);
        ctx.restore();
      }

      ctx.fillStyle = '#FAF7F2';
      ctx.font = '500 24px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(c.label, cx + 22, 578);

      ctx.fillStyle = c.win ? '#DFC69C' : 'rgba(237,226,210,0.6)';
      ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(c.pct, cx + 22, 646);

      // Barra de votos
      drawRoundedRect(ctx, cx + 22, 668, 248, 10, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      drawRoundedRect(ctx, cx + 22, 668, c.win ? 172 : 84, 10, 5);
      ctx.fillStyle = c.win ? '#DFC69C' : '#876637';
      ctx.fill();
    });
  } else if (spec.kind === 'four_moments') {
    const missionPaths = [
      '/images/editorial/demo-wedding-cover.jpg',
      '/images/editorial/wedding-moment-1.jpg',
      '/images/editorial/wedding-moment-2.jpg',
      '/images/editorial/hero-celebration.jpg',
    ];
    const labels = ['01 · La llegada', '02 · El brindis', '03 · El baile', '04 · Hora loca'];
    const imgs = await Promise.all(missionPaths.map((p) => loadHtmlImage(p, p)));

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const mx = 56 + col * 316;
      const my = 228 + row * 246;
      drawRoundedRect(ctx, mx, my, 292, 224, 20);
      ctx.fillStyle = '#181410';
      ctx.fill();
      ctx.strokeStyle = 'rgba(185,154,101,0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const mImg = imgs[i];
      if (mImg) {
        ctx.save();
        drawRoundedRect(ctx, mx + 10, my + 10, 272, 162, 14);
        ctx.clip();
        drawCoverImage(ctx, mImg, mx + 10, my + 10, 272, 162);
        ctx.restore();
      }

      ctx.fillStyle = '#DFC69C';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(labels[i], mx + 18, my + 204);
    }
  } else {
    // live_podium: Ranking y proyección en Aurevia Live
    drawRoundedRect(ctx, 56, 224, W - 112, 496, 28);
    ctx.fillStyle = 'rgba(20,17,14,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(223,198,156,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#DFC69C';
    ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('PODIO OFICIAL · PROYECCIÓN AUREVIA LIVE', 92, 278);

    const rows = [
      { pos: '1°', name: 'Camila R.', pts: '1.850 pts', gold: true },
      { pos: '2°', name: 'Mateo G.', pts: '1.620 pts', gold: false },
      { pos: '3°', name: 'Sofía V.', pts: '1.490 pts', gold: false },
    ];
    rows.forEach((r, i) => {
      const ry = 324 + i * 116;
      drawRoundedRect(ctx, 92, ry, W - 184, 92, 18);
      ctx.fillStyle = r.gold ? 'rgba(223,198,156,0.18)' : 'rgba(250,247,242,0.05)';
      ctx.fill();
      ctx.strokeStyle = r.gold ? '#DFC69C' : 'rgba(217,200,179,0.22)';
      ctx.lineWidth = r.gold ? 2 : 1.2;
      ctx.stroke();

      ctx.fillStyle = '#DFC69C';
      ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(r.pos, 122, ry + 57);

      ctx.fillStyle = '#FAF7F2';
      ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(r.name, 190, ry + 56);

      ctx.fillStyle = r.gold ? '#DFC69C' : 'rgba(237,226,210,0.78)';
      ctx.textAlign = 'right';
      ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(r.pts, W - 122, ry + 56);
      ctx.textAlign = 'left';
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
