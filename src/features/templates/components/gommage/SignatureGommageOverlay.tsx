import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { AureviaLivingBackground } from '@/components/cinematic/AureviaLivingBackground';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { InvitationConfig } from '@/types/template.types';
import { sampleGlyphOrLogo, type GommageSampleResult } from './gommageSampler';

interface SignatureGommageOverlayProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  onEnter: (withSound: boolean) => void;
}

type GommageTier = 'webgpu' | 'canvas2d' | 'light';

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [197, 160, 89];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function isDarkColor(hex: string): boolean {
  const [r, g, b] = hexToRgbTuple(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

export function SignatureGommageOverlay({
  config,
  signedUrls,
  onEnter,
}: SignatureGommageOverlayProps) {
  const { reducedMotion } = useMotionPreferences();
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const welcomeNameRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const [tier, setTier] = useState<GommageTier>(reducedMotion ? 'light' : 'canvas2d');
  const [phase, setPhase] = useState<'idle' | 'animating'>('idle');
  const [sampleReady, setSampleReady] = useState(false);

  const sampleRef = useRef<GommageSampleResult | null>(null);
  const cleanupGpuRef = useRef<(() => void) | null>(null);
  const animRafRef = useRef<number>(0);
  const finishedRef = useRef(false);

  const motion = config.motion;
  const durationMs = Math.max(2200, Math.min(6000, motion?.introDurationMs ?? 3500));
  const elementMode = motion?.gommageElement ?? 'monogram';
  const intensity = motion?.gommageIntensity ?? 'elegante';

  const bg = config.theme.backgroundColor;
  const accent = config.theme.accentColor || '#B99A65';
  const secondary = config.theme.secondaryColor || '#E5D2B8';
  const primary = config.theme.primaryColor || '#342D27';
  const textColor = config.theme.textColor || '#342D27';
  const darkBg = isDarkColor(bg);

  const hasAudio = Boolean(
    config.audio?.enabled && (config.audio.customTrackPath || config.audio.trackId),
  );

  const displayTarget = useMemo(() => {
    if (motion?.introHeadline?.trim()) return motion.introHeadline.trim();
    if (elementMode === 'name') return config.honorees || config.title || 'Aurevia';
    return config.monogram?.trim() || config.honorees || config.title || 'A';
  }, [motion?.introHeadline, elementMode, config.honorees, config.title, config.monogram]);

  const logoUrl =
    elementMode === 'logo' && config.logoPath ? signedUrls[config.logoPath] : undefined;

  const allowPetals =
    config.templateCategory === 'wedding' ||
    config.templateCategory === 'quinceanera' ||
    config.templateCategory === 'baby_shower';

  // Presupuesto de partículas adaptado a dispositivo e intensidad
  const particleBudget = useMemo(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const base = intensity === 'sutil' ? 750 : intensity === 'deslumbrante' ? 1900 : 1300;
    return isMobile ? Math.round(base * 0.5) : base;
  }, [intensity]);

  // Preparar textura / muestreo dinámico del monograma, nombre o logotipo
  useEffect(() => {
    let cancelled = false;
    setSampleReady(false);

    sampleGlyphOrLogo({
      text: displayTarget,
      fontFamily: config.theme.fontHeading || 'Cormorant Garamond',
      color: darkBg ? secondary : primary,
      accentColor: accent,
      logoUrl,
      allowPetals,
      maxParticles: particleBudget,
    }).then((result) => {
      if (cancelled) return;
      sampleRef.current = result;
      setSampleReady(true);

      // Pintar estado inicial limpio en Canvas 2D
      const c2d = canvas2dRef.current;
      if (c2d) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = c2d.clientWidth || 760;
        const h = c2d.clientHeight || 340;
        c2d.width = Math.round(w * dpr);
        c2d.height = Math.round(h * dpr);
        const ctx = c2d.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);
          const scale = Math.min(w / result.canvas.width, h / result.canvas.height);
          const dw = result.canvas.width * scale;
          const dh = result.canvas.height * scale;
          ctx.drawImage(result.canvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    displayTarget,
    config.theme.fontHeading,
    darkBg,
    secondary,
    primary,
    accent,
    logoUrl,
    allowPetals,
    particleBudget,
  ]);

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(animRafRef.current);
      cleanupGpuRef.current?.();
      cleanupGpuRef.current = null;
    };
  }, []);

  const completeOpening = (withSound: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    window.cancelAnimationFrame(animRafRef.current);
    cleanupGpuRef.current?.();
    cleanupGpuRef.current = null;
    onEnter(withSound);
  };

  // Nivel B: Motor Canvas 2D compatible (Safari / Chrome móvil / fallback sin WebGPU)
  const runCanvas2DGommage = (withSound: boolean) => {
    const c2d = canvas2dRef.current;
    const sample = sampleRef.current;
    if (!c2d || !sample) {
      completeOpening(withSound);
      return;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    c2d.width = Math.round(vw * dpr);
    c2d.height = Math.round(vh * dpr);
    c2d.style.position = 'fixed';
    c2d.style.inset = '0';
    c2d.style.width = '100vw';
    c2d.style.height = '100vh';
    const ctx = c2d.getContext('2d');
    if (!ctx) {
      completeOpening(withSound);
      return;
    }

    // Buffer fuera de pantalla para disolver píxeles reales del glifo
    const dissolveCanvas = document.createElement('canvas');
    dissolveCanvas.width = sample.canvas.width;
    dissolveCanvas.height = sample.canvas.height;
    const dCtx = dissolveCanvas.getContext('2d', { willReadFrequently: true });
    const origCtx = sample.canvas.getContext('2d', { willReadFrequently: true });
    if (!dCtx || !origCtx) {
      completeOpening(withSound);
      return;
    }

    const origImg = origCtx.getImageData(0, 0, sample.canvas.width, sample.canvas.height);
    const workImg = dCtx.createImageData(sample.canvas.width, sample.canvas.height);
    const [ar, ag, ab] = hexToRgbTuple(accent);
    const [sr, sg, sb] = hexToRgbTuple(secondary);

    const startTime = performance.now();

    const frame = (now: number) => {
      if (finishedRef.current) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);

      // Fase 01 (0–17%): Activación y destello sobre el monograma
      if (sheenRef.current) {
        const sheenT = Math.min(1, t / 0.18);
        sheenRef.current.style.opacity = String(t < 0.22 ? Math.sin(sheenT * Math.PI) * 0.85 : 0);
      }

      // Fase 02 (9–60%): Progreso de disolución Gommage [0..1]
      const gommageP = Math.max(0, Math.min(1, (t - 0.08) / 0.52));

      // Fase 03 (36–83%): Desvanecimiento progresivo del fondo para revelar la portada
      if (backdropRef.current) {
        const bgFade = Math.max(0, Math.min(1, (t - 0.36) / 0.48));
        backdropRef.current.style.opacity = String(1 - bgFade);
      }

      // Fase 04 (57–92%): Aparición suave del nombre protagonista sobre la escena revelada
      if (welcomeNameRef.current) {
        const nameIn = Math.max(0, Math.min(1, (t - 0.56) / 0.22));
        const nameOut = Math.max(0, Math.min(1, (t - 0.86) / 0.14));
        welcomeNameRef.current.style.opacity = String(nameIn * (1 - nameOut));
        welcomeNameRef.current.style.transform = `translate3d(0, ${(1 - nameIn) * 14}px, 0)`;
      }

      // Actualizar máscara de disolución sobre el lienzo del glifo
      const gw = sample.gridW;
      const gh = sample.gridH;
      const w = sample.canvas.width;
      const h = sample.canvas.height;
      const src = origImg.data;
      const dst = workImg.data;
      const edgeBand = 0.085;

      for (let py = 0; py < h; py++) {
        const gy = Math.min(gh - 1, Math.floor((py / h) * gh));
        for (let px = 0; px < w; px++) {
          const i = (py * w + px) * 4;
          const a = src[i + 3];
          if (a === 0) {
            dst[i + 3] = 0;
            continue;
          }
          const gx = Math.min(gw - 1, Math.floor((px / w) * gw));
          const thr = sample.noiseGrid[gy * gw + gx];
          const diff = thr - gommageP;
          if (diff <= 0) {
            dst[i + 3] = 0;
          } else if (diff < edgeBand) {
            const edgeFactor = diff / edgeBand;
            dst[i] = Math.round(src[i] * edgeFactor + ar * (1 - edgeFactor));
            dst[i + 1] = Math.round(src[i + 1] * edgeFactor + ag * (1 - edgeFactor));
            dst[i + 2] = Math.round(src[i + 2] * edgeFactor + ab * (1 - edgeFactor));
            dst[i + 3] = Math.round(a * edgeFactor);
          } else {
            dst[i] = src[i];
            dst[i + 1] = src[i + 1];
            dst[i + 2] = src[i + 2];
            dst[i + 3] = a;
          }
        }
      }
      dCtx.putImageData(workImg, 0, 0);

      // Dibujar glifo disolviéndose + partículas sincronizadas desde las letras
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const maxBoxW = Math.min(vw * 0.86, 620);
      const scale = Math.min(maxBoxW / w, 240 / h);
      const dw = w * scale;
      const dh = h * scale;
      const ox = (vw - dw) / 2;
      const oy = (vh - dh) / 2 - 24;

      if (gommageP < 0.99) {
        ctx.drawImage(dissolveCanvas, ox, oy, dw, dh);
      }

      // Emisión sincronizada de polvo luminoso y pétalos desde el borde de disolución
      ctx.save();
      ctx.globalCompositeOperation = darkBg ? 'lighter' : 'source-over';
      const windX = vw * 0.28;
      const windY = -vh * 0.24;

      for (let idx = 0; idx < sample.particles.length; idx++) {
        const p = sample.particles[idx];
        const lifeRaw = gommageP - p.threshold;
        if (lifeRaw <= 0) continue;
        const life = Math.min(1, lifeRaw * 2.1 * p.speed);
        if (life >= 1) continue;

        const alpha = Math.sin(life * Math.PI) * (intensity === 'sutil' ? 0.68 : 0.92);
        const startX = ox + p.nx * dw;
        const startY = oy + p.ny * dh;
        const swirl = Math.sin(life * 5.2 + p.phase) * 26 * p.depth;
        const px = startX + p.vx * life * windX * p.depth + swirl;
        const py = startY + p.vy * life * Math.abs(windY) * p.depth + Math.cos(life * 4 + p.phase) * 12;

        if (p.kind === 2) {
          // Pétalo estilizado
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.phase + life * 2.6);
          ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${alpha * 0.88})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 1) {
          // Destello / fragmento metálico
          ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Polvo luminoso suave
          ctx.fillStyle = `rgba(255, 248, 232, ${alpha * 0.85})`;
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (t < 1) {
        animRafRef.current = window.requestAnimationFrame(frame);
      } else {
        completeOpening(withSound);
      }
    };

    animRafRef.current = window.requestAnimationFrame(frame);
  };

  // Nivel A: Intento progresivo WebGPU + TSL con fallback automático a Nivel B
  const tryStartWebGpu = async (withSound: boolean): Promise<boolean> => {
    if (
      typeof navigator === 'undefined' ||
      !('gpu' in navigator) ||
      !canvasHostRef.current ||
      !sampleRef.current
    ) {
      return false;
    }

    try {
      const adapter = await Promise.race([
        (navigator as Navigator & { gpu: { requestAdapter: () => Promise<unknown> } }).gpu.requestAdapter(),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 500)),
      ]);
      if (!adapter) return false;

      const [THREE_GPU, TSL] = await Promise.all([
        import('three/webgpu'),
        import('three/tsl'),
      ]);

      const host = canvasHostRef.current;
      const sample = sampleRef.current;
      if (!host || !sample || finishedRef.current) return false;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const renderer = new THREE_GPU.WebGPURenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(vw, vh);
      await renderer.init();

      if (finishedRef.current) {
        renderer.dispose();
        return true;
      }

      renderer.domElement.style.position = 'fixed';
      renderer.domElement.style.inset = '0';
      renderer.domElement.style.pointerEvents = 'none';
      host.appendChild(renderer.domElement);

      const scene = new THREE_GPU.Scene();
      const camera = new THREE_GPU.PerspectiveCamera(42, vw / vh, 0.1, 100);
      camera.position.z = 5;

      const uProgress = TSL.uniform(0);
      const tex = new THREE_GPU.CanvasTexture(sample.canvas);
      tex.needsUpdate = true;

      // Material TSL del glifo con ruido procedural y borde dorado de disolución
      const glyphGeo = new THREE_GPU.PlaneGeometry(3.4, 1.52);
      const glyphMat = new THREE_GPU.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
      const uvNode = TSL.uv();
      const sampled = TSL.texture(tex, uvNode);
      const nVal = TSL.mx_noise_float(uvNode.mul(6.5)).mul(0.5).add(0.5);
      const thr = nVal.mul(0.68).add(uvNode.x.mul(0.32));
      const mask = TSL.smoothstep(uProgress.sub(0.06), uProgress.add(0.06), thr);
      const edge = TSL.smoothstep(uProgress.sub(0.09), uProgress, thr).sub(mask).max(0);
      const accentCol = TSL.color(accent);
      glyphMat.colorNode = TSL.mix(sampled.rgb, accentCol, edge.mul(0.9));
      glyphMat.opacityNode = sampled.a.mul(mask);

      const glyphMesh = new THREE_GPU.Mesh(glyphGeo, glyphMat);
      scene.add(glyphMesh);

      // Partículas instanciadas nacidas en las coordenadas del glifo
      const count = sample.particles.length;
      const pGeo = new THREE_GPU.PlaneGeometry(0.024, 0.024);
      const pMat = new THREE_GPU.MeshBasicNodeMaterial({
        color: accent,
        transparent: true,
        depthWrite: false,
      });
      const instMesh = new THREE_GPU.InstancedMesh(pGeo, pMat, Math.max(1, count));
      const dummy = new THREE_GPU.Object3D();
      scene.add(instMesh);

      const startTime = performance.now();
      let active = true;

      cleanupGpuRef.current = () => {
        active = false;
        glyphGeo.dispose();
        glyphMat.dispose();
        pGeo.dispose();
        pMat.dispose();
        tex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };

      const renderLoop = (now: number) => {
        if (!active || finishedRef.current) return;
        const t = Math.min(1, (now - startTime) / durationMs);
        const gommageP = Math.max(0, Math.min(1, (t - 0.08) / 0.52));
        uProgress.value = gommageP;

        if (backdropRef.current) {
          const bgFade = Math.max(0, Math.min(1, (t - 0.36) / 0.48));
          backdropRef.current.style.opacity = String(1 - bgFade);
        }
        if (welcomeNameRef.current) {
          const nameIn = Math.max(0, Math.min(1, (t - 0.56) / 0.22));
          const nameOut = Math.max(0, Math.min(1, (t - 0.86) / 0.14));
          welcomeNameRef.current.style.opacity = String(nameIn * (1 - nameOut));
        }

        for (let i = 0; i < count; i++) {
          const p = sample.particles[i];
          const lifeRaw = gommageP - p.threshold;
          if (lifeRaw <= 0 || lifeRaw * 2.1 * p.speed >= 1) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            instMesh.setMatrixAt(i, dummy.matrix);
            continue;
          }
          const life = lifeRaw * 2.1 * p.speed;
          const x0 = (p.nx - 0.5) * 3.4;
          const y0 = (0.5 - p.ny) * 1.52;
          dummy.position.set(
            x0 + p.vx * life * 1.2 * p.depth,
            y0 - p.vy * life * 0.9 * p.depth,
            (p.depth - 0.5) * 1.4,
          );
          const s = Math.sin(life * Math.PI) * p.size * 0.45;
          dummy.scale.set(p.kind === 2 ? s * 1.6 : s, s, s);
          dummy.rotation.z = p.phase + life * 2.4;
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
        }
        instMesh.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);

        if (t < 1) {
          animRafRef.current = window.requestAnimationFrame(renderLoop);
        } else {
          completeOpening(withSound);
        }
      };

      setTier('webgpu');
      animRafRef.current = window.requestAnimationFrame(renderLoop);
      return true;
    } catch {
      return false;
    }
  };

  const handleOpen = async (withSound: boolean) => {
    if (phase === 'animating') return;

    if (reducedMotion || tier === 'light') {
      completeOpening(withSound);
      return;
    }

    setPhase('animating');

    // Tiempo máximo de seguridad para no bloquear nunca la invitación
    const safetyTimer = window.setTimeout(() => completeOpening(withSound), durationMs + 1400);
    const prevCleanup = cleanupGpuRef.current;
    cleanupGpuRef.current = () => {
      window.clearTimeout(safetyTimer);
      prevCleanup?.();
    };

    // Intento automático Nivel A (WebGPU + TSL) -> Nivel B (Canvas 2D) -> Nivel C
    const usedWebGpu = await tryStartWebGpu(withSound);
    if (!usedWebGpu && !finishedRef.current) {
      setTier('canvas2d');
      runCanvas2DGommage(withSound);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 py-10"
      style={{ color: textColor }}
    >
      {/* Fondo de apertura que se desvanece progresivamente en Fase 03 */}
      <div
        ref={backdropRef}
        className="pointer-events-none absolute inset-0"
        style={{ backgroundColor: bg }}
      >
        <AureviaLivingBackground config={config} className="!absolute inset-0 z-0" />
        <div
          ref={sheenRef}
          className="absolute inset-0 opacity-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${accent}44 0%, transparent 62%)`,
          }}
        />
      </div>

      {/* Host de renderizado Nivel A (WebGPU) */}
      <div ref={canvasHostRef} className="pointer-events-none relative z-10" />

      {/* Lienzo Nivel B (Canvas 2D) + estado inicial */}
      <div
        className={`relative z-20 flex w-full max-w-xl flex-col items-center text-center transition-opacity duration-500 ${
          tier === 'webgpu' && phase === 'animating' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {phase === 'idle' && (
          <p
            className="mb-4 text-[10px] font-semibold uppercase tracking-[0.35em] opacity-80"
            style={{ color: accent }}
          >
            {config.title || 'Invitación Exclusiva'}
          </p>
        )}

        <div className="relative flex h-[170px] w-full max-w-[620px] items-center justify-center sm:h-[220px]">
          <canvas
            ref={canvas2dRef}
            aria-label={displayTarget}
            className={`h-full w-full ${!sampleReady ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
          />
          {!sampleReady && (
            <span
              className="font-serif text-4xl font-medium tracking-wider sm:text-6xl"
              style={{
                color: darkBg ? secondary : primary,
                fontFamily: `"${config.theme.fontHeading}", Georgia, serif`,
              }}
            >
              {displayTarget}
            </span>
          )}
        </div>

        {/* Nombre de bienvenida revelado en Fase 04 */}
        <div
          ref={welcomeNameRef}
          className="pointer-events-none mt-4 opacity-0"
        >
          <p
            className="font-serif text-2xl font-light tracking-wide sm:text-4xl"
            style={{
              color: darkBg ? secondary : primary,
              fontFamily: `"${config.theme.fontHeading}", Georgia, serif`,
            }}
          >
            {config.honorees || config.title}
          </p>
        </div>

        {/* Controles iniciales antes de activar Gommage */}
        {phase === 'idle' && (
          <div className="mt-8 flex flex-col items-center gap-3">
            {hasAudio ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] shadow-lg transition hover:scale-[1.02]"
                  style={{ backgroundColor: accent, color: '#FFFDFA' }}
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Abrir con música</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleOpen(false)}
                  className="inline-flex items-center gap-2 rounded-full border px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] transition hover:opacity-80"
                  style={{ borderColor: `${accent}66`, color: textColor }}
                >
                  <VolumeX className="h-4 w-4" />
                  <span>Abrir sin música</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleOpen(false)}
                className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] shadow-lg transition hover:scale-[1.02]"
                style={{ backgroundColor: accent, color: '#FFFDFA' }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Abrir invitación</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => completeOpening(false)}
              className="mt-1 text-[11px] font-medium uppercase tracking-[0.2em] opacity-65 transition hover:opacity-100"
              style={{ color: textColor }}
            >
              Omitir apertura
            </button>
          </div>
        )}
      </div>

      {/* Botón discreto de omisión durante la animación */}
      {phase === 'animating' && (
        <button
          type="button"
          onClick={() => completeOpening(false)}
          className="fixed bottom-6 right-6 z-30 rounded-full border border-white/20 bg-black/35 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white/90 backdrop-blur-sm transition hover:bg-black/55"
        >
          Omitir
        </button>
      )}
    </div>
  );
}
