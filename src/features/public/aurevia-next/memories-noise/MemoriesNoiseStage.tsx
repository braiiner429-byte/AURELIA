import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { NOISE_MEMORY_SLIDES } from './memoriesNoiseData';

interface MemoriesNoiseStageProps {
  /** Continuous scroll progress from 0.0 (Image 1) -> 1.0 (Image 2) -> 2.0 (Image 3) */
  progressRef: React.MutableRefObject<number>;
  onWebglError: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uPeak;
  uniform vec2 uMouse;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Subtle organic depth undulation during transition peak + cursor tilt
    float dist = length(uv - 0.5);
    float wave = sin(uv.x * 3.8 + uTime * 0.9) * cos(uv.y * 3.2 - uTime * 0.7);
    pos.z += wave * 0.045 * uPeak;
    pos.z += ((uv.x - 0.5) * uMouse.x + (uv.y - 0.5) * uMouse.y) * 0.06 * (1.0 - dist * 0.4);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTex0;
  uniform sampler2D uTex1;
  uniform sampler2D uTex2;
  uniform vec2 uTexAspect0;
  uniform vec2 uTexAspect1;
  uniform vec2 uTexAspect2;
  uniform vec2 uFocus0;
  uniform vec2 uFocus1;
  uniform vec2 uFocus2;
  uniform vec2 uResolution;
  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHover;

  // Compact 2D Simplex Noise (Ashima / Gustavson)
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    v += 0.65 * snoise(p);
    v += 0.35 * snoise(p * 2.15 + vec2(4.2, -2.7));
    return v;
  }

  vec2 coverUv(vec2 uv, vec2 texRes, vec2 planeRes, vec2 focusCss, float zoom, vec2 offset) {
    float planeRatio = planeRes.x / max(planeRes.y, 1.0);
    float texRatio = texRes.x / max(texRes.y, 1.0);
    vec2 scale = vec2(1.0);
    if (planeRatio > texRatio) {
      scale.y = texRatio / planeRatio;
    } else {
      scale.x = planeRatio / texRatio;
    }
    vec2 zoomedScale = scale / zoom;
    // Convert CSS focus (0=top, 1=bottom) to WebGL UV (1=top, 0=bottom) and clamp within bounds
    vec2 focusGl = vec2(focusCss.x, 1.0 - focusCss.y);
    vec2 minOrigin = vec2(0.0);
    vec2 maxOrigin = max(vec2(1.0) - zoomedScale, vec2(0.0));
    vec2 origin = clamp(focusGl - zoomedScale * 0.5, minOrigin, maxOrigin);
    vec2 mapped = origin + uv * zoomedScale + offset;
    return clamp(mapped, 0.002, 0.998);
  }

  void main() {
    float p = clamp(uProgress, 0.0, 2.0);
    bool firstSegment = p < 1.0;
    float t = firstSegment ? p : (p - 1.0);

    // Peak strength during transition midpoint
    float peak = sin(t * 3.14159265);

    // Organic multi-octave noise field reacting subtly to time & cursor
    vec2 aspectUv = vec2(vUv.x * (uResolution.x / max(uResolution.y, 1.0)), vUv.y);
    float n1 = fbm(aspectUv * 2.35 + vec2(uTime * 0.08, -uTime * 0.06) + uMouse * 0.14);
    float n2 = snoise(aspectUv * 4.4 - vec2(uTime * 0.05, uTime * 0.09));
    vec2 noiseVec = vec2(n1, n2);

    // Subtle cursor parallax & editorial scale progression
    vec2 cursorShift = uMouse * 0.012 * uHover;
    float zoomOut = 1.0 + t * 0.07;
    float zoomIn = 1.07 - t * 0.07;

    vec2 dispOut = noiseVec * (0.05 * peak) + cursorShift;
    vec2 dispIn = -noiseVec * (0.058 * (1.0 - t) * peak) + cursorShift * 1.15;

    vec4 colA;
    vec4 colB;

    if (firstSegment) {
      vec2 uv0 = coverUv(vUv + dispOut, uTexAspect0, uResolution, uFocus0, zoomOut, vec2(0.0, -t * 0.015));
      vec2 uv1 = coverUv(vUv + dispIn, uTexAspect1, uResolution, uFocus1, zoomIn, vec2(0.0, (1.0 - t) * 0.015));
      colA = texture2D(uTex0, uv0);
      colB = texture2D(uTex1, uv1);
    } else {
      vec2 uv1 = coverUv(vUv + dispOut, uTexAspect1, uResolution, uFocus1, zoomOut, vec2(0.0, -t * 0.015));
      vec2 uv2 = coverUv(vUv + dispIn, uTexAspect2, uResolution, uFocus2, zoomIn, vec2(0.0, (1.0 - t) * 0.015));
      colA = texture2D(uTex1, uv1);
      colB = texture2D(uTex2, uv2);
    }

    // Irregular organic noise mask reveal (not a linear cross-fade!)
    float noiseField = (n1 * 0.5 + 0.5) * 0.72 + (1.0 - vUv.y) * 0.28;
    float edge = mix(-0.18, 1.18, t);
    float mask = smoothstep(edge - 0.16, edge + 0.16, 1.0 - noiseField);
    float mixFactor = 1.0 - mask;

    vec3 color = mix(colA.rgb, colB.rgb, mixFactor);

    // Warm champagne glow along the organic transition frontier
    float frontier = smoothstep(0.22, 0.0, abs((1.0 - noiseField) - edge)) * peak;
    color += vec3(0.77, 0.63, 0.35) * frontier * 0.14;

    // Gentle editorial vignette + subtle cursor light response on desktop
    float cursorDist = length((vUv - 0.5) - uMouse * 0.35);
    float cursorGlow = smoothstep(0.55, 0.0, cursorDist) * 0.045 * uHover;
    color += vec3(0.96, 0.90, 0.78) * cursorGlow;

    float vig = smoothstep(0.95, 0.35, length(vUv - 0.5));
    color *= mix(0.92, 1.0, vig);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function MemoriesNoiseStage({
  progressRef,
  onWebglError,
}: MemoriesNoiseStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebglError();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10);
    camera.position.z = 2.0;

    // Placeholder 1x1 warm ivory texture until images finish decoding
    const placeholderData = new Uint8Array([245, 240, 232, 255]);
    const makePlaceholder = () => {
      const tex = new THREE.DataTexture(placeholderData, 1, 1, THREE.RGBAFormat);
      tex.needsUpdate = true;
      return tex;
    };

    const textures: THREE.Texture[] = [makePlaceholder(), makePlaceholder(), makePlaceholder()];
    const uniforms = {
      uTex0: { value: textures[0] },
      uTex1: { value: textures[1] },
      uTex2: { value: textures[2] },
      uTexAspect0: { value: new THREE.Vector2(16, 10) },
      uTexAspect1: { value: new THREE.Vector2(16, 10) },
      uTexAspect2: { value: new THREE.Vector2(16, 10) },
      uFocus0: { value: new THREE.Vector2(NOISE_MEMORY_SLIDES[0].focus[0], NOISE_MEMORY_SLIDES[0].focus[1]) },
      uFocus1: { value: new THREE.Vector2(NOISE_MEMORY_SLIDES[1].focus[0], NOISE_MEMORY_SLIDES[1].focus[1]) },
      uFocus2: { value: new THREE.Vector2(NOISE_MEMORY_SLIDES[2].focus[0], NOISE_MEMORY_SLIDES[2].focus[1]) },
      uResolution: { value: new THREE.Vector2(container.clientWidth || 1000, container.clientHeight || 620) },
      uProgress: { value: progressRef.current },
      uPeak: { value: 0 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
    };

    const geometry = new THREE.PlaneGeometry(2, 2, 28, 28);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // Fit plane exactly to camera frustum
    const fitPlane = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uniforms.uResolution.value.set(w, h);

      const vFov = (camera.fov * Math.PI) / 180;
      const visibleHeight = 2 * Math.tan(vFov / 2) * camera.position.z;
      const visibleWidth = visibleHeight * camera.aspect;
      mesh.scale.set(visibleWidth / 2, visibleHeight / 2, 1);
    };

    fitPlane();

    const ro = new ResizeObserver(fitPlane);
    ro.observe(container);

    // Load the 3 celebration textures with fallback support
    const loader = new THREE.TextureLoader();
    let disposed = false;

    const aspectUniforms = [uniforms.uTexAspect0, uniforms.uTexAspect1, uniforms.uTexAspect2];
    const texUniforms = [uniforms.uTex0, uniforms.uTex1, uniforms.uTex2];

    NOISE_MEMORY_SLIDES.forEach((slide, idx) => {
      const applyTex = (tex: THREE.Texture) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        const img = tex.image as { width?: number; height?: number } | undefined;
        if (img?.width && img?.height) {
          aspectUniforms[idx].value.set(img.width, img.height);
        }
        textures[idx].dispose();
        textures[idx] = tex;
        texUniforms[idx].value = tex;
      };

      loader.load(
        slide.src,
        applyTex,
        undefined,
        () => {
          loader.load(slide.fallbackSrc, applyTex);
        },
      );
    });

    // Smooth cursor reactivity on desktop
    const targetMouse = new THREE.Vector2(0, 0);
    let targetHover = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      targetMouse.set(nx, ny);
      targetHover = 1;
    };

    const handlePointerLeave = () => {
      targetMouse.set(0, 0);
      targetHover = 0;
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    let rafId = 0;
    let smoothProgress = progressRef.current;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smoothly damp scroll progress & mouse for fluid cinema motion
      smoothProgress += (progressRef.current - smoothProgress) * 0.12;
      uniforms.uProgress.value = smoothProgress;
      const localT = smoothProgress < 1 ? smoothProgress : smoothProgress - 1;
      uniforms.uPeak.value = Math.sin(localT * Math.PI);
      uniforms.uTime.value = elapsed;
      uniforms.uMouse.value.lerp(targetMouse, 0.08);
      uniforms.uHover.value += (targetHover - uniforms.uHover.value) * 0.08;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      geometry.dispose();
      material.dispose();
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebglError, progressRef]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-hidden rounded-[20px] bg-[#EDE2D2]"
      aria-hidden="true"
    />
  );
}
