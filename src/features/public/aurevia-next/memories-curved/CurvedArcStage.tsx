import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const TAU = Math.PI * 2;

const VERTEX_SHADER = /* glsl */ `
  uniform float uCurvature;
  uniform float uVelocityBend;
  uniform float uCardHalfW;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = pos.x / max(uCardHalfW, 0.001);

    // Curvatura base ovalada de la superficie + deformación moderada proporcional a la velocidad
    pos.z -= uCurvature * 0.22 * (nx * nx);
    pos.z -= uVelocityBend * 0.13 * nx;
    pos.y += abs(uVelocityBend) * 0.025 * nx * sin(uv.y * 3.14159);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec2 uImageAspect;
  uniform vec2 uPlaneAspect;
  uniform vec2 uFocus;
  uniform float uRadius;
  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    float pRatio = uPlaneAspect.x / max(uPlaneAspect.y, 0.001);
    float iRatio = uImageAspect.x / max(uImageAspect.y, 0.001);
    vec2 coverUv = vUv;
    if (iRatio > pRatio) {
      float scale = pRatio / iRatio;
      float cx = clamp(uFocus.x, 0.5 * scale, 1.0 - 0.5 * scale);
      coverUv.x = (vUv.x - 0.5) * scale + cx;
    } else {
      float scale = iRatio / pRatio;
      float cy = clamp(1.0 - uFocus.y, 0.5 * scale, 1.0 - 0.5 * scale);
      coverUv.y = (vUv.y - 0.5) * scale + cy;
    }

    vec4 tex = texture2D(uMap, coverUv);

    vec2 boxPos = (vUv - 0.5) * 2.0;
    float d = sdRoundBox(boxPos, vec2(1.0), uRadius);
    float edge = fwidth(d);
    float mask = smoothstep(edge, -edge, d);

    gl_FragColor = vec4(tex.rgb, tex.a * mask * uOpacity);
  }
`;

export interface CurvedArcItem {
  id: string;
  src: string;
  fallbackSrc: string;
  alt: string;
  title: string;
  subtitle: string;
  focus: readonly [number, number];
}

interface CardNode {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  index: number;
}

function wrapAngle(a: number): number {
  let res = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  if (res < -Math.PI) res += TAU;
  return res;
}

export interface CurvedArcStageProps {
  items: readonly CurvedArcItem[];
  reducedMotion: boolean;
  onFallback: () => void;
  /** Índice controlado externamente (ej. al pulsar selector de plan) */
  controlledIndex?: number;
  /** Notifica cuando cambia la tarjeta protagonista en el centro del arco */
  onActiveIndexChange?: (index: number) => void;
  /** Al hacer clic en la tarjeta central (opcional; si zoomOnSelect es false solo centra laterales) */
  onCenterItemClick?: (index: number) => void;
  /** Permite desactivar el zoom/modal para usos comerciales como Planes y Precios */
  zoomOnSelect?: boolean;
  /** Señal externa para cerrar el modo seleccionado (cuando zoomOnSelect es true) */
  selectedExternalIdx?: number | null;
  ariaLabel?: string;
  prevAriaLabel?: string;
  nextAriaLabel?: string;
  centerActionAriaLabel?: string;
}

export function CurvedArcStage({
  items,
  reducedMotion,
  onFallback,
  controlledIndex,
  onActiveIndexChange,
  onCenterItemClick,
  zoomOnSelect = false,
  selectedExternalIdx = null,
  ariaLabel = 'Galería curva interactiva en perspectiva 3D',
  prevAriaLabel = 'Elemento anterior en el arco',
  nextAriaLabel = 'Siguiente elemento en el arco',
  centerActionAriaLabel,
}: CurvedArcStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const total = items.length;

  const [activeCenterIdx, setActiveCenterIdx] = useState(controlledIndex ?? 0);
  const [arcProgress, setArcProgress] = useState(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  onActiveIndexChangeRef.current = onActiveIndexChange;

  const onCenterItemClickRef = useRef(onCenterItemClick);
  onCenterItemClickRef.current = onCenterItemClick;

  const initialAngle = controlledIndex ? -controlledIndex * (TAU / Math.max(1, total)) : 0;

  const stateRef = useRef({
    scrollAngle: initialAngle,
    targetAngle: initialAngle,
    velocity: 0,
    entryProgress: reducedMotion ? 1 : 0,
    cursorX: 0,
    cursorY: 0,
    smoothCursorX: 0,
    smoothCursorY: 0,
    selected: null as number | null,
    selectMix: 0,
    inView: true,
  });

  const selectTweenRef = useRef<gsap.core.Tween | null>(null);
  const programmaticTargetRef = useRef<number | null>(null);

  const focusIndex = useCallback(
    (index: number) => {
      if (total <= 0) return;
      const st = stateRef.current;
      const step = TAU / total;
      const desired = -index * step;
      const diff = wrapAngle(desired - st.targetAngle);
      if (Math.abs(diff) > 0.001) {
        st.targetAngle += diff;
      }
      if (zoomOnSelect) {
        st.selected = index;
        selectTweenRef.current?.kill();
        selectTweenRef.current = gsap.to(st, {
          selectMix: 1,
          duration: reducedMotion ? 0.01 : 0.58,
          ease: 'power3.out',
        });
      }
    },
    [reducedMotion, total, zoomOnSelect],
  );

  // Sincronización con índice controlado externo (p. ej. botones 01/02/03 de planes)
  useEffect(() => {
    if (controlledIndex === undefined || total <= 0) return;
    const st = stateRef.current;
    const step = TAU / total;
    const desired = -controlledIndex * step;
    const diff = wrapAngle(desired - st.targetAngle);
    if (Math.abs(diff) > 0.01) {
      programmaticTargetRef.current = controlledIndex;
      st.targetAngle += diff;
      setActiveCenterIdx(controlledIndex);
    }
  }, [controlledIndex, total]);

  // Sincronización de cierre externo cuando el padre cierra el modal de detalle
  useEffect(() => {
    if (!zoomOnSelect) return;
    const st = stateRef.current;
    if (selectedExternalIdx === null && st.selected !== null) {
      selectTweenRef.current?.kill();
      selectTweenRef.current = gsap.to(st, {
        selectMix: 0,
        duration: reducedMotion ? 0.01 : 0.54,
        ease: 'power3.inOut',
        onComplete: () => {
          st.selected = null;
        },
      });
    }
  }, [reducedMotion, selectedExternalIdx, zoomOnSelect]);

  const stepArc = useCallback(
    (delta: number) => {
      if (total <= 0) return;
      const step = TAU / total;
      stateRef.current.targetAngle -= delta * step;
    },
    [total],
  );

  useEffect(() => {
    const host = hostRef.current;
    const container = canvasWrapRef.current;
    if (!host || !container || total <= 0) return;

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
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const textureLoader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    const cards: CardNode[] = [];
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let cardW = 2.0;
    let cardH = 1.6;
    let radiusX = 2.8;
    let radiusZ = 1.5;
    let isMobile = window.innerWidth < 768;

    const applyResponsiveMetrics = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 400;
      isMobile = w < 768;
      const isTablet = w >= 768 && w < 1024;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
      renderer.setSize(w, h, false);

      const fovDeg = isMobile ? 44 : 38;
      const camZ = isMobile ? 3.45 : isTablet ? 3.55 : 3.65;
      camera.fov = fovDeg;
      camera.aspect = w / Math.max(1, h);
      camera.position.set(0, 0, camZ);
      camera.updateProjectionMatrix();

      const visibleH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
      const visibleW = visibleH * camera.aspect;

      if (isMobile) {
        cardW = visibleW * 0.83;
        cardH = Math.min(visibleH * 0.9, cardW * 1.24);
        radiusX = cardW * 1.15;
        radiusZ = 1.28;
      } else if (isTablet) {
        cardW = Math.min(visibleW * 0.54, visibleH * 0.88 * 1.24);
        cardH = Math.min(visibleH * 0.86, cardW * 0.86);
        radiusX = cardW * 1.16;
        radiusZ = 1.48;
      } else {
        cardH = visibleH * 0.86;
        cardW = Math.min(visibleW * 0.44, cardH * 1.38);
        radiusX = cardW * 1.18;
        radiusZ = 1.72;
      }

      cards.forEach((c) => {
        c.mesh.material.uniforms.uCardHalfW.value = cardW * 0.5;
        c.mesh.material.uniforms.uPlaneAspect.value.set(cardW, cardH);
      });
    };

    const sharedGeometry = new THREE.PlaneGeometry(1, 1, 36, 18);

    const loadOrder = [0, 1, total - 1, 2, total - 2, 3, 4].filter(
      (idx, pos, arr) => idx >= 0 && idx < total && arr.indexOf(idx) === pos,
    );
    const orderedMats: Array<{ item: CurvedArcItem; mat: THREE.ShaderMaterial }> = [];

    items.forEach((item, index) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uMap: { value: null },
          uCurvature: { value: 1 },
          uVelocityBend: { value: 0 },
          uCardHalfW: { value: cardW * 0.5 },
          uOpacity: { value: 1 },
          uImageAspect: { value: new THREE.Vector2(4, 3) },
          uPlaneAspect: { value: new THREE.Vector2(cardW, cardH) },
          uFocus: { value: new THREE.Vector2(item.focus[0], item.focus[1]) },
          uRadius: { value: 0.03 },
        },
      });

      const mesh = new THREE.Mesh(sharedGeometry, mat);
      scene.add(mesh);
      cards.push({ mesh, index });
      orderedMats[index] = { item, mat };
    });

    loadOrder.forEach((idx, orderIdx) => {
      const { item, mat } = orderedMats[idx];
      const startLoad = () => {
        const tex = textureLoader.load(
          item.src,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.magFilter = THREE.LinearFilter;
            t.generateMipmaps = true;
            const img = t.image as HTMLImageElement | undefined;
            if (img?.width && img?.height) {
              mat.uniforms.uImageAspect.value.set(img.width, img.height);
            }
            mat.uniforms.uMap.value = t;
          },
          undefined,
          () => {
            textureLoader.load(item.fallbackSrc, (fb) => {
              fb.colorSpace = THREE.SRGBColorSpace;
              const img = fb.image as HTMLImageElement | undefined;
              if (img?.width && img?.height) {
                mat.uniforms.uImageAspect.value.set(img.width, img.height);
              }
              mat.uniforms.uMap.value = fb;
              loadedTextures.push(fb);
            });
          },
        );
        loadedTextures.push(tex);
      };

      if (orderIdx < 3) {
        startLoad();
      } else {
        window.setTimeout(startLoad, 140 * (orderIdx - 2));
      }
    });

    applyResponsiveMetrics();

    const entryTween = reducedMotion
      ? null
      : gsap.to(stateRef.current, {
          entryProgress: 1,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: host,
            start: 'top 82%',
            once: true,
          },
        });

    const drag = {
      active: false,
      intent: 'undecided' as 'undecided' | 'horizontal' | 'vertical',
      startX: 0,
      startY: 0,
      lastX: 0,
      moved: false,
    };

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.selected !== null) return;
      drag.active = true;
      drag.intent = e.pointerType === 'mouse' ? 'horizontal' : 'undecided';
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.moved = false;
      if (e.pointerType === 'mouse') setIsDraggingUI(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        stateRef.current.cursorX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        stateRef.current.cursorY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }

      if (!drag.active) return;

      const totalDx = e.clientX - drag.startX;
      const totalDy = e.clientY - drag.startY;

      if (drag.intent === 'undecided') {
        if (Math.abs(totalDx) > 8 || Math.abs(totalDy) > 8) {
          drag.intent = Math.abs(totalDx) >= Math.abs(totalDy) ? 'horizontal' : 'vertical';
        }
      }

      if (drag.intent === 'vertical') return;

      const stepDx = e.clientX - drag.lastX;
      drag.lastX = e.clientX;

      if (Math.abs(totalDx) > 6) {
        drag.moved = true;
      }

      const sensitivity = isMobile ? 0.0056 : 0.0036;
      stateRef.current.targetAngle += stepDx * sensitivity;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = drag.active && !drag.moved && drag.intent !== 'vertical';
      drag.active = false;
      setIsDraggingUI(false);

      if (wasClick && stateRef.current.selected === null) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(cards.map((c) => c.mesh));
        const hitMesh = hits[0]?.object;
        const found = cards.find((c) => c.mesh === hitMesh);
        if (found) {
          focusIndex(found.index);
          onCenterItemClickRef.current?.(found.index);
        }
      }
    };

    const onPointerLeave = () => {
      stateRef.current.cursorX = 0;
      stateRef.current.cursorY = 0;
      drag.active = false;
      setIsDraggingUI(false);
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 3) {
        e.preventDefault();
        stateRef.current.targetAngle -= e.deltaX * 0.0022;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onFallback();
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const resizeObserver = new ResizeObserver(applyResponsiveMetrics);
    resizeObserver.observe(container);

    const io = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.inView = Boolean(entry?.isIntersecting);
      },
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    io.observe(host);

    let rafId = 0;
    let lastMs = performance.now();
    let lastReportedIdx = -1;
    let lastProgressReport = -1;
    // Mantiene las tarjetas laterales visibles en la misma perspectiva curva cuando hay 3-4 elementos (Planes)
    const arcCompression = total <= 4 ? 0.46 : 1;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const st = stateRef.current;
      if (!st.inView) {
        lastMs = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;

      const prevAngle = st.scrollAngle;
      st.scrollAngle = THREE.MathUtils.damp(st.scrollAngle, st.targetAngle, 7.5, dt);
      const instantVel = (st.scrollAngle - prevAngle) / dt;
      st.velocity = THREE.MathUtils.damp(
        st.velocity,
        THREE.MathUtils.clamp(instantVel, -4.5, 4.5),
        10,
        dt,
      );

      st.smoothCursorX = THREE.MathUtils.damp(st.smoothCursorX, st.cursorX, 6, dt);
      st.smoothCursorY = THREE.MathUtils.damp(st.smoothCursorY, st.cursorY, 6, dt);

      const entry = st.entryProgress;
      const spreadScale = THREE.MathUtils.lerp(1.18, 1.0, entry);
      const entryDepthZ = THREE.MathUtils.lerp(-1.05, 0, entry);
      const baseCurvature = THREE.MathUtils.lerp(0.2, isMobile ? 0.78 : 0.96, entry);

      let closestIdx = 0;
      let closestDist = Infinity;

      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const rawTheta = wrapAngle((i / total) * TAU + st.scrollAngle);
        const absTheta = Math.abs(rawTheta);
        if (absTheta < closestDist) {
          closestDist = absTheta;
          closestIdx = i;
        }

        const theta = rawTheta * arcCompression;
        const isSelected = st.selected === i;
        const selectFactor = st.selectMix;

        const arcX = radiusX * spreadScale * Math.sin(theta);
        const arcZ = radiusZ * (Math.cos(theta) - 1) + entryDepthZ;
        const arcRotY = -theta * 0.72 + st.smoothCursorX * (isMobile ? 0 : 0.035);
        const arcRotX = st.smoothCursorY * (isMobile ? 0 : -0.025);
        const arcRotZ = THREE.MathUtils.clamp(-st.velocity * 0.022, -0.07, 0.07);

        const horizonVisibility = THREE.MathUtils.smoothstep(Math.cos(theta), -0.32, 0.36);
        const centerProximity = Math.pow(Math.max(0, Math.cos(theta)), 1.6);
        const distanceScale = THREE.MathUtils.lerp(0.78, 1.05, centerProximity);

        let posX = arcX;
        let posZ = arcZ + centerProximity * 0.12;
        let rotX = arcRotX;
        let rotY = arcRotY;
        let rotZ = arcRotZ;
        let scale = distanceScale;
        let opacity = horizonVisibility * THREE.MathUtils.lerp(0.3, 1.0, entry);
        let curvature = baseCurvature + Math.abs(st.velocity) * 0.13;

        if (st.selected !== null && selectFactor > 0.001) {
          if (isSelected) {
            posX = THREE.MathUtils.lerp(arcX, 0, selectFactor);
            posZ = THREE.MathUtils.lerp(posZ, 0.78, selectFactor);
            rotX = THREE.MathUtils.lerp(arcRotX, 0, selectFactor);
            rotY = THREE.MathUtils.lerp(arcRotY, 0, selectFactor);
            rotZ = THREE.MathUtils.lerp(arcRotZ, 0, selectFactor);
            scale = THREE.MathUtils.lerp(distanceScale, 1.18, selectFactor);
            curvature = THREE.MathUtils.lerp(curvature, 0, selectFactor);
            opacity = 1;
          } else {
            opacity *= THREE.MathUtils.lerp(1, 0.14, selectFactor);
            posZ -= 0.45 * selectFactor;
          }
        }

        card.mesh.position.set(posX, 0, posZ);
        card.mesh.rotation.set(rotX, rotY, rotZ);
        card.mesh.scale.set(cardW * scale, cardH * scale, 1);

        card.mesh.material.uniforms.uCurvature.value = curvature;
        card.mesh.material.uniforms.uVelocityBend.value =
          isSelected && selectFactor > 0.1 ? 0 : st.velocity * 0.24;
        card.mesh.material.uniforms.uOpacity.value = opacity;
        card.mesh.renderOrder = isSelected ? 10 : Math.round(100 + posZ * 10);
      }

      if (programmaticTargetRef.current !== null) {
        if (
          closestIdx === programmaticTargetRef.current &&
          Math.abs(wrapAngle(st.scrollAngle - st.targetAngle)) < 0.08
        ) {
          programmaticTargetRef.current = null;
          lastReportedIdx = closestIdx;
          setActiveCenterIdx(closestIdx);
        }
      } else if (closestIdx !== lastReportedIdx) {
        lastReportedIdx = closestIdx;
        setActiveCenterIdx(closestIdx);
        onActiveIndexChangeRef.current?.(closestIdx);
      }

      const normProgress = (((-st.scrollAngle / TAU) % 1) + 1) % 1;
      if (Math.abs(normProgress - lastProgressReport) > 0.004) {
        lastProgressReport = normProgress;
        setArcProgress(normProgress);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      entryTween?.kill();
      selectTweenRef.current?.kill();
      io.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      sharedGeometry.dispose();
      cards.forEach((c) => c.mesh.material.dispose());
      loadedTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [focusIndex, items, onFallback, reducedMotion, total]);

  const activeItem = items[activeCenterIdx] ?? items[0];
  const arcDashOffset = 92 - arcProgress * 92;

  return (
    <div ref={hostRef} className="relative mx-auto w-full max-w-[1520px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 bottom-16 h-12 rounded-full bg-[#342D27]/12 blur-2xl sm:inset-x-32"
      />

      <div
        ref={canvasWrapRef}
        aria-label={ariaLabel}
        className={`relative mx-auto h-[370px] w-full select-none min-[390px]:h-[410px] sm:h-[460px] lg:h-[520px] xl:h-[560px] ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ touchAction: 'pan-y' }}
      />

      <div className="mx-auto mt-2 flex max-w-md flex-col items-center gap-2 px-3">
        <svg width="112" height="16" viewBox="0 0 116 20" fill="none" aria-hidden="true">
          <path
            d="M 10 16 Q 58 2 106 16"
            stroke="#D9C8B3"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M 10 16 Q 58 2 106 16"
            stroke="#876637"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="24 92"
            strokeDashoffset={arcDashOffset}
          />
        </svg>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => stepArc(-1)}
            aria-label={prevAriaLabel}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D9C8B3] bg-[#FFFDFA] text-[#342D27] shadow-sm transition hover:border-[#876637] hover:bg-[#EDE2D2]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              focusIndex(activeCenterIdx);
              onCenterItemClick?.(activeCenterIdx);
            }}
            aria-label={centerActionAriaLabel}
            className="min-h-[44px] rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-4 py-1.5 text-center shadow-sm transition hover:border-[#B99A65] hover:bg-[#EDE2D2]"
          >
            <span className="block font-serif text-sm font-medium leading-tight text-[#342D27] sm:text-base">
              {activeItem.title}
            </span>
            <span className="block text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#876637]">
              {activeItem.subtitle}
            </span>
          </button>

          <button
            type="button"
            onClick={() => stepArc(1)}
            aria-label={nextAriaLabel}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D9C8B3] bg-[#FFFDFA] text-[#342D27] shadow-sm transition hover:border-[#876637] hover:bg-[#EDE2D2]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default CurvedArcStage;
