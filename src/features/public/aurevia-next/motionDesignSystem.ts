import { useEffect, useState, type RefObject } from 'react';

/**
 * AUREVIA NEXT — MOTION DESIGN SYSTEM & CINEMATIC EDITORIAL LUXURY TOKENS
 * Paleta oficial unificada (sin amarillos saturados) y constantes de ritmo,
 * curvas de aceleración, perspectiva y suspensión fuera de pantalla.
 */
export const CINEMATIC_LUXURY_PALETTE = {
  obsidian: '#080808',
  warmBlack: '#141210',
  deepChocolate: '#211C18',
  editorialIvory: '#FAF7F2',
  pearlWhite: '#FFFDFA',
  champagne: '#EDE2D2',
  metallicGold: '#B99A65',
  lightGold: '#D7BD91',
  darkText: '#342D27',
} as const;

export const MOTION_EASING = {
  editorialReveal: 'power3.out',
  sculpturalSmooth: 'power2.inOut',
  gentleSettle: 'expo.out',
  scrubLinear: 'none',
  cssEditorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;

export const MOTION_DURATION = {
  micro: 0.32,
  reveal: 0.78,
  monumental: 1.08,
  transition: 0.65,
} as const;

export const MOTION_PERSPECTIVE = {
  heroPx: 1120,
  galleryPx: 1260,
  deviceStagePx: 1320,
  portalStagePx: 1240,
} as const;

/**
 * Navegación suave hacia cualquier escena comercial respetando anclas directas y URL hash.
 */
export function navigateToCinematicScene(sceneId: string, focus = false) {
  if (typeof document === 'undefined') return;
  const normalizedId = sceneId === 'aurevia-social' ? 'social' : sceneId;
  const target =
    document.getElementById(normalizedId) ??
    (normalizedId === 'personaliza' ? document.getElementById('selector') : null) ??
    (normalizedId === 'selector' ? document.getElementById('personaliza') : null);

  if (target) {
    const reducedMotion = Boolean(target.closest('[data-aurevia-motion="reduced"]')) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (focus) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    target.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  }
}

/**
 * Hook compartido para pausar animaciones continuas cuando una escena sale del viewport.
 */
export function useSceneViewportActive(
  ref: RefObject<HTMLElement | null>,
  rootMargin = '160px 0px',
): boolean {
  const [active, setActive] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      ([entry]) => {
        setActive(Boolean(entry?.isIntersecting));
      },
      { rootMargin, threshold: 0.01 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);

  return active;
}
