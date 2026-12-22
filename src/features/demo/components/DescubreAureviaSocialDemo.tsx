import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  MessageCircle,
  RefreshCw,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { SliceRevealer } from './SliceRevealer';
import { DescubreAureviaSocialTitleSvg } from './DescubreAureviaSocialTitleSvg';
import { AureviaElasticTitle } from './AureviaElasticTitle';
import { BODA_VALERIA_PHOTOS } from '../bodaValeriaMedia';
import './socialCinematic.css';
import './aureviaSocialDemo.css';

gsap.registerPlugin(ScrollTrigger);

const OFFICIAL_LOGO_SRC = '/images/brand/aurevia-social-logo-official.png';
const DESCUBRE_VISUAL_SRC = '/images/social/descubre-aurevia-social.jpg';

export interface DescubreAureviaSocialDemoProps {
  weddingEdition?: boolean;
  coupleTitle: string;
  monogram: string;
  eventCategoryLabel: string;
  photos: Array<{ src: string; label: string }>;
  theme: {
    backgroundColor: string;
    primaryColor: string;
    accentColor: string;
    textColor: string;
  };
  discoverHref: string;
  onSkipToFullSocial: () => void;
  onExitToInvitation: () => void;
}

interface CelebrationMediaItem {
  id: string;
  src: string;
  fallback: string;
  category: string;
  label: string;
  focus: string;
}

const UNIVERSAL_CELEBRATION_LIST: readonly CelebrationMediaItem[] = [
  {
    id: 'boda',
    src: '/images/editorial/wedding-moment-1.webp',
    fallback: '/images/editorial/wedding-moment-1.jpg',
    category: 'Boda',
    label: 'Salida entre pétalos bajo luz natural',
    focus: '50% 30%',
  },
  {
    id: 'xv',
    src: '/images/demo/xv-glam-closing.webp',
    fallback: '/images/demo/xv-glam-closing.jpg',
    category: 'XV Años',
    label: 'Emoción y celebración en familia',
    focus: '50% 22%',
  },
  {
    id: 'cumpleanos',
    src: '/images/editorial/birthday-moment-1.webp',
    fallback: '/images/editorial/birthday-moment-1.jpg',
    category: 'Cumpleaños',
    label: 'Brindis compartido entre amigos',
    focus: '50% 32%',
  },
  {
    id: 'babyShower',
    src: '/images/editorial/baby-shower-cover.webp',
    fallback: '/images/editorial/baby-shower-cover.jpg',
    category: 'Baby Shower',
    label: 'Dulce espera rodeada de seres queridos',
    focus: '50% 20%',
  },
  {
    id: 'baile',
    src: '/images/editorial/wedding-moment-2.webp',
    fallback: '/images/editorial/wedding-moment-2.jpg',
    category: 'Celebración',
    label: 'Primer baile bajo las luces cálidas',
    focus: '50% 30%',
  },
  {
    id: 'brindis',
    src: '/images/steps/step-4-disfruta.webp',
    fallback: '/images/steps/step-4-disfruta.jpg',
    category: 'Recuerdos en vivo',
    label: 'Instantes espontáneos desde cada mesa',
    focus: '50% 34%',
  },
  {
    id: 'graduacion',
    src: '/images/editorial/graduation-cover.webp',
    fallback: '/images/editorial/graduation-cover.jpg',
    category: 'Graduación',
    label: 'Orgullo y celebración compartida',
    focus: '50% 24%',
  },
] as const;

const MEDIA_BY_ID = {
  boda: UNIVERSAL_CELEBRATION_LIST[0],
  xv: UNIVERSAL_CELEBRATION_LIST[1],
  cumpleanos: UNIVERSAL_CELEBRATION_LIST[2],
  babyShower: UNIVERSAL_CELEBRATION_LIST[3],
  baile: UNIVERSAL_CELEBRATION_LIST[4],
  brindis: UNIVERSAL_CELEBRATION_LIST[5],
  graduacion: UNIVERSAL_CELEBRATION_LIST[6],
} as const;

const WEDDING_TOUR_LIST: readonly CelebrationMediaItem[] = [
  {
    id: 'w01',
    src: BODA_VALERIA_PHOTOS['01'].src,
    fallback: BODA_VALERIA_PHOTOS['01'].src,
    category: 'Recién casados',
    label: BODA_VALERIA_PHOTOS['01'].alt,
    focus: BODA_VALERIA_PHOTOS['01'].focus,
  },
  {
    id: 'w03',
    src: BODA_VALERIA_PHOTOS['03'].src,
    fallback: BODA_VALERIA_PHOTOS['03'].src,
    category: 'En familia',
    label: BODA_VALERIA_PHOTOS['03'].alt,
    focus: BODA_VALERIA_PHOTOS['03'].focus,
  },
  {
    id: 'w10',
    src: BODA_VALERIA_PHOTOS['10'].src,
    fallback: BODA_VALERIA_PHOTOS['10'].src,
    category: 'Con la novia',
    label: BODA_VALERIA_PHOTOS['10'].alt,
    focus: BODA_VALERIA_PHOTOS['10'].focus,
  },
  {
    id: 'w11',
    src: BODA_VALERIA_PHOTOS['11'].src,
    fallback: BODA_VALERIA_PHOTOS['11'].src,
    category: 'El brindis',
    label: BODA_VALERIA_PHOTOS['11'].alt,
    focus: BODA_VALERIA_PHOTOS['11'].focus,
  },
  {
    id: 'w04',
    src: BODA_VALERIA_PHOTOS['04'].src,
    fallback: BODA_VALERIA_PHOTOS['04'].src,
    category: 'Los anillos',
    label: BODA_VALERIA_PHOTOS['04'].alt,
    focus: BODA_VALERIA_PHOTOS['04'].focus,
  },
  {
    id: 'w09',
    src: BODA_VALERIA_PHOTOS['09'].src,
    fallback: BODA_VALERIA_PHOTOS['09'].src,
    category: 'El sí en el jardín',
    label: BODA_VALERIA_PHOTOS['09'].alt,
    focus: BODA_VALERIA_PHOTOS['09'].focus,
  },
  {
    id: 'w07',
    src: BODA_VALERIA_PHOTOS['07'].src,
    fallback: BODA_VALERIA_PHOTOS['07'].src,
    category: 'Primer baile',
    label: BODA_VALERIA_PHOTOS['07'].alt,
    focus: BODA_VALERIA_PHOTOS['07'].focus,
  },
  {
    id: 'w12',
    src: BODA_VALERIA_PHOTOS['12'].src,
    fallback: BODA_VALERIA_PHOTOS['12'].src,
    category: 'Baile en la pista',
    label: BODA_VALERIA_PHOTOS['12'].alt,
    focus: BODA_VALERIA_PHOTOS['12'].focus,
  },
  {
    id: 'w08',
    src: BODA_VALERIA_PHOTOS['08'].src,
    fallback: BODA_VALERIA_PHOTOS['08'].src,
    category: 'Abrazo con mamá',
    label: BODA_VALERIA_PHOTOS['08'].alt,
    focus: BODA_VALERIA_PHOTOS['08'].focus,
  },
  {
    id: 'w13',
    src: BODA_VALERIA_PHOTOS['13'].src,
    fallback: BODA_VALERIA_PHOTOS['13'].src,
    category: 'Corte de la torta',
    label: BODA_VALERIA_PHOTOS['13'].alt,
    focus: BODA_VALERIA_PHOTOS['13'].focus,
  },
  {
    id: 'w06',
    src: BODA_VALERIA_PHOTOS['06'].src,
    fallback: BODA_VALERIA_PHOTOS['06'].src,
    category: 'La fiesta',
    label: BODA_VALERIA_PHOTOS['06'].alt,
    focus: BODA_VALERIA_PHOTOS['06'].focus,
  },
] as const;

const DESCUBRE_BOKEH = [
  { id: 'db1', left: '49%', top: '12%', size: 54, delay: '0s', dur: '7.5s' },
  { id: 'db2', left: '56%', top: '20%', size: 38, delay: '-2.2s', dur: '9s' },
  { id: 'db3', left: '91%', top: '18%', size: 46, delay: '-4s', dur: '8.2s' },
  { id: 'db4', left: '52%', top: '56%', size: 68, delay: '-1.5s', dur: '6.5s' },
  { id: 'db5', left: '84%', top: '76%', size: 42, delay: '-3.1s', dur: '8.8s' },
] as const;

const AMBIENT_BOKEH = [
  { id: 'b1', left: '8%', top: '78%', size: 86, opacity: 0.34, delay: '0s', dur: '14s' },
  { id: 'b2', left: '15%', top: '66%', size: 42, opacity: 0.24, delay: '-4s', dur: '11s' },
  { id: 'b3', left: '86%', top: '22%', size: 68, opacity: 0.26, delay: '-2s', dur: '16s' },
  { id: 'b4', left: '78%', top: '74%', size: 54, opacity: 0.22, delay: '-7s', dur: '13s' },
  { id: 'b5', left: '24%', top: '18%', size: 36, opacity: 0.2, delay: '-5s', dur: '15s' },
] as const;

const AMBIENT_PARTICLES = [
  { id: 'p1', left: '18%', top: '72%', size: 3, delay: '0s', dur: '9s' },
  { id: 'p2', left: '31%', top: '84%', size: 2.5, delay: '-2.5s', dur: '11s' },
  { id: 'p3', left: '44%', top: '26%', size: 3, delay: '-5s', dur: '10s' },
  { id: 'p4', left: '58%', top: '78%', size: 2, delay: '-1.5s', dur: '12s' },
  { id: 'p5', left: '67%', top: '34%', size: 3.5, delay: '-4s', dur: '10.5s' },
  { id: 'p6', left: '76%', top: '64%', size: 2.5, delay: '-6s', dur: '13s' },
  { id: 'p7', left: '84%', top: '48%', size: 2, delay: '-3s', dur: '9.5s' },
  { id: 'p8', left: '26%', top: '38%', size: 2.5, delay: '-7s', dur: '11.5s' },
] as const;

/* Global 3D depth sparkles & light flares that come and go across the entire Aurevia Social flow */
const GLOBAL_3D_SPARKLES = [
  { id: 's1', left: '9%', top: '16%', size: 18, delay: '0s', dur: '6.8s', plane: 'mid' },
  { id: 's2', left: '88%', top: '14%', size: 22, delay: '-1.8s', dur: '7.4s', plane: 'near' },
  { id: 's3', left: '16%', top: '42%', size: 14, delay: '-3.2s', dur: '6.2s', plane: 'far' },
  { id: 's4', left: '91%', top: '46%', size: 20, delay: '-0.9s', dur: '7.8s', plane: 'mid' },
  { id: 's5', left: '7%', top: '74%', size: 24, delay: '-4.4s', dur: '8.2s', plane: 'near' },
  { id: 's6', left: '84%', top: '78%', size: 16, delay: '-2.5s', dur: '6.6s', plane: 'mid' },
  { id: 's7', left: '24%', top: '88%', size: 15, delay: '-5.1s', dur: '7.2s', plane: 'far' },
  { id: 's8', left: '72%', top: '24%', size: 13, delay: '-3.7s', dur: '6.4s', plane: 'far' },
  { id: 's9', left: '34%', top: '12%', size: 16, delay: '-1.2s', dur: '7.6s', plane: 'mid' },
  { id: 's10', left: '66%', top: '86%', size: 20, delay: '-4.8s', dur: '8.0s', plane: 'near' },
  { id: 's11', left: '5%', top: '56%', size: 15, delay: '-2.1s', dur: '6.9s', plane: 'mid' },
  { id: 's12', left: '94%', top: '66%', size: 18, delay: '-5.6s', dur: '7.5s', plane: 'near' },
] as const;

const GLOBAL_3D_FLARES = [
  { id: 'f1', left: '12%', top: '22%', size: 170, delay: '0s', dur: '9.5s' },
  { id: 'f2', left: '86%', top: '32%', size: 210, delay: '-3.2s', dur: '11.2s' },
  { id: 'f3', left: '14%', top: '78%', size: 190, delay: '-6.0s', dur: '10.4s' },
  { id: 'f4', left: '88%', top: '82%', size: 165, delay: '-1.9s', dur: '8.8s' },
  { id: 'f5', left: '50%', top: '10%', size: 240, delay: '-4.5s', dur: '12.0s' },
] as const;

export function DescubreAureviaSocialDemo({
  weddingEdition = false,
  monogram,
  theme,
  discoverHref,
  onSkipToFullSocial,
  onExitToInvitation,
}: DescubreAureviaSocialDemoProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroTrackRef = useRef<HTMLDivElement | null>(null);
  const splitTrackRef = useRef<HTMLDivElement | null>(null);

  const [heroOffscreen, setHeroOffscreen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [capturaFlash, setCapturaFlash] = useState(false);
  const [cameraAltView, setCameraAltView] = useState(false);

  const activeList = weddingEdition ? WEDDING_TOUR_LIST : UNIVERSAL_CELEBRATION_LIST;

  const sceneMedia = useMemo(() => {
    if (!weddingEdition) {
      return {
        capTopLeft: { item: MEDIA_BY_ID.boda, idx: 0 },
        capBotLeft: { item: MEDIA_BY_ID.babyShower, idx: 3 },
        capCenter: { item: MEDIA_BY_ID.xv, idx: 1 },
        capTopRight: { item: MEDIA_BY_ID.cumpleanos, idx: 2 },
        capBotRight: { item: MEDIA_BY_ID.graduacion, idx: 6 },
        capThumb: MEDIA_BY_ID.boda.src,
        compLeftTop: { item: MEDIA_BY_ID.boda, idx: 0 },
        compLeftBot: { item: MEDIA_BY_ID.cumpleanos, idx: 2 },
        compCenter: { item: MEDIA_BY_ID.baile, idx: 4 },
        compRightTop: { item: MEDIA_BY_ID.xv, idx: 1 },
        compRightBot: { item: MEDIA_BY_ID.babyShower, idx: 3 },
        dedica: { item: MEDIA_BY_ID.boda, idx: 0 },
        reviveHero: { item: MEDIA_BY_ID.xv, idx: 1 },
        reviveTop: { item: MEDIA_BY_ID.boda, idx: 0 },
        reviveBot: { item: MEDIA_BY_ID.cumpleanos, idx: 2 },
      };
    }
    return {
      capTopLeft: { item: WEDDING_TOUR_LIST[0], idx: 0 }, // 01 Recién casados
      capBotLeft: { item: WEDDING_TOUR_LIST[1], idx: 1 }, // 03 En familia
      capCenter: cameraAltView
        ? { item: WEDDING_TOUR_LIST[5], idx: 5 } // 09 El sí en el jardín
        : { item: WEDDING_TOUR_LIST[2], idx: 2 }, // 10 Con la novia
      capTopRight: { item: WEDDING_TOUR_LIST[3], idx: 3 }, // 11 El brindis
      capBotRight: { item: WEDDING_TOUR_LIST[4], idx: 4 }, // 04 Los anillos
      capThumb: WEDDING_TOUR_LIST[0].src,
      compLeftTop: { item: WEDDING_TOUR_LIST[5], idx: 5 }, // 09
      compLeftBot: { item: WEDDING_TOUR_LIST[3], idx: 3 }, // 11
      compCenter: { item: WEDDING_TOUR_LIST[6], idx: 6 }, // 07 vertical center
      compRightTop: { item: WEDDING_TOUR_LIST[7], idx: 7 }, // 12
      compRightBot: { item: WEDDING_TOUR_LIST[8], idx: 8 }, // 08
      dedica: { item: WEDDING_TOUR_LIST[8], idx: 8 }, // 08
      reviveHero: { item: WEDDING_TOUR_LIST[6], idx: 6 }, // 07 vertical
      reviveTop: { item: WEDDING_TOUR_LIST[9], idx: 9 }, // 13 horizontal
      reviveBot: { item: WEDDING_TOUR_LIST[10], idx: 10 }, // 06 horizontal
    };
  }, [cameraAltView, weddingEdition]);

  const triggerCapturaFlash = useCallback(() => {
    setCapturaFlash(true);
    window.setTimeout(() => setCapturaFlash(false), 260);
  }, []);

  const handleToggleCameraView = useCallback(() => {
    setCameraAltView((prev) => !prev);
    triggerCapturaFlash();
  }, [triggerCapturaFlash]);

  const themeVars = useMemo<CSSProperties>(
    () =>
      ({
        ['--ny-emerald' as string]: theme.primaryColor || '#0B2E1E',
        ['--ny-gold' as string]: theme.accentColor || '#C5A059',
      }) as CSSProperties,
    [theme.accentColor, theme.primaryColor],
  );

  const handleScrollDownCue = useCallback(() => {
    window.scrollBy({ top: Math.round(window.innerHeight * 0.65), behavior: 'smooth' });
  }, []);

  const openLightbox = useCallback((idx: number) => {
    setLightboxIdx(idx);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxIdx(null);
  }, []);

  const stepLightbox = useCallback(
    (delta: number) => {
      setLightboxIdx((prev) => {
        if (prev === null) return null;
        return (prev + delta + activeList.length) % activeList.length;
      });
    },
    [activeList.length],
  );

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, closeLightbox, stepLightbox]);

  useEffect(() => {
    const heroEl = heroTrackRef.current;
    if (!heroEl || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setHeroOffscreen(!entry?.isIntersecting),
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    io.observe(heroEl);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // Opening monumental AUREVIA / SOCIAL split logo (100% visible at scroll = 0)
      const heroTrack = heroTrackRef.current;
      if (heroTrack) {
        const logoTop = heroTrack.querySelector('.ny-logo-half--top');
        const logoBottom = heroTrack.querySelector('.ny-logo-half--bottom');
        const heroGlow = heroTrack.querySelector('.ny-emerald-glow');
        const heroRays = heroTrack.querySelector('.ny-volumetric-rays');
        const heroBokeh = heroTrack.querySelector('.ny-bokeh-layer');
        const heroParticles = heroTrack.querySelector('.ny-particles-layer');
        const heroCue = heroTrack.querySelector('.ny-emerald-cue');
        const messageStage = heroTrack.querySelector('.ny-opening-message');

        const heroScroll = gsap.timeline({
          scrollTrigger: {
            trigger: heroTrack,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });

        heroScroll
          .fromTo(heroCue, { opacity: 0.9, y: 0 }, { opacity: 0, y: 12, ease: 'none', duration: 0.14 }, 0)
          .fromTo(heroGlow, { scale: 1, opacity: 1 }, { scale: 1.42, opacity: 0.65, ease: 'none', duration: 0.85 }, 0)
          .fromTo(heroRays, { xPercent: 0, opacity: 1 }, { xPercent: 8, opacity: 0.35, ease: 'none', duration: 1 }, 0)
          .fromTo(heroBokeh, { yPercent: 0 }, { yPercent: -16, ease: 'none', duration: 1 }, 0)
          .fromTo(heroParticles, { yPercent: 0 }, { yPercent: -24, ease: 'none', duration: 1 }, 0)
          .fromTo(
            logoTop,
            { yPercent: 0, scale: 1, opacity: 1 },
            { yPercent: -56, scale: 0.84, opacity: 0.14, ease: 'power1.inOut', duration: 0.58 },
            0.02,
          )
          .fromTo(
            logoBottom,
            { yPercent: 0, scale: 1, opacity: 1 },
            { yPercent: 56, scale: 0.84, opacity: 0.14, ease: 'power1.inOut', duration: 0.58 },
            0.02,
          )
          .fromTo(
            messageStage,
            { opacity: 0, y: 20, scale: 0.98 },
            { opacity: 1, y: 0, scale: 1, ease: 'power2.out', duration: 0.42 },
            0.22,
          );
      }

      // Transition split-title: RECUERDOS / COMPARTIDOS (exact same parting effect as AUREVIA / SOCIAL)
      const splitTrack = splitTrackRef.current;
      if (splitTrack) {
        const upperWord = splitTrack.querySelector('.ny-split-word--upper');
        const lowerWord = splitTrack.querySelector('.ny-split-word--lower');
        const splitDivider = splitTrack.querySelector('.ny-split-divider');
        const splitGlow = splitTrack.querySelector('.ny-split-glow');
        const revealBox = splitTrack.querySelector('.ny-split-reveal');

        const splitTl = gsap.timeline({
          scrollTrigger: {
            trigger: splitTrack,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });

        splitTl
          .fromTo(
            splitGlow,
            { scale: 1, opacity: 0.9 },
            { scale: 1.4, opacity: 0.55, ease: 'none', duration: 0.85 },
            0,
          )
          .fromTo(
            splitDivider,
            { opacity: 1, scaleX: 1 },
            { opacity: 0, scaleX: 0.3, ease: 'power1.in', duration: 0.24 },
            0.02,
          )
          .fromTo(
            upperWord,
            { y: 0, scale: 1, opacity: 1 },
            {
              y: () => -Math.min(window.innerHeight * 0.26, 210),
              scale: 0.84,
              opacity: 0.2,
              ease: 'power1.inOut',
              duration: 0.6,
            },
            0.02,
          )
          .fromTo(
            lowerWord,
            { y: 0, scale: 1, opacity: 1 },
            {
              y: () => Math.min(window.innerHeight * 0.26, 210),
              scale: 0.84,
              opacity: 0.2,
              ease: 'power1.inOut',
              duration: 0.6,
            },
            0.02,
          )
          .fromTo(
            revealBox,
            { opacity: 0, y: 20, scale: 0.98 },
            { opacity: 1, y: 0, scale: 1, ease: 'power2.out', duration: 0.42 },
            0.24,
          );
      }

      // Stage 01 Descubre: subtle subcopy reveal (SVG title handles its own iniciarAurevia animation)
      const s1 = rootEl.querySelector('#stage-descubre');
      if (s1) {
        const subCopy = s1.querySelector('.asx-descubre-subcopy');
        if (subCopy) {
          gsap.fromTo(
            subCopy,
            { opacity: 0, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.65,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: s1,
                start: 'top 82%',
                once: true,
              },
            },
          );
        }
      }

      // Stage 04 Dedica: bidirectional entrance of the ivory dedication card alongside SliceRevealer (down & up)
      const s4 = rootEl.querySelector('#stage-dedica');
      if (s4) {
        const ivoryCard = s4.querySelector('.asx-dedica-card');
        if (ivoryCard) {
          gsap.fromTo(
            ivoryCard,
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: s4,
                start: 'top 82%',
                end: 'bottom 12%',
                toggleActions: 'restart none restart reset',
                invalidateOnRefresh: true,
              },
            },
          );
        }
      }
    }, rootEl);

    return () => ctx.revert();
  }, []);

  const activeLightboxMedia =
    lightboxIdx !== null ? activeList[lightboxIdx] : null;

  return (
    <section
      ref={rootRef}
      className="ny-root"
      style={themeVars}
      aria-label="Aurevia Social — Experiencia visual interactiva"
    >
      {/* Global 3D Depth Sparkles & Volumetric Flares spanning the entire Aurevia Social section */}
      <div className="asx-global-3d-atmosphere" aria-hidden="true">
        <div className="asx-3d-beam-sweep" />

        {GLOBAL_3D_FLARES.map((fl) => (
          <span
            key={fl.id}
            className="asx-3d-flare-orb"
            style={{
              left: fl.left,
              top: fl.top,
              width: `${fl.size}px`,
              height: `${fl.size}px`,
              animationDelay: fl.delay,
              animationDuration: fl.dur,
            }}
          />
        ))}

        {GLOBAL_3D_SPARKLES.map((sp) => (
          <svg
            key={sp.id}
            viewBox="0 0 24 24"
            className={`asx-3d-sparkle asx-3d-sparkle--${sp.plane}`}
            style={{
              left: sp.left,
              top: sp.top,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              animationDelay: sp.delay,
              animationDuration: sp.dur,
            }}
          >
            <path
              d="M12 0.5 L14.1 9.9 L23.5 12 L14.1 14.1 L12 23.5 L9.9 14.1 L0.5 12 L9.9 9.9 Z"
              fill="currentColor"
            />
          </svg>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          OPENING: MONUMENTAL OFFICIAL LOGO SPLIT OVER ANIMATED DEEP EMERALD
          ═══════════════════════════════════════════════════════════════════════ */}
      <div
        ref={heroTrackRef}
        className={`ny-hero-track ${heroOffscreen ? 'is-ambient-paused' : ''}`}
      >
        <div className="ny-hero-sticky">
          <div className="ny-emerald-gradient-motion" aria-hidden="true" />
          <div className="ny-volumetric-rays" aria-hidden="true" />
          <div className="ny-emerald-glow" aria-hidden="true" />

          <div className="ny-bokeh-layer" aria-hidden="true">
            {AMBIENT_BOKEH.map((orb) => (
              <span
                key={orb.id}
                className="ny-bokeh-orb"
                style={{
                  left: orb.left,
                  top: orb.top,
                  width: `${orb.size}px`,
                  height: `${orb.size}px`,
                  opacity: orb.opacity,
                  animationDelay: orb.delay,
                  animationDuration: orb.dur,
                }}
              />
            ))}
          </div>

          <div className="ny-particles-layer" aria-hidden="true">
            {AMBIENT_PARTICLES.map((pt) => (
              <span
                key={pt.id}
                className="ny-dust-particle"
                style={{
                  left: pt.left,
                  top: pt.top,
                  width: `${pt.size}px`,
                  height: `${pt.size}px`,
                  animationDelay: pt.delay,
                  animationDuration: pt.dur,
                }}
              />
            ))}
          </div>

          <div className="ny-emerald-logo-stage" role="img" aria-label="Aurevia Social">
            <div className="ny-logo-split-stack">
              <img
                src={OFFICIAL_LOGO_SRC}
                alt=""
                aria-hidden="true"
                className="ny-emerald-logo ny-logo-half ny-logo-half--top"
                loading="eager"
              />
              <img
                src={OFFICIAL_LOGO_SRC}
                alt=""
                aria-hidden="true"
                className="ny-emerald-logo ny-logo-half ny-logo-half--bottom"
                loading="eager"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleScrollDownCue}
            className="ny-emerald-cue"
            aria-label="Desliza hacia abajo para descubrir Aurevia Social"
          >
            <span className="ny-scroll-cue-label">Desliza hacia abajo</span>
            <span className="ny-scroll-cue-mouse" aria-hidden="true">
              <span className="ny-scroll-cue-dot" />
            </span>
            <span className="ny-scroll-cue-chevrons" aria-hidden="true">
              <ChevronDown className="h-4 w-4 ny-scroll-chev ny-scroll-chev--1" />
              <ChevronDown className="h-4 w-4 ny-scroll-chev ny-scroll-chev--2" />
            </span>
          </button>

          <div className="ny-opening-message">
            <span className="ny-stage1-kicker">
              <span className="ny-diamond" aria-hidden="true" />
              <span>AUREVIA SOCIAL</span>
              <span className="ny-diamond" aria-hidden="true" />
            </span>
            <p className="ny-stage1-sub">
              Una celebración se vive una vez. Sus recuerdos pueden quedarse para siempre.
            </p>
            <p className="ny-stage1-desc">
              Comparte fotografías, mensajes y momentos especiales. Reúne los recuerdos de todos
              en un espacio privado de tu celebración.
            </p>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TRANSITION: SPLIT-TITLE VERTICAL PARTING (mirrors AUREVIA / SOCIAL opening)
          ═══════════════════════════════════════════════════════════════════════ */}
      <div ref={splitTrackRef} className="ny-split-track">
        <div className="ny-split-sticky">
          <div className="ny-split-glow" aria-hidden="true" />

          <div className="ny-split-stack" aria-hidden="true">
            <div className="ny-split-word ny-split-word--upper">RECUERDOS</div>
            <div className="ny-split-divider">
              <span />
              <i />
              <span />
            </div>
            <div className="ny-split-word ny-split-word--lower">COMPARTIDOS</div>
          </div>

          <div className="ny-split-reveal">
            <span className="ny-split-reveal-eyebrow">
              <span className="ny-diamond" aria-hidden="true" />
              <span>Fotografías · Mensajes · Momentos en vivo</span>
              <span className="ny-diamond" aria-hidden="true" />
            </span>
            <p className="ny-split-reveal-copy">
              Cada invitado mira tu celebración desde un ángulo irrepetible. Aurevia Social reúne
              esas fotografías, videos y dedicatorias en una experiencia privada hecha a la medida
              de tu celebración.
            </p>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          STAGE 01 — DESCUBRE (Restored Cinema Visual + Vertical SliceRevealer)
          ═══════════════════════════════════════════════════════════════════════ */}
      <section id="stage-descubre" className="asx-descubre-track">
        <div className="asx-descubre-sticky">
          <div className="asx-descubre-media">
            <SliceRevealer
              orientation="vertical"
              origin="bottom"
              slicesTotal={6}
              slicesColor="#06170f"
              duration={1.0}
              stagger={0.075}
            >
              <img
                src={DESCUBRE_VISUAL_SRC}
                alt="Aurevia Social en smartphone dorado sobre mármol con luces cálidas y flores blancas"
                className="asx-descubre-media-img"
                loading="eager"
              />
            </SliceRevealer>
            <div className="asx-descubre-left-veil" aria-hidden="true" />
            <div className="asx-descubre-light-sweep" aria-hidden="true" />
          </div>

          <div className="asx-descubre-bokeh-layer" aria-hidden="true">
            {DESCUBRE_BOKEH.map((orb) => (
              <span
                key={orb.id}
                className="asx-descubre-bokeh-orb"
                style={{
                  left: orb.left,
                  top: orb.top,
                  width: `${orb.size}px`,
                  height: `${orb.size}px`,
                  animationDelay: orb.delay,
                  animationDuration: orb.dur,
                }}
              />
            ))}
            <span className="asx-descubre-gold-glint" />
          </div>

          <div className="asx-descubre-content">
            <div className="asx-descubre-copy-wrap">
              <h2 className="asx-descubre-heading-svg-wrap">
                <span className="sr-only">Descubre Aurevia Social</span>
                <DescubreAureviaSocialTitleSvg />
              </h2>
              <p className="asx-descubre-subcopy">
                Un espacio privado donde tus invitados comparten, viven y conservan los recuerdos
                de tu celebración.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          STAGE 02 — CAPTURA (Restored Camera Centerpiece + Alternating SliceRevealer)
          ═══════════════════════════════════════════════════════════════════════ */}
      <section id="stage-captura" className="asx-stage asx-stage--captura">
        <div className="asx-captura-ambient" aria-hidden="true">
          <span className="asx-captura-bokeh asx-captura-bokeh--tr" />
          <span className="asx-captura-bokeh asx-captura-bokeh--tl" />
          <span className="asx-captura-floor-glow" />
        </div>

        <div className="asx-container">
          <header className="asx-captura-header">
            <AureviaElasticTitle
              ariaLabel="Captura el momento."
              className="asx-title asx-captura-title"
              withDivider
            >
              Captura <em>el momento.</em>
            </AureviaElasticTitle>
            <p className="asx-captura-copy">
              Cada invitado comparte fotos y videos desde su celular. Los recuerdos se reúnen en
              una galería privada.
            </p>
          </header>

          <div className="asx-captura-showcase">
            <div className="asx-captura-side asx-captura-side--left">
              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.capTopLeft.idx)}
                className="asx-captura-tile asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.capTopLeft.item.category}`}
              >
                <SliceRevealer orientation="horizontal" origin="left" slicesTotal={4} slicesColor="#092016" delay={0.05}>
                  <img
                    src={sceneMedia.capTopLeft.item.src}
                    alt={sceneMedia.capTopLeft.item.label}
                    style={{ objectPosition: sceneMedia.capTopLeft.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-photo-tag">{sceneMedia.capTopLeft.item.category}</span>
              </button>

              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.capBotLeft.idx)}
                className="asx-captura-tile asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.capBotLeft.item.category}`}
              >
                <SliceRevealer orientation="horizontal" origin="left" slicesTotal={4} slicesColor="#092016" delay={0.14}>
                  <img
                    src={sceneMedia.capBotLeft.item.src}
                    alt={sceneMedia.capBotLeft.item.label}
                    style={{ objectPosition: sceneMedia.capBotLeft.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-photo-tag">{sceneMedia.capBotLeft.item.category}</span>
              </button>
            </div>

            <div className="asx-captura-phone">
              <div className="asx-cam-bezel">
                <div className="asx-cam-screen">
                  <div className="asx-cam-bar" aria-hidden="true">
                    <Zap className="h-3.5 w-3.5 text-[#E4C684]" />
                    <span>HDR</span>
                    <Sparkles className="h-3.5 w-3.5 text-[#FAF7F2]/80" />
                  </div>

                  <button
                    type="button"
                    onClick={() => openLightbox(sceneMedia.capCenter.idx)}
                    className="asx-cam-frame"
                    aria-label={`Ampliar fotografía protagonista: ${sceneMedia.capCenter.item.category}`}
                  >
                    <SliceRevealer orientation="vertical" origin="alternate" slicesTotal={5} slicesColor="#070d0a">
                      <img
                        src={sceneMedia.capCenter.item.src}
                        alt={sceneMedia.capCenter.item.label}
                        style={{ objectPosition: sceneMedia.capCenter.item.focus }}
                        loading="lazy"
                      />
                    </SliceRevealer>
                    {capturaFlash && <span className="asx-cam-flash-overlay" aria-hidden="true" />}
                  </button>

                  <div className="asx-cam-dock">
                    <div className="asx-cam-mode-row" aria-hidden="true">
                      <span>VIDEO</span>
                      <span className="is-on">FOTO</span>
                      <span>RETRATO</span>
                    </div>
                    <div className="asx-cam-actions">
                      <img src={sceneMedia.capThumb} alt="" className="asx-cam-thumb" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={triggerCapturaFlash}
                        className="asx-cam-shutter"
                        aria-label="Simular captura de fotografía"
                      >
                        <span />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleCameraView}
                        className="asx-cam-flip"
                        aria-label="Cambiar vista de cámara"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="asx-captura-reflection" aria-hidden="true" />
            </div>

            <div className="asx-captura-side asx-captura-side--right">
              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.capTopRight.idx)}
                className="asx-captura-tile asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.capTopRight.item.category}`}
              >
                <SliceRevealer orientation="horizontal" origin="right" slicesTotal={4} slicesColor="#092016" delay={0.08}>
                  <img
                    src={sceneMedia.capTopRight.item.src}
                    alt={sceneMedia.capTopRight.item.label}
                    style={{ objectPosition: sceneMedia.capTopRight.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-photo-tag">{sceneMedia.capTopRight.item.category}</span>
              </button>

              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.capBotRight.idx)}
                className="asx-captura-tile asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.capBotRight.item.category}`}
              >
                <SliceRevealer orientation="horizontal" origin="right" slicesTotal={4} slicesColor="#092016" delay={0.18}>
                  <img
                    src={sceneMedia.capBotRight.item.src}
                    alt={sceneMedia.capBotRight.item.label}
                    style={{ objectPosition: sceneMedia.capBotRight.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-photo-tag">{sceneMedia.capBotRight.item.category}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          STAGE 03 — COMPARTE (Restored Warm Ivory Gallery + Ivory SliceRevealer)
          ═══════════════════════════════════════════════════════════════════════ */}
      <section id="stage-comparte" className="asx-stage asx-stage--comparte">
        <div className="asx-container">
          <div className="asx-editorial-head asx-editorial-head--center">
            <AureviaElasticTitle
              ariaLabel="Cada invitado suma un recuerdo."
              className="asx-title"
            >
              Cada invitado <em>suma un recuerdo.</em>
            </AureviaElasticTitle>
            <p className="asx-copy asx-copy--center">
              Explora la galería del evento y descubre fotografías y videos de toda la celebración
              reunidos en tiempo real.
            </p>
            <div className="asx-phone-bridge">
              <Smartphone className="h-3.5 w-3.5 text-[#876637]" aria-hidden="true" />
              <span>Conectado al instante desde el teléfono de cada invitado</span>
            </div>
          </div>

          <div className="asx-converge-grid">
            <div className="asx-converge-col">
              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.compLeftTop.idx)}
                className="asx-converge-card asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.compLeftTop.item.category}`}
              >
                <SliceRevealer orientation="vertical" origin="top" slicesTotal={4} slicesColor="#faf6ee" delay={0.04}>
                  <img
                    src={sceneMedia.compLeftTop.item.src}
                    alt={sceneMedia.compLeftTop.item.label}
                    style={{ objectPosition: sceneMedia.compLeftTop.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-reaction-chip">
                  <Heart className="h-3 w-3 fill-[#C23B3B] text-[#C23B3B]" />{' '}
                  {weddingEdition ? 'Recuerdo compartido' : '42'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.compLeftBot.idx)}
                className="asx-converge-card asx-converge-card--short asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.compLeftBot.item.category}`}
              >
                <SliceRevealer orientation="horizontal" origin="left" slicesTotal={4} slicesColor="#faf6ee" delay={0.14}>
                  <img
                    src={sceneMedia.compLeftBot.item.src}
                    alt={sceneMedia.compLeftBot.item.label}
                    style={{ objectPosition: sceneMedia.compLeftBot.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
              </button>
            </div>

            <button
              type="button"
              onClick={() => openLightbox(sceneMedia.compCenter.idx)}
              className="asx-converge-card asx-converge-center asx-interactive-photo"
              aria-label={`Ampliar fotografía: ${sceneMedia.compCenter.item.category}`}
            >
              <SliceRevealer orientation="vertical" origin="alternate" slicesTotal={6} slicesColor="#faf6ee" duration={1.02}>
                <img
                  src={sceneMedia.compCenter.item.src}
                  alt={sceneMedia.compCenter.item.label}
                  style={{ objectPosition: sceneMedia.compCenter.item.focus }}
                  loading="lazy"
                />
              </SliceRevealer>
              <span className="asx-reaction-chip asx-reaction-chip--live">
                <Sparkles className="h-3 w-3 text-[#C5A059]" />{' '}
                {weddingEdition ? 'Galería en vivo' : 'Galería viva · +128 recuerdos'}
              </span>
            </button>

            <div className="asx-converge-col">
              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.compRightTop.idx)}
                className="asx-converge-card asx-converge-card--short asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.compRightTop.item.category}`}
              >
                <SliceRevealer orientation="horizontal" origin="right" slicesTotal={4} slicesColor="#faf6ee" delay={0.08}>
                  <img
                    src={sceneMedia.compRightTop.item.src}
                    alt={sceneMedia.compRightTop.item.label}
                    style={{ objectPosition: sceneMedia.compRightTop.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
              </button>

              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.compRightBot.idx)}
                className="asx-converge-card asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.compRightBot.item.category}`}
              >
                <SliceRevealer orientation="vertical" origin="bottom" slicesTotal={4} slicesColor="#faf6ee" delay={0.18}>
                  <img
                    src={sceneMedia.compRightBot.item.src}
                    alt={sceneMedia.compRightBot.item.label}
                    style={{ objectPosition: sceneMedia.compRightBot.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-reaction-chip">
                  <MessageCircle className="h-3 w-3 text-[#0B2E1E]" />{' '}
                  {weddingEdition ? 'Dedicatorias' : '14 dedicatorias'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          STAGE 04 — DEDICA (Restored Single Framed Photo + Horizontal SliceRevealer)
          ═══════════════════════════════════════════════════════════════════════ */}
      <section id="stage-dedica" className="asx-stage asx-stage--dedica">
        <div className="asx-dedica-ambient" aria-hidden="true">
          <span className="asx-dedica-bokeh asx-dedica-bokeh--tr" />
          <span className="asx-dedica-bokeh asx-dedica-bokeh--bl" />
          <span className="asx-dedica-floor-glow" />
        </div>

        <div className="asx-container">
          <header className="asx-captura-header">
            <AureviaElasticTitle
              ariaLabel="Hay recuerdos que merecen palabras."
              className="asx-title asx-captura-title"
              withDivider
            >
              Hay recuerdos que <em>merecen palabras.</em>
            </AureviaElasticTitle>
            <p className="asx-captura-copy">
              Dedica un mensaje, comparte tus buenos deseos y guarda ese momento para siempre.
            </p>
          </header>

          <div className="asx-dedica-stage">
            <button
              type="button"
              onClick={() => openLightbox(sceneMedia.dedica.idx)}
              className="asx-dedica-photo-frame asx-interactive-photo"
              aria-label={`Ampliar fotografía: ${sceneMedia.dedica.item.label}`}
            >
              <div className="asx-dedica-photo-inner">
                <SliceRevealer
                  orientation="horizontal"
                  origin="alternate"
                  slicesTotal={6}
                  slicesColor="#081810"
                  duration={1.04}
                  stagger={0.075}
                >
                  <img
                    src={sceneMedia.dedica.item.src}
                    alt={sceneMedia.dedica.item.label}
                    style={{ objectPosition: sceneMedia.dedica.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-expand-cue" aria-hidden="true">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>

            <article className="asx-dedica-card" aria-label="Tarjeta de dedicatoria">
              <div className="asx-dedica-card-border">
                <div className="asx-dedica-monogram" aria-hidden="true">
                  <span>{weddingEdition ? monogram || 'V & A' : 'A'}</span>
                  <div className="asx-dedica-mini-rule">
                    <span />
                    <i />
                    <span />
                  </div>
                </div>

                <blockquote className="asx-dedica-card-msg">
                  {weddingEdition
                    ? '«Mamá, en ese abrazo volví a sentirme en casa. Gracias por acompañarme hasta aquí.»'
                    : '«Gracias por ser parte de este día tan especial. Sus mensajes y compañía lo hicieron aún más inolvidable.»'}
                </blockquote>

                {weddingEdition && (
                  <p className="mt-2 font-serif text-sm italic text-[#876637]">— Valeria</p>
                )}

                <div className="asx-dedica-card-heart" aria-hidden="true">
                  <Heart className="h-4 w-4 text-[#B58D42]" />
                </div>
              </div>
              <div className="asx-dedica-stand" aria-hidden="true" />
            </article>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          STAGE 05 — REVIVE (Restored 3-Photo Asymmetric Triptych + SliceRevealer)
          ═══════════════════════════════════════════════════════════════════════ */}
      <section id="stage-revive" className="asx-stage asx-stage--revive">
        <div className="asx-revive-ambient" aria-hidden="true">
          <span className="asx-revive-bokeh asx-revive-bokeh--tr" />
          <span className="asx-revive-bokeh asx-revive-bokeh--tl" />
          <span className="asx-revive-floor-glow" />
        </div>

        <div className="asx-container">
          <header className="asx-captura-header">
            <AureviaElasticTitle
              ariaLabel="Vuelve a sentir cada momento."
              className="asx-title asx-captura-title"
              withDivider
            >
              Vuelve a sentir <em>cada momento.</em>
            </AureviaElasticTitle>
            <p className="asx-captura-copy">
              Una memoria privada para conservar y revivir los recuerdos de tu celebración.
            </p>
          </header>

          <div className="asx-revive-triptych">
            <button
              type="button"
              onClick={() => openLightbox(sceneMedia.reviveHero.idx)}
              className="asx-revive-frame asx-revive-hero asx-interactive-photo"
              aria-label={`Ampliar fotografía: ${sceneMedia.reviveHero.item.category} — ${sceneMedia.reviveHero.item.label}`}
            >
              <SliceRevealer
                orientation="vertical"
                origin="top"
                slicesTotal={5}
                slicesColor="#081e15"
                duration={0.98}
                stagger={0.075}
              >
                <img
                  src={sceneMedia.reviveHero.item.src}
                  alt={sceneMedia.reviveHero.item.label}
                  style={{ objectPosition: sceneMedia.reviveHero.item.focus }}
                  loading="lazy"
                />
              </SliceRevealer>
              <span className="asx-expand-cue" aria-hidden="true">
                <Expand className="h-3.5 w-3.5" />
              </span>
            </button>

            <div className="asx-revive-side-col">
              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.reviveTop.idx)}
                className="asx-revive-frame asx-revive-side-item asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.reviveTop.item.category} — ${sceneMedia.reviveTop.item.label}`}
              >
                <SliceRevealer
                  orientation="horizontal"
                  origin="right"
                  slicesTotal={4}
                  slicesColor="#081e15"
                  delay={0.1}
                >
                  <img
                    src={sceneMedia.reviveTop.item.src}
                    alt={sceneMedia.reviveTop.item.label}
                    style={{ objectPosition: sceneMedia.reviveTop.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-expand-cue" aria-hidden="true">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => openLightbox(sceneMedia.reviveBot.idx)}
                className="asx-revive-frame asx-revive-side-item asx-interactive-photo"
                aria-label={`Ampliar fotografía: ${sceneMedia.reviveBot.item.category} — ${sceneMedia.reviveBot.item.label}`}
              >
                <SliceRevealer
                  orientation="horizontal"
                  origin="left"
                  slicesTotal={4}
                  slicesColor="#081e15"
                  delay={0.2}
                >
                  <img
                    src={sceneMedia.reviveBot.item.src}
                    alt={sceneMedia.reviveBot.item.label}
                    style={{ objectPosition: sceneMedia.reviveBot.item.focus }}
                    loading="lazy"
                  />
                </SliceRevealer>
                <span className="asx-expand-cue" aria-hidden="true">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          BRAND FINALE
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="ny-finale">
        <div className="ny-finale-inner">
          <AureviaElasticTitle
            as="div"
            mode="logo"
            ariaLabel="Aurevia Social"
            className="ny-finale-logo-elastic"
          >
            <div className="ny-finale-logo-stack" aria-hidden="true">
              <img
                src={OFFICIAL_LOGO_SRC}
                alt=""
                className="ny-finale-logo ny-logo-half ny-logo-half--top aet-logo-band"
                loading="lazy"
              />
              <img
                src={OFFICIAL_LOGO_SRC}
                alt=""
                className="ny-finale-logo ny-logo-half ny-logo-half--bottom aet-logo-band"
                loading="lazy"
              />
            </div>
          </AureviaElasticTitle>
          <p className="ny-finale-quote">
            «Una nueva forma de compartir los recuerdos de tu celebración.»
          </p>
          <div className="ny-finale-actions">
            <button type="button" onClick={onSkipToFullSocial} className="ny-btn-gold">
              <Sparkles className="h-4 w-4" />
              Explorar galería interactiva
              <ArrowRight className="h-4 w-4" />
            </button>
            <a href={discoverHref} className="ny-btn-ghost">
              Descubrir Aurevia
            </a>
            <button type="button" onClick={onExitToInvitation} className="ny-btn-ghost">
              Volver a la invitación
            </button>
          </div>
        </div>
      </div>

      {/* Editorial Photo Lightbox Modal */}
      {activeLightboxMedia && (
        <div
          className="asx-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Fotografía: ${activeLightboxMedia.category}`}
          onClick={closeLightbox}
        >
          <div className="asx-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={closeLightbox}
              className="asx-lightbox-close"
              aria-label="Cerrar fotografía"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="asx-lightbox-media">
              <img
                src={activeLightboxMedia.src}
                alt={activeLightboxMedia.label}
                style={{ objectPosition: activeLightboxMedia.focus }}
              />
            </div>

            <div className="asx-lightbox-footer">
              <div>
                <p className="asx-lightbox-cat">{activeLightboxMedia.category}</p>
                <p className="asx-lightbox-caption">{activeLightboxMedia.label}</p>
              </div>
              <div className="asx-lightbox-nav">
                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  className="asx-lightbox-step"
                  aria-label="Fotografía anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  className="asx-lightbox-step"
                  aria-label="Siguiente fotografía"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
