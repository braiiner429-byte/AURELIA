import { useRef, type ReactNode, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { SignatureMotionProfile } from './signatureMotionSystem';

gsap.registerPlugin(ScrollTrigger);

/**
 * Reflejo metálico dorado puntual sobre monogramas, iniciales, marcos, números de XV años
 * y títulos destacados. Respeta `prefers-reduced-motion` y usa únicamente `transform` + `opacity`.
 */
export function GoldenLightSweep({
  children,
  enabled = true,
  className = '',
  intervalSeconds = 6.5,
}: {
  children: ReactNode;
  enabled?: boolean;
  className?: string;
  intervalSeconds?: number;
}) {
  const { reducedMotion } = useMotionPreferences();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sweepRef = useRef<HTMLSpanElement | null>(null);

  useGSAP(
    () => {
      if (reducedMotion || !enabled || !sweepRef.current) return;
      const tl = gsap.timeline({ repeat: -1, repeatDelay: Math.max(3, intervalSeconds - 1.4) });
      tl.fromTo(
        sweepRef.current,
        { xPercent: -135, opacity: 0 },
        {
          xPercent: 145,
          opacity: 0.95,
          duration: 1.35,
          ease: 'power2.inOut',
        },
      ).to(sweepRef.current, { opacity: 0, duration: 0.25 }, '-=0.25');
    },
    { scope: wrapRef, dependencies: [reducedMotion, enabled, intervalSeconds] },
  );

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      {children}
      {!reducedMotion && enabled && (
        <span
          ref={sweepRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 opacity-0"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,250,235,0.28) 45%, rgba(223,198,156,0.48) 50%, rgba(255,250,235,0.22) 55%, transparent 100%)',
          }}
        />
      )}
    </div>
  );
}

/**
 * Ornamentos botánicos o clásicos en movimiento ambiental delicado en las esquinas
 * de la portada sin cubrir rostros ni interceptar toques.
 */
export function AnimatedBotanicalCorners({
  enabled,
  color,
}: {
  enabled: boolean;
  color: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (reducedMotion || !enabled || !rootRef.current) return;
      const leaves = rootRef.current.querySelectorAll<SVGElement>('[data-botanical-leaf]');
      gsap.to(leaves, {
        rotation: (i) => (i % 2 === 0 ? 3.2 : -3.2),
        y: -2.5,
        duration: 4.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: 0.4,
      });
    },
    { scope: rootRef, dependencies: [reducedMotion, enabled] },
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none flex justify-between px-4 pt-3 opacity-65"
      style={{ color }}
    >
      <svg data-botanical-leaf width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path
          d="M4 28C4 16 11 7 26 4C21 15 14 23 4 28Z"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path d="M4 28C12 20 18 13 26 4" stroke="currentColor" strokeWidth="0.9" opacity="0.65" />
      </svg>
      <svg data-botanical-leaf width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path
          d="M28 28C28 16 21 7 6 4C11 15 18 23 28 28Z"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path d="M28 28C20 20 14 13 6 4" stroke="currentColor" strokeWidth="0.9" opacity="0.65" />
      </svg>
    </div>
  );
}

/**
 * Coreografía GSAP ScrollTrigger compartida para todas las invitaciones:
 * - Portada cinematográfica: monograma -> título -> máscara fotográfica -> detalles.
 * - Títulos revelados mediante máscara y líneas decorativas que se dibujan.
 * - Nunca oculta secciones al regresar hacia arriba (`once: true`).
 */
export function useInvitationScrollChoreography(
  containerRef: RefObject<HTMLDivElement | null>,
  profile: SignatureMotionProfile,
  enabled: boolean,
) {
  const { reducedMotion } = useMotionPreferences();

  useGSAP(
    () => {
      if (reducedMotion || !enabled || !containerRef.current) return;
      const root = containerRef.current;
      const speed = profile.speedMultiplier;

      // 1. Entrada cinematográfica de Portada
      const coverMonogram = root.querySelector('[data-cover-monogram]');
      const coverTitle = root.querySelector('[data-cover-title]');
      const coverPhoto = root.querySelector('[data-cover-photo]');
      const coverMeta = root.querySelector('[data-cover-meta]');

      const coverTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      if (coverMonogram) {
        coverTl.fromTo(
          coverMonogram,
          { opacity: 0, y: 12, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.55 * speed, clearProps: 'transform,opacity' },
        );
      }
      if (coverTitle) {
        coverTl.fromTo(
          coverTitle,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.65 * speed, clearProps: 'transform,opacity' },
          '-=0.3',
        );
      }
      if (coverPhoto) {
        coverTl.fromTo(
          coverPhoto,
          { clipPath: 'inset(8% 4% 8% 4% round 24px)', scale: 1.05, opacity: 0.75 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 24px)',
            scale: 1,
            opacity: 1,
            duration: 0.85 * speed,
            clearProps: 'clipPath,transform,opacity',
          },
          '-=0.38',
        );
      }
      if (coverMeta) {
        coverTl.fromTo(
          coverMeta,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.5 * speed, clearProps: 'transform,opacity' },
          '-=0.4',
        );
      }

      // 2. Separadores y ornamentos que se dibujan progresivamente
      const dividers = root.querySelectorAll<HTMLElement>('[data-anim-divider]');
      dividers.forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.72 * speed,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: line,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });

      // 3. Cuenta regresiva escalonada
      const countdownCards = root.querySelectorAll<HTMLElement>('[data-countdown-box]');
      if (countdownCards.length > 0) {
        gsap.fromTo(
          countdownCards,
          { opacity: 0, y: 16, scale: 0.94 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.52 * speed,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: countdownCards[0],
              start: 'top 88%',
              once: true,
            },
          },
        );
      }

      // 4. Fotografías secundarias con acercamiento suave
      const photos = root.querySelectorAll<HTMLElement>('[data-anim-photo]');
      photos.forEach((photo) => {
        gsap.fromTo(
          photo,
          { scale: 1.07, opacity: 0.82 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.95 * speed,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: photo,
              start: 'top 86%',
              once: true,
            },
          },
        );
      });
    },
    { scope: containerRef, dependencies: [reducedMotion, enabled, profile.id, profile.speedMultiplier] },
  );
}
