import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { SplitText } from 'gsap/SplitText';
import type { InvitationMotionPreset } from './motionPreset';

gsap.registerPlugin(MotionPathPlugin, SplitText);

export function openMotionInvitation(
  stage: HTMLElement,
  preset: InvitationMotionPreset,
  complete: () => void,
) {
  let split: SplitText | undefined;
  const context = gsap.context(() => {
    const heading = stage.querySelector<HTMLElement>('[data-motion-name]');
    const timeline = gsap.timeline({
      onComplete: () => {
        split?.revert();
        split = undefined;
        complete();
      },
    });
    timeline
      .to('[data-seal]', { scale: 0.84, autoAlpha: 0, duration: 0.28, ease: 'power2.inOut' }, 0)
      .to('[data-curtain="top"]', { yPercent: -106, rotateX: 12, duration: preset.opening.seconds, ease: 'power3.inOut' }, 0.12)
      .to('[data-curtain="bottom"]', { yPercent: 106, rotateX: -12, duration: preset.opening.seconds, ease: 'power3.inOut' }, 0.12)
      .from('[data-portrait-enter]', { scale: 1.16, y: 30, duration: 1.15, ease: 'power3.out' }, 0.15)
      .from('[data-reveal-copy]', { y: 10, autoAlpha: 0, duration: 0.58, ease: 'power2.out' }, 0.72);

    if (heading && preset.lettering.enabled) {
      split = SplitText.create(heading, { type: 'words, chars', aria: 'auto' });
      timeline.from(split.chars, {
        yPercent: 62,
        rotateX: -45,
        autoAlpha: 0,
        transformOrigin: '50% 100%',
        stagger: preset.lettering.stagger,
        duration: preset.lettering.seconds,
        ease: 'power3.out',
      }, 0.58);
    }
  }, stage);

  return () => {
    context.revert();
    split?.revert();
  };
}

export function createMotionAtmosphere(stage: HTMLElement, preset: InvitationMotionPreset) {
  const loops: gsap.core.Timeline[] = [];
  const background = stage.querySelector<HTMLElement>('[data-depth-background]');
  const portrait = stage.querySelector<HTMLElement>('[data-depth-portrait]');
  const moveBackground = background && gsap.quickSetter(background, 'y', 'px');
  const movePortrait = portrait && gsap.quickSetter(portrait, 'y', 'px');
  let inView = false;
  let listening = false;
  let frame = 0;

  const context = gsap.context(() => {
    if (preset.liveFrame.enabled) {
      loops.push(gsap.timeline({ paused: true, repeat: -1, yoyo: true })
        .to('[data-frame-highlight]', {
          strokeDashoffset: -106,
          opacity: 0.82,
          duration: preset.liveFrame.seconds,
          ease: 'sine.inOut',
        }, 0)
        .to('[data-frame-leaves]', {
          rotation: 3,
          transformOrigin: '50% 100%',
          duration: preset.liveFrame.seconds * 0.75,
          ease: 'sine.inOut',
        }, 0));
    }

    if (!preset.petals.enabled) return;
    preset.petals.flights.forEach((flight, index) => {
      const back = stage.querySelector<SVGGElement>(`[data-petal-back="${index}"]`);
      const front = stage.querySelector<SVGGElement>(`[data-petal-front="${index}"]`);
      if (!back || !front) return;
      // Ambas copias comparten coordenadas. Solo cambia el plano visible al cruzar el retrato.
      gsap.set(back, { autoAlpha: 0.62, scale: flight.scale });
      gsap.set(front, { autoAlpha: 0, scale: flight.scale });
      loops.push(gsap.timeline({ paused: true, delay: flight.delay, repeat: -1, repeatDelay: 0.9 })
        .to([back, front], {
          motionPath: { path: flight.path, autoRotate: true },
          duration: flight.seconds,
          ease: 'none',
        }, 0)
        .set(back, { autoAlpha: 0 }, flight.seconds * flight.frontFrom)
        .set(front, { autoAlpha: 0.92 }, flight.seconds * flight.frontFrom)
        .set(front, { autoAlpha: 0 }, flight.seconds * flight.frontUntil)
        .set(back, { autoAlpha: 0.62 }, flight.seconds * flight.frontUntil));
    });
  }, stage);

  const paintDepth = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const { top, height } = stage.getBoundingClientRect();
      const progress = gsap.utils.clamp(0, 1, -top / Math.max(height, 1));
      moveBackground && moveBackground(progress * preset.depth.backgroundTravel);
      movePortrait && movePortrait(-progress * preset.depth.portraitTravel);
    });
  };

  const refreshActivity = () => {
    const active = inView && !document.hidden;
    loops.forEach((timeline) => timeline.paused(!active));
    if (preset.depth.enabled && active && !listening) {
      window.addEventListener('scroll', paintDepth, { passive: true });
      listening = true;
      paintDepth();
    } else if (!active && listening) {
      window.removeEventListener('scroll', paintDepth);
      cancelAnimationFrame(frame);
      listening = false;
    }
  };
  document.addEventListener('visibilitychange', refreshActivity);

  return {
    setVisible(visible: boolean) {
      inView = visible;
      refreshActivity();
    },
    dispose() {
      inView = false;
      refreshActivity();
      document.removeEventListener('visibilitychange', refreshActivity);
      background?.style.removeProperty('transform');
      portrait?.style.removeProperty('transform');
      context.revert();
    },
  };
}
