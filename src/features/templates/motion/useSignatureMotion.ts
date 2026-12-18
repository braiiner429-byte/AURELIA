import { ambientSeed } from '@/components/cinematic/ambientPaint';
import { ambientScrollport } from '@/components/cinematic/AmbientSceneLayer';
import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MOTION_PRESETS, SCENE_ENERGY, type MotionOptions, type MotionPreset } from './signatureScenePresets';
import type { SignatureScene } from '@/types/template.types';

type MotionProps = {
  root: RefObject<HTMLDivElement>;
  surface?: SignatureScene;
  active?: boolean;
  color?: string;
  canvas: RefObject<HTMLCanvasElement>;
  preset: MotionPreset;
  options: MotionOptions;
  opening: number;
  view: string;
  panelOpen: boolean;
  setFps: (fps: number | null) => void;
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function makeDust(accent?: string) {
  const sprites = document.createElement('canvas');
  sprites.width = 72;
  sprites.height = 24;
  const ink = sprites.getContext('2d')!;
  const colors = ['#fff9df', accent ?? '#fbe6ae', '#fff6da'];
  colors.forEach((color, depth) => {
    const x = 12 + depth * 24;
    const glow = ink.createRadialGradient(x, 12, 0, x, 12, 11);
    glow.addColorStop(0, color);
    glow.addColorStop(.22, color + 'dd');
    glow.addColorStop(.5, '#efca7d66');
    glow.addColorStop(1, '#efca7d00');
    ink.fillStyle = glow;
    ink.fillRect(x - 12, 0, 24, 24);
    if (depth !== 2) return;
    ink.fillStyle = '#fff9e9';
    ink.beginPath();
    ink.moveTo(x, 1);
    ink.quadraticCurveTo(x + 1.3, 10.7, x + 9, 12);
    ink.quadraticCurveTo(x + 1.3, 13.3, x, 23);
    ink.quadraticCurveTo(x - 1.3, 13.3, x - 9, 12);
    ink.quadraticCurveTo(x - 1.3, 10.7, x, 1);
    ink.fill();
  });
  return sprites;
}

export function useSignatureMotion({ root, canvas, preset, options, opening, view, panelOpen, setFps, surface, active = true, color }: MotionProps) {
  useEffect(() => {
    const stage = root.current;
    const field = canvas.current;
    const ink = field?.getContext('2d', { alpha: true });
    if (!active || !stage || !field || !ink) return;
    const profile = MOTION_PRESETS[preset];
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const atmosphere = field.parentElement!;
    const frame = stage.querySelector<HTMLElement>('[data-motion-frame]');
    const scenes = Array.from(stage.querySelectorAll<HTMLElement>('[data-motion-scene]'));
    const dust = makeDust(color);
    const scroller = ambientScrollport(stage);
    const readScroll = () => scroller?.scrollTop ?? window.scrollY;
    const speed = surface?.speed === 'slow' ? .7 : surface?.speed === 'lively' ? 1.35 : 1;
    let inView = true;
    const seeds = Array.from({ length: 91 }, (_, index) => ({
      position: ambientSeed(index>>1), height: ((index>>1)*.618034+(index%2)*.06)%1, phase: ambientSeed(index+9) * Math.PI * 2,
      pace: .35 + ambientSeed((index>>1)+18) * .48, size: ambientSeed((index>>1)+30), side: index % 2 ? 1 : -1,
    }));
    const target = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    let frameBounds: DOMRect | undefined;
    let frameScroll = 0;
    let tapAt = -2000;
    let width = 0;
    let height = 0;
    let frameId = 0;
    let previous = 0;
    let painted = 0;
    let sampleStart = 0;
    let samples = 0;
    let paintedSamples = 0;
    let lite = navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
    let slowSamples = 0;
    let energy = 1;
    let scene = 'cover';
    const intersections = new Map<Element, number>();

    function resize() {
      atmosphere.style.height = Math.min(stage!.clientHeight, scroller?.clientHeight || document.documentElement.clientHeight)+'px';
      width = field!.clientWidth;
      height = field!.clientHeight;
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.35 : 1.65);
      field!.width = Math.round(width * density);
      field!.height = Math.round(height * density);
      ink!.setTransform(density, 0, 0, density, 0, 0);
      frameBounds = frame?.getBoundingClientRect();
      const origin = atmosphere.getBoundingClientRect();
      if (frameBounds && surface) frameBounds = new DOMRect(frameBounds.x - origin.x, frameBounds.y - origin.y, frameBounds.width, frameBounds.height);
      frameScroll = readScroll();
    }

    function paint(now: number) {
      frameId = requestAnimationFrame(paint);
      const dt = previous ? Math.min(now - previous, 64) : 16;
      previous = now;
      if (!sampleStart) sampleStart = now;
      samples += 1;
      if (now - sampleStart >= 1100) {
        const measured = Math.round(samples * 1000 / (now - sampleStart));
        if (panelOpen) setFps(Math.round(paintedSamples * 1000 / (now - sampleStart)));
        slowSamples = measured < 44 ? slowSamples + 1 : 0;
        if (slowSamples === 2) lite = true;
        stage!.dataset.quality = lite ? 'ligera' : 'completa';
        sampleStart = now;
        samples = paintedSamples = 0;
      }
      if (lite && now - painted < 31) return;
      painted = now;
      paintedSamples += 1;
      const t = now * .001 * speed;
      const scroll = readScroll();
      const tap = Math.max(0, 1 - (now - tapAt) / 850);
      const smooth = 1 - Math.exp(-dt / 145);
      pointer.x += (target.x - pointer.x) * smooth;
      pointer.y += (target.y - pointer.y) * smooth;
      const sceneMode = surface?.scenes[scene];
      const sceneEnergy = sceneMode === 'estatica' ? 0 : sceneMode === 'tranquila' ? .3 : sceneMode === 'protagonista' ? 1 : SCENE_ENERGY[scene] ?? .45;
      energy += (sceneEnergy - energy) * smooth * .32;
      atmosphere.style.setProperty('--emma-energy', energy.toFixed(3));
      atmosphere.style.setProperty('--emma-x', (pointer.x * 35 * profile.amplitude).toFixed(1) + 'px');
      atmosphere.style.setProperty('--emma-y', (pointer.y * 26 * profile.amplitude - (options.parallax ? Math.sin(scroll / 810) * 25 : 0)).toFixed(1) + 'px');
      atmosphere.style.setProperty('--emma-tap', tap.toFixed(3));
      if (!options.particles || !width || !height) return;
      const [deep, middle, sparks] = width < 768 ? profile.mobile : profile.desktop;
      const top = frameBounds ? frameBounds.top + frameScroll - scroll : 0;
      ink!.clearRect(0, 0, width, height);
      if (sceneMode === 'estatica') return;
      const count = lite ? Math.ceil((deep + middle + sparks) * .63) : deep + middle + sparks;
      for (let index = 0; index < count; index++) {
        const particle = seeds[index];
        const i = lite ? Math.floor(index / .63) : index;
        const depth = i < deep ? 0 : i < deep + middle ? 1 : 2;
        const pulse = .34 + .66 * Math.pow(.5 + .5 * Math.sin(t * (depth === 2 ? 2.2 : .95) + particle.phase), 2);
        const margin = width < 600 ? .12 : .22;
        const edge = .5 + particle.side * (.5 - particle.position * margin);
        let x = edge * width + Math.sin(t * particle.pace + particle.phase) * (12 + depth * 5);
        let y = ((particle.height * height - t * (5 + depth * 3) + pointer.y * depth * 8) % height + height) % height;
        if (frameBounds && scene === 'cover' && depth === 2 && i % 3 !== 0) {
          const progress = (.17 + particle.height * .65 + Math.sin(t * .54 + particle.phase) * .07);
          const curve = Math.sqrt(1 - Math.pow(progress * 2 - 1, 2));
          x = frameBounds.left + frameBounds.width * .5 + particle.side * (frameBounds.width * .5 * curve + 16 + particle.position * 20);
          y = top + frameBounds.height * progress;
          const overlapsCopy = width >= 768 && particle.side < 0 && x < frameBounds.left - 10;
          if (overlapsCopy) continue;
        }
        x += pointer.x * (depth + 1) * 4;
        if (x < 0 || x > width || y < 0 || y > height) continue;
        if (frameBounds && y > top && y < top + frameBounds.height && x > frameBounds.left && x < frameBounds.right) continue;
        const radius = depth === 2 ? 8 + particle.size * 10 : 2 + depth * 3 + particle.size * 4;
        ink!.globalAlpha = clamp(pulse * (.42 + energy * .58) * profile.dust * (depth === 2 ? .94 + tap * .2 : .65));
        ink!.drawImage(dust, depth * 24, 0, 24, 24, x - radius / 2, y - radius / 2, radius, radius);
      }
      ink!.globalAlpha = 1;
    }

    function stop() {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previous = sampleStart = samples = paintedSamples = 0;
    }

    function syncActivity() {
      const paused = document.hidden || prefersReduced.matches || !inView;
      stage!.dataset.paused = String(paused);
      if (paused) {
        stop();
        if (prefersReduced.matches) ink!.clearRect(0, 0, width, height);
        if (panelOpen) setFps(null);
      } else if (!frameId) {
        frameId = requestAnimationFrame(paint);
      }
    }

    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const bounds = atmosphere.getBoundingClientRect();
      target.x = ((event.clientX - bounds.left) / width - .5) * 2;
      target.y = ((event.clientY-bounds.top) / height - .5) * 2;
    }
    function leave() { target.x = target.y = 0; }
    function reflect(event: PointerEvent) {
      if (event.target instanceof Element && event.target.closest('.signature-portrait, [data-anim-photo], .signature-cover-link')) {
        tapAt = performance.now();
      }
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(atmosphere);
    if (scroller) observer.observe(scroller);
    window.addEventListener('resize',resize);
    if (frame) observer.observe(frame);
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) intersections.set(entry.target, entry.intersectionRect.height);
      const active = scenes.reduce<HTMLElement | undefined>((best, candidate) =>
        (intersections.get(candidate) ?? 0) > (best ? intersections.get(best) ?? 0 : 0) ? candidate : best, undefined);
      if (active?.dataset.motionScene) scene = active.dataset.motionScene;
      stage.dataset.scene = scene;
    }, { root: scroller, rootMargin: '-18% 0px -18%', threshold: [0, .1, .3, .55, .8, 1] });
    scenes.forEach((element) => visibility.observe(element));
    const stageVisibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncActivity();
    });
    stageVisibility.observe(stage);

    if (options.interaction) {
      stage.addEventListener('pointermove', move, { passive: true });
      stage.addEventListener('pointerleave', leave);
      stage.addEventListener('pointerdown', reflect, { passive: true });
    }
    document.addEventListener('visibilitychange', syncActivity);
    prefersReduced.addEventListener('change', syncActivity);
    syncActivity();

    return () => {
      stop();
      visibility.disconnect();
      stageVisibility.disconnect();
      observer.disconnect();
      window.removeEventListener('resize',resize);
      document.removeEventListener('visibilitychange', syncActivity);
      prefersReduced.removeEventListener('change', syncActivity);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
      stage.removeEventListener('pointerdown', reflect);
      ink.clearRect(0, 0, width, height);
    };
  }, [root, canvas, preset, options, opening, view, panelOpen, setFps, surface, active, color]);

  useEffect(() => {
    const stage = root.current;
    if (!active || !stage) return;
    const scroller = ambientScrollport(stage) ?? undefined;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const amplitude = MOTION_PRESETS[preset].amplitude;
      const jobs = [
        ['message', 'h2, p', { y: 22 * amplitude, opacity: .44 }, .86, .07],
        ['countdown', '[data-countdown-box]', { y: 19 * amplitude, scale: .97, opacity: .55 }, .68, .06],
        ['location', 'h2, svg', { x: -15 * amplitude, opacity: .62 }, .75, .05],
        ['gallery', '[data-anim-photo]', { y: 28 * amplitude, clipPath: 'inset(10% 0% 0% 0% round 15px)' }, .97, .09],
        ['experiences', 'h2, h3', { y: 20 * amplitude, opacity: .6 }, .75, .06],
        ['rsvp', 'h2, h3', { y: 14 * amplitude, opacity: .65 }, .68, .05],
        ['footer', '[data-cover-monogram], footer p', { y: 19 * amplitude, opacity: .64 }, .94, .09],
      ] as const;
      if (surface?.effects.reveals !== false) for (const [id, selectors, from, duration, stagger] of jobs) {
        if (surface?.scenes[id] === 'estatica') continue;
        const scene = stage.querySelector(`[data-motion-scene="${id}"]`);
        const nodes = scene?.querySelectorAll(selectors);
        if (!scene || !nodes?.length) continue;
        gsap.from(nodes, {
          ...from, duration, stagger, ease: 'power2.out', immediateRender: false,
          scrollTrigger: { scroller, trigger: scene, start: 'top 85%', once: true },
        });
      }
      if (!options.parallax) return;
      const frame = stage.querySelector('[data-motion-frame]');
      if (frame && surface?.scenes.cover !== 'estatica') gsap.to(frame, {
        y: 21 * amplitude, ease: 'none',
        scrollTrigger: { scroller, trigger: frame, start: 'top 55%', end: 'bottom top', scrub: .7 },
      });
      if (surface?.scenes.gallery === 'estatica') return;
      stage.querySelectorAll('[data-motion-scene="gallery"] [data-anim-photo] img').forEach((photo, index) => {
        gsap.fromTo(photo, { y: -4 * amplitude }, {
          y: (index % 2 ? 6 : 10) * amplitude, scale: 1.06, ease: 'none', immediateRender: false,
          scrollTrigger: { scroller, trigger: photo, start: 'top bottom', end: 'bottom top', scrub: .6 },
        });
      });
    }, stage);
    return () => motion.revert();
  }, [root, preset, options.parallax, opening, view, surface, active]);
}
