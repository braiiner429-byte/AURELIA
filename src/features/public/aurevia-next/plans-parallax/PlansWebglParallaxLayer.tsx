/**
 * DOM-to-WebGL Horizontal Parallax Layer
 * Adapted from Codrops "Horizontal Parallax Gallery"
 * Copyright (c) 2009 - 2025 Codrops (MIT License)
 * https://github.com/davidfaure/horizontal-parallax-gallery-codrops
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface PlansWebglFrameSource {
  id: string;
  imageWebp: string;
  imageFallback: string;
  objectPosition?: string;
}

interface PlansWebglParallaxLayerProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  trackRef: React.RefObject<HTMLDivElement | null>;
  frameRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  sources: readonly PlansWebglFrameSource[];
  active: boolean;
  onReadyChange?: (ready: boolean) => void;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Codrops Horizontal Parallax Gallery fragment shader (mediaFragment.glsl)
// Preserves exact coverUv + uParallax * uShaderMultiplier + uUvScale (0.85) logic,
// with safe clamp so texture edges never bleed or stretch at extreme viewport offsets.
const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform vec2 uObjectFocus;
  uniform float uParallax;
  uniform float uUvScale;
  uniform float uShaderMultiplier;

  varying vec2 vUv;

  vec2 coverUv(vec2 uv, vec2 resolution, vec2 imageResolution, vec2 focus) {
    vec2 ratio = vec2(
      min((resolution.x / resolution.y) / (imageResolution.x / imageResolution.y), 1.0),
      min((resolution.y / resolution.x) / (imageResolution.y / imageResolution.x), 1.0)
    );
    return vec2(
      uv.x * ratio.x + (1.0 - ratio.x) * focus.x,
      uv.y * ratio.y + (1.0 - ratio.y) * focus.y
    );
  }

  void main() {
    vec2 uv = coverUv(vUv, uResolution, uImageResolution, uObjectFocus);
    uv -= 0.5;
    uv *= uUvScale;
    uv += 0.5;
    float maxShift = max(0.0, (1.0 - uUvScale) * 0.48);
    float shift = clamp(uParallax * uShaderMultiplier, -maxShift, maxShift);
    uv.x = clamp(uv.x + shift, 0.002, 0.998);
    vec3 col = texture2D(uTexture, uv).rgb;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function parseObjectPosition(pos?: string): THREE.Vector2 {
  if (!pos) return new THREE.Vector2(0.5, 0.5);
  const parts = pos.trim().split(/\s+/);
  const parsePart = (val: string | undefined, fallback: number) => {
    if (!val) return fallback;
    if (val.endsWith('%')) {
      const n = Number.parseFloat(val);
      return Number.isFinite(n) ? THREE.MathUtils.clamp(n / 100, 0, 1) : fallback;
    }
    return fallback;
  };
  const x = parsePart(parts[0], 0.5);
  // CSS Y% is top-down (0% = top), WebGL UV Y is bottom-up (1.0 = top)
  const y = 1 - parsePart(parts[1], 0.5);
  return new THREE.Vector2(x, y);
}

interface MediaMeshEntry {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  texture: THREE.Texture | null;
  loaded: boolean;
}

export default function PlansWebglParallaxLayer({
  sectionRef,
  trackRef,
  frameRefs,
  sources,
  active,
  onReadyChange,
}: PlansWebglParallaxLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!section || !track || !canvas || !active) {
      onReadyChange?.(false);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onReadyChange?.(false);
      return;
    }

    const isNarrow = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isNarrow ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const fov = 75;
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    camera.position.z = 5;

    const sharedGeometry = new THREE.PlaneGeometry(1, 1);
    const textureLoader = new THREE.TextureLoader();
    let disposed = false;
    let inViewport = true;
    let rafId = 0;

    const viewportSize = {
      width: 1,
      height: 1,
      worldWidth: 1,
      worldHeight: 1,
    };

    const updateSize = () => {
      if (!renderer || disposed) return;
      const rect = section.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      viewportSize.width = width;
      viewportSize.height = height;

      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const worldHeight = 2 * Math.tan(fovRad / 2) * camera.position.z;
      viewportSize.worldHeight = worldHeight;
      viewportSize.worldWidth = worldHeight * camera.aspect;
    };

    updateSize();

    const entries: MediaMeshEntry[] = sources.map((src) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTexture: { value: null },
          uResolution: { value: new THREE.Vector2(1, 1) },
          uImageResolution: { value: new THREE.Vector2(16, 10) },
          uObjectFocus: { value: parseObjectPosition(src.objectPosition) },
          uParallax: { value: 0 },
          uUvScale: { value: 0.85 },
          uShaderMultiplier: { value: 0.17 },
        },
        transparent: false,
      });

      const mesh = new THREE.Mesh(sharedGeometry, material);
      mesh.visible = false;
      scene.add(mesh);

      const entry: MediaMeshEntry = {
        mesh,
        material,
        texture: null,
        loaded: false,
      };

      const handleLoad = (tex: THREE.Texture) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        entry.texture = tex;
        entry.loaded = true;
        material.uniforms.uTexture.value = tex;
        const img = tex.image as { width?: number; height?: number } | undefined;
        if (img?.width && img?.height) {
          material.uniforms.uImageResolution.value.set(img.width, img.height);
        }
        mesh.visible = true;
        if (entries.every((e) => e.loaded)) {
          onReadyChange?.(true);
        }
      };

      textureLoader.load(
        src.imageWebp,
        handleLoad,
        undefined,
        () => {
          if (disposed) return;
          textureLoader.load(src.imageFallback, handleLoad);
        },
      );

      return entry;
    });

    const renderFrame = () => {
      if (disposed || !renderer) return;
      if (inViewport) {
        const secRect = section.getBoundingClientRect();
        const trackRect = track.getBoundingClientRect();
        const trackCenter = trackRect.left + trackRect.width / 2;
        const trackWidth = Math.max(1, trackRect.width);

        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const el = frameRefs.current[i];
          if (!el || !entry.loaded) {
            entry.mesh.visible = false;
            continue;
          }

          const rect = el.getBoundingClientRect();
          if (
            rect.width <= 0 ||
            rect.height <= 0 ||
            rect.right < secRect.left - 40 ||
            rect.left > secRect.right + 40
          ) {
            entry.mesh.visible = false;
            continue;
          }

          entry.mesh.visible = true;
          const relLeft = rect.left - secRect.left;
          const relTop = rect.top - secRect.top;

          const scaleX = (rect.width / viewportSize.width) * viewportSize.worldWidth;
          const scaleY = (rect.height / viewportSize.height) * viewportSize.worldHeight;
          entry.mesh.scale.set(scaleX, scaleY, 1);

          const xNorm = (relLeft + rect.width / 2) / viewportSize.width;
          const yNorm = (relTop + rect.height / 2) / viewportSize.height;
          entry.mesh.position.x = (xNorm - 0.5) * viewportSize.worldWidth;
          entry.mesh.position.y = -(yNorm - 0.5) * viewportSize.worldHeight;

          entry.material.uniforms.uResolution.value.set(rect.width, rect.height);

          // Exact Codrops GLMedia parallax normalization relative to track viewport
          const elementCenter = rect.left + rect.width / 2;
          const distance = THREE.MathUtils.clamp((elementCenter - trackCenter) / trackWidth, -1, 1);
          entry.material.uniforms.uParallax.value = distance * 0.4;
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      if (!rafId && inViewport && !disposed) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (obs) => {
        inViewport = obs.some((o) => o.isIntersecting);
        if (inViewport) startLoop();
        else stopLoop();
      },
      { rootMargin: '120px' },
    );
    io.observe(section);

    const ro = new ResizeObserver(() => {
      updateSize();
    });
    ro.observe(section);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      onReadyChange?.(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      onReadyChange?.(false);
      sharedGeometry.dispose();
      for (const entry of entries) {
        entry.material.dispose();
        entry.texture?.dispose();
      }
      renderer?.dispose();
    };
  }, [active, frameRefs, onReadyChange, sectionRef, sources, trackRef]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}
