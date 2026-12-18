import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildPlayProductClothTexture,
  type PlayClothSlideSpec,
} from './playClothMockupTextures';

export type ClothSlideMedia = PlayClothSlideSpec;

interface ClothParticle {
  x: number;
  y: number;
  z: number;
  ox: number;
  oy: number;
  oz: number;
  rx: number;
  ry: number;
  rz: number;
  pinned: boolean;
}

interface ClothItem {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  particles: ClothParticle[];
  cols: number;
  rows: number;
  segW: number;
  segH: number;
  diagSpacing: number;
  index: number;
}

const DIAGONAL_ANGLE = -0.56; // ~ -32 deg counterclockwise (top-left -> bottom-right)
const COS_D = Math.cos(DIAGONAL_ANGLE);
const SIN_D = Math.sin(DIAGONAL_ANGLE);

function createClothGrid(
  w: number,
  h: number,
  segX: number,
  segY: number,
): ClothParticle[] {
  const cols = segX + 1;
  const rows = segY + 1;
  const particles: ClothParticle[] = [];
  for (let r = 0; r < rows; r++) {
    const v = 0.5 - r / segY; // top = +0.5, bottom = -0.5
    for (let c = 0; c < cols; c++) {
      const u = c / segX - 0.5;
      const rx = u * w;
      const ry = v * h;
      particles.push({
        x: rx,
        y: ry,
        z: 0,
        ox: rx,
        oy: ry,
        oz: 0,
        rx,
        ry,
        rz: 0,
        // Borde superior anclado suavemente para conservar el ángulo diagonal mientras ondea
        pinned: r === 0,
      });
    }
  }
  return particles;
}

function stepClothPhysics(
  item: ClothItem,
  timeSec: number,
  velocity: number,
  pointerWorldX: number,
  pointerWorldY: number,
  pointerSpeed: number,
  isCenter: boolean,
) {
  const { particles, cols, rows, segW, segH, mesh } = item;
  const damping = 0.91;
  const windBase = 0.0022;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = particles[r * cols + c];
      if (p.pinned) {
        p.x = p.rx;
        p.y = p.ry;
        p.z = p.rz;
        continue;
      }

      const vx = (p.x - p.ox) * damping;
      const vy = (p.y - p.oy) * damping;
      const vz = (p.z - p.oz) * damping;

      p.ox = p.x;
      p.oy = p.y;
      p.oz = p.z;

      // Brisa orgánica suave + inercia de arrastre a lo largo del eje diagonal
      const wave =
        Math.sin(timeSec * 1.45 + p.rx * 1.9 + p.ry * 1.3 + item.index * 1.7) *
        windBase;
      const dragForce = velocity * 0.012 * (1 - r / Math.max(1, rows));

      let fz = wave + dragForce;
      const fy = -0.00055; // gravedad sutil

      // Ondulación local de tela cuando el cursor/puntero atraviesa la superficie central
      if (isCenter && pointerSpeed > 0.002) {
        const dx = mesh.position.x + p.x * COS_D - p.y * SIN_D - pointerWorldX;
        const dy = mesh.position.y + p.x * SIN_D + p.y * COS_D - pointerWorldY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 1.15) {
          const influence = (1 - distSq / 1.15) * Math.min(0.055, pointerSpeed * 0.42);
          fz -= influence;
        }
      }

      p.x += vx + (p.rx - p.x) * 0.045;
      p.y += vy + fy + (p.ry - p.y) * 0.045;
      p.z += vz + fz + (p.rz - p.z) * 0.055;
    }
  }

  // Restricciones estructurales de tela (2 iteraciones ligeras)
  const diagLen = Math.hypot(segW, segH);
  const satisfy = (a: ClothParticle, b: ClothParticle, rest: number) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
    const diff = (dist - rest) / dist;
    if (a.pinned && b.pinned) return;
    if (a.pinned) {
      b.x -= dx * diff * 0.65;
      b.y -= dy * diff * 0.65;
      b.z -= dz * diff * 0.65;
    } else if (b.pinned) {
      a.x += dx * diff * 0.65;
      a.y += dy * diff * 0.65;
      a.z += dz * diff * 0.65;
    } else {
      const half = diff * 0.34;
      a.x += dx * half;
      a.y += dy * half;
      a.z += dz * half;
      b.x -= dx * half;
      b.y -= dy * half;
      b.z -= dz * half;
    }
  };

  for (let iter = 0; iter < 2; iter++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (c < cols - 1) satisfy(particles[idx], particles[idx + 1], segW);
        if (r < rows - 1) satisfy(particles[idx], particles[idx + cols], segH);
        if (c < cols - 1 && r < rows - 1) {
          satisfy(particles[idx], particles[idx + cols + 1], diagLen);
        }
      }
    }
  }

  const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    posAttr.setXYZ(i, p.x, p.y, p.z);
  }
  posAttr.needsUpdate = true;
}

export function PlayClothStage({
  slides,
  reducedMotion,
  onFallback,
}: {
  slides: readonly ClothSlideMedia[];
  reducedMotion: boolean;
  onFallback: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || slides.length === 0) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallback();
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const wInit = host.clientWidth || window.innerWidth;
    const isMobileInit = wInit < 768;
    const segX = isMobileInit ? 9 : 14;
    const segY = isMobileInit ? 9 : 14;

    // 2 planos traslúcidos detrás de la tela central (jerarquía de profundidad fiel a la referencia)
    const backdropGeo = new THREE.PlaneGeometry(1, 1);
    const backdropMatA = new THREE.MeshBasicMaterial({
      color: 0xb99a65,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const backdropMatB = new THREE.MeshBasicMaterial({
      color: 0xede2d2,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    });
    const backdropA = new THREE.Mesh(backdropGeo, backdropMatA);
    const backdropB = new THREE.Mesh(backdropGeo, backdropMatB);
    backdropA.rotation.z = DIAGONAL_ANGLE;
    backdropB.rotation.z = DIAGONAL_ANGLE;
    scene.add(backdropA, backdropB);

    const textureLoader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    const clothItems: ClothItem[] = [];

    let clothW = isMobileInit ? 1.85 : 2.35;
    let clothH = isMobileInit ? 2.15 : 2.55;
    let diagSpacing = isMobileInit ? 2.6 : 3.25;

    const applyResponsiveMetrics = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || 560;
      const isMobile = w < 768;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.4 : 1.75));
      renderer.setSize(w, h, false);

      const fovDeg = isMobile ? 45 : 38;
      const camZ = isMobile ? 5.15 : 5.25;
      camera.fov = fovDeg;
      camera.aspect = w / Math.max(1, h);
      camera.position.set(0, 0, camZ);
      camera.updateProjectionMatrix();

      const visibleH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
      const visibleW = visibleH * camera.aspect;

      clothW = isMobile ? Math.min(visibleW * 0.72, 2.05) : Math.min(visibleH * 0.62, 2.55);
      clothH = clothW * (isMobile ? 1.18 : 1.08);
      diagSpacing = isMobile ? clothH * 1.18 : clothH * 1.24;

      backdropA.scale.set(clothW * 0.88, clothH * 0.84, 1);
      backdropB.scale.set(clothW * 0.84, clothH * 0.82, 1);
      backdropA.position.set(clothW * 0.34, clothH * 0.22, -0.58);
      backdropB.position.set(-clothW * 0.34, -clothH * 0.22, -0.62);

      clothItems.forEach((item) => {
        item.segW = clothW / segX;
        item.segH = clothH / segY;
        item.diagSpacing = diagSpacing;
        const fresh = createClothGrid(clothW, clothH, segX, segY);
        for (let i = 0; i < fresh.length; i++) {
          item.particles[i].rx = fresh[i].rx;
          item.particles[i].ry = fresh[i].ry;
          item.particles[i].rz = fresh[i].rz;
          if (item.particles[i].pinned) {
            item.particles[i].x = fresh[i].rx;
            item.particles[i].y = fresh[i].ry;
          }
        }
      });
    };

    let disposed = false;

    slides.forEach((slide, index) => {
      const geometry = new THREE.PlaneGeometry(clothW, clothH, segX, segY);
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: index === 0 ? 1 : 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const loadTex = (url: string, onFail?: () => void) => {
        const tex = textureLoader.load(
          url,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.magFilter = THREE.LinearFilter;
            material.map = t;
            material.needsUpdate = true;
          },
          undefined,
          onFail,
        );
        loadedTextures.push(tex);
      };

      if (slide.kind === 'photo') {
        loadTex(slide.src, () => loadTex(slide.fallbackSrc));
      } else {
        void buildPlayProductClothTexture(slide).then((canvasTex) => {
          if (disposed) {
            canvasTex.dispose();
            return;
          }
          loadedTextures.push(canvasTex);
          material.map = canvasTex;
          material.needsUpdate = true;
        });
      }

      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.z = DIAGONAL_ANGLE;
      scene.add(mesh);

      clothItems.push({
        mesh,
        particles: createClothGrid(clothW, clothH, segX, segY),
        cols: segX + 1,
        rows: segY + 1,
        segW: clothW / segX,
        segH: clothH / segY,
        diagSpacing,
        index,
      });
    });

    applyResponsiveMetrics();

    const state = {
      scrollOffset: 0,
      targetOffset: 0,
      velocity: 0,
      pointerWorldX: 0,
      pointerWorldY: 0,
      prevPointerX: 0,
      prevPointerY: 0,
      pointerSpeed: 0,
      inView: true,
      autoAdvanceTimer: 0,
    };

    const drag = {
      active: false,
      intent: 'undecided' as 'undecided' | 'diagonal' | 'vertical',
      startX: 0,
      startY: 0,
      lastProj: 0,
      moved: false,
    };

    const onPointerDown = (e: PointerEvent) => {
      drag.active = true;
      drag.intent = e.pointerType === 'mouse' ? 'diagonal' : 'undecided';
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastProj = e.clientX * 0.72 - e.clientY * 0.68;
      drag.moved = false;
      if (e.pointerType === 'mouse') setIsDragging(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 4.2;
        const ny = -((e.clientY - rect.top) / rect.height - 0.5) * 3.4;
        const d = Math.hypot(nx - state.pointerWorldX, ny - state.pointerWorldY);
        state.pointerSpeed = Math.min(0.18, d * 0.35);
        state.prevPointerX = state.pointerWorldX;
        state.prevPointerY = state.pointerWorldY;
        state.pointerWorldX = nx;
        state.pointerWorldY = ny;
      }

      if (!drag.active) return;

      const totalDx = e.clientX - drag.startX;
      const totalDy = e.clientY - drag.startY;
      if (drag.intent === 'undecided' && (Math.abs(totalDx) > 8 || Math.abs(totalDy) > 8)) {
        drag.intent = Math.abs(totalDx) >= Math.abs(totalDy) * 0.85 ? 'diagonal' : 'vertical';
      }
      if (drag.intent === 'vertical') return;

      const proj = e.clientX * 0.72 - e.clientY * 0.68;
      const step = proj - drag.lastProj;
      drag.lastProj = proj;
      if (Math.abs(totalDx) > 6) drag.moved = true;

      state.targetOffset -= step * 0.0045;
    };

    const onPointerUp = () => {
      const wasTap = drag.active && !drag.moved && drag.intent !== 'vertical';
      drag.active = false;
      setIsDragging(false);
      if (wasTap) {
        state.targetOffset = Math.round(state.targetOffset) + 1;
      } else {
        state.targetOffset = Math.round(state.targetOffset);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onFallback();
    };

    host.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const resizeObserver = new ResizeObserver(applyResponsiveMetrics);
    resizeObserver.observe(host);

    const io = new IntersectionObserver(
      ([entry]) => {
        state.inView = Boolean(entry?.isIntersecting);
      },
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    io.observe(host);

    // Avance sutil y continuo entre diapositivas para mantener viva la escena en diagonal
    const autoTimer = reducedMotion
      ? undefined
      : window.setInterval(() => {
          if (state.inView && !drag.active && !document.hidden) {
            state.targetOffset = Math.round(state.targetOffset) + 1;
          }
        }, 4200);

    let rafId = 0;
    let lastMs = performance.now();
    const total = clothItems.length;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!state.inView) {
        lastMs = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      const timeSec = now * 0.001;

      const prevOffset = state.scrollOffset;
      state.scrollOffset = THREE.MathUtils.damp(state.scrollOffset, state.targetOffset, 5.2, dt);
      state.velocity = THREE.MathUtils.clamp((state.scrollOffset - prevOffset) / dt, -3.5, 3.5);
      state.pointerSpeed = THREE.MathUtils.damp(state.pointerSpeed, 0, 8, dt);

      const dirX = Math.cos(DIAGONAL_ANGLE + Math.PI * 0.5);
      const dirY = Math.sin(DIAGONAL_ANGLE + Math.PI * 0.5);

      for (let i = 0; i < clothItems.length; i++) {
        const item = clothItems[i];
        // Envoltura cíclica continua de diapositivas sobre el eje diagonal
        let rel = (i - state.scrollOffset) % total;
        if (rel < -total / 2) rel += total;
        if (rel > total / 2) rel -= total;

        const absRel = Math.abs(rel);
        const isCenter = absRel < 0.48;

        // Posición a lo largo del eje diagonal (arriba-izquierda a abajo-derecha)
        const dist = -rel * item.diagSpacing;
        item.mesh.position.x = dirX * dist;
        item.mesh.position.y = dirY * dist;
        item.mesh.position.z = THREE.MathUtils.lerp(0.32, -0.58, Math.min(1, absRel));

        const scale = THREE.MathUtils.lerp(1.0, 0.82, Math.min(1, absRel));
        item.mesh.scale.set(scale, scale, 1);

        const targetOpacity = absRel < 0.5 ? 1 : absRel < 1.35 ? 0.36 : 0;
        item.mesh.material.opacity = THREE.MathUtils.damp(
          item.mesh.material.opacity,
          targetOpacity,
          8,
          dt,
        );
        item.mesh.renderOrder = isCenter ? 10 : Math.round(5 - absRel);

        if (!reducedMotion && absRel < 1.5) {
          stepClothPhysics(
            item,
            timeSec,
            state.velocity,
            state.pointerWorldX,
            state.pointerWorldY,
            state.pointerSpeed,
            isCenter,
          );
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (autoTimer !== undefined) window.clearInterval(autoTimer);
      io.disconnect();
      resizeObserver.disconnect();
      host.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      backdropGeo.dispose();
      backdropMatA.dispose();
      backdropMatB.dispose();
      clothItems.forEach((c) => {
        c.mesh.geometry.dispose();
        c.mesh.material.dispose();
      });
      loadedTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [onFallback, reducedMotion, slides]);

  return (
    <div
      ref={hostRef}
      aria-label="Escena interactiva en tela 3D de Aurevia Play"
      className={`h-full w-full select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{ touchAction: 'pan-y' }}
    />
  );
}

export default PlayClothStage;
