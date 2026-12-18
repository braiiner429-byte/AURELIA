import { useEffect, useRef, useState, type RefObject } from 'react';
import { readSocialTrack, socialPhotoFrame, socialRestCenter } from './socialGalleryMotion';

export interface SocialSceneFrame {
  width: number;
  height: number;
  photoWidth: number;
  photoHeight: number;
  position: number;
}

export function useSocialGalleryScroll(
  trackRef: RefObject<HTMLDivElement>, stageRef: RefObject<HTMLDivElement>,
  sceneRef: RefObject<HTMLDivElement>, count: number, reducedMotion: boolean, paused: boolean,
) {
  const [current, setCurrent] = useState(0);
  const active = useRef(0);
  const sceneFrame = useRef<SocialSceneFrame>();
  const draw = useRef<(frame: SocialSceneFrame) => void>();
  const invalidate = useRef<() => void>();
  const scrollTarget = useRef<number>();

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const scene = sceneRef.current;
    if (!track || !stage || !scene) return;
    const photos = [...scene.querySelectorAll<HTMLElement>('[data-social-plane]')];
    let raf = 0;
    let visible = false;

    function render() {
      raf = 0;
      if (!track || !stage || !scene || !visible || paused || document.hidden) return;
      const bounds = scene.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const inset = Number.parseFloat(getComputedStyle(stage).top) || 0;
      const state = readSocialTrack(track.getBoundingClientRect().top, track.offsetHeight, stage.offsetHeight, inset, count);
      const position = reducedMotion ? active.current : state.position;
      if (scrollTarget.current !== undefined && Math.abs(scrollTarget.current - window.scrollY) < 2) {
        scrollTarget.current = undefined;
      }
      const mobile = bounds.width < 600;
      const photoWidth = bounds.width * (mobile ? .88 : .91);
      const photoHeight = bounds.height * .97;
      sceneFrame.current = { width: bounds.width, height: bounds.height, photoWidth, photoHeight, position };
      photos.forEach((photo, index) => {
        const frame = socialPhotoFrame(index, position);
        const x = (socialRestCenter - .5 + frame.x) * bounds.width;
        photo.style.width = photoWidth + 'px';
        photo.style.height = photoHeight + 'px';
        photo.style.transform = 'translate(-50%, -50%) translate3d(' + x + 'px,' + frame.y * bounds.height +
          'px,0) rotateY(' + frame.yaw + 'rad) scale(' + frame.scale + ')';
        photo.style.zIndex = String(100 - Math.round(frame.depth * 40));
        photo.style.visibility = frame.visible && (!reducedMotion || index === active.current) ? 'visible' : 'hidden';
        photo.style.setProperty('--social-shade', String(frame.shade));
      });
      scene.style.setProperty('--social-ribbon-x', (-position * 17) + 'vw');
      scene.style.setProperty('--social-ribbon-tilt', (-9 + Math.sin(position * Math.PI) * 4) + 'deg');
      scene.style.setProperty('--social-ribbon-cross', (69 - Math.abs(Math.sin(position * Math.PI)) * 18) + '%');
      if (!reducedMotion && active.current !== state.active) {
        active.current = state.active;
        setCurrent(state.active);
      }
      draw.current?.(sceneFrame.current);
    }

    function schedule() {
      if (!raf && visible && !paused) raf = requestAnimationFrame(render);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }, { rootMargin: '160px' });
    const resize = new ResizeObserver(schedule);
    observer.observe(track);
    resize.observe(stage);
    invalidate.current = schedule;
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('visibilitychange', schedule);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('visibilitychange', schedule);
      invalidate.current = undefined;
    };
  }, [count, paused, reducedMotion, sceneRef, stageRef, trackRef]);

  function goTo(index: number) {
    const next = Math.max(0, Math.min(count - 1, index));
    if (reducedMotion) {
      active.current = next;
      setCurrent(next);
      invalidate.current?.();
      return;
    }
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const inset = Number.parseFloat(getComputedStyle(stage).top) || 0;
    const start = window.scrollY + track.getBoundingClientRect().top - inset;
    const target = start + (track.offsetHeight - stage.offsetHeight) * next / Math.max(1, count - 1);
    scrollTarget.current = target;
    window.scrollTo({ top: target, behavior: 'smooth' });
  }

  function interrupt() {
    if (scrollTarget.current === undefined) return;
    scrollTarget.current = undefined;
    window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  }

  return { current, goTo, interrupt, sceneFrame, draw, invalidate };
}

