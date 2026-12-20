import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ChevronDown, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  AureviaSocialPhoneMockup,
  type SocialPhoneDedication,
  type SocialPhoneScene,
} from './AureviaSocialPhoneMockup';
import './socialCinematic.css';
import './aureviaSocialDemo.css';

gsap.registerPlugin(ScrollTrigger);

const OFFICIAL_LOGO_SRC = '/images/brand/aurevia-social-logo-official.png';

export interface DescubreAureviaSocialDemoProps {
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

type ChapterPalette = 'obsidian' | 'emerald' | 'ivory' | 'champagne';

interface SocialChapter {
  id: SocialPhoneScene;
  index: string;
  shortNum: string;
  label: string;
  palette: ChapterPalette;
  titlePrefix: string;
  titleAccent: string;
  text: string;
  interactiveHint?: string;
}

const SOCIAL_CHAPTERS: SocialChapter[] = [
  {
    id: 'discover',
    index: '01 / 05',
    shortNum: '01',
    label: 'Descubre',
    palette: 'obsidian',
    titlePrefix: 'Descubre ',
    titleAccent: 'Aurevia Social',
    text: 'Una nueva forma de compartir los recuerdos de tu celebración. Un espacio privado diseñado exclusivamente para tus invitados.',
  },
  {
    id: 'capture',
    index: '02 / 05',
    shortNum: '02',
    label: 'Captura',
    palette: 'emerald',
    titlePrefix: 'Captura ',
    titleAccent: 'el momento.',
    text: 'Vive el momento y compártelo al instante. Cada invitado captura fotos y videos desde su celular directo a tu galería privada.',
    interactiveHint: 'Toca el disparador del teléfono para probar la captura',
  },
  {
    id: 'share',
    index: '03 / 05',
    shortNum: '03',
    label: 'Comparte',
    palette: 'ivory',
    titlePrefix: 'Cada invitado ',
    titleAccent: 'suma un recuerdo.',
    text: 'Explora la galería del evento y descubre fotografías y videos de toda la celebración reunidos en tiempo real.',
    interactiveHint: 'Toca cualquier fotografía dentro del teléfono',
  },
  {
    id: 'dedicate',
    index: '04 / 05',
    shortNum: '04',
    label: 'Dedica',
    palette: 'champagne',
    titlePrefix: 'Hay momentos que ',
    titleAccent: 'merecen unas palabras.',
    text: 'Comparte buenos deseos, felicitaciones y mensajes que siempre se recordarán, integrados con las fotografías del evento.',
    interactiveHint: 'Escribe una dedicatoria de prueba dentro del teléfono',
  },
  {
    id: 'revive',
    index: '05 / 05',
    shortNum: '05',
    label: 'Revive',
    palette: 'obsidian',
    titlePrefix: 'La celebración termina. ',
    titleAccent: 'Los recuerdos permanecen.',
    text: 'Vuelve a sentir la emoción de tu celebración, siempre que quieras. Una memoria cinematográfica privada para toda la vida.',
  },
];

const FALLBACK_PHOTOS = [
  { src: '/images/editorial/wedding-moment-1.jpg', label: 'Salida entre pétalos' },
  { src: '/images/editorial/wedding-moment-2.jpg', label: 'Baile bajo las luces' },
  { src: '/images/editorial/demo-wedding-cover.jpg', label: 'Retrato en el jardín' },
  { src: '/images/steps/step-4-disfruta.jpg', label: 'Brindis en la mesa' },
];

const INITIAL_DEDICATIONS: SocialPhoneDedication[] = [
  {
    author: 'María Fernanda',
    timeAgo: 'Hace 12 min',
    message: '¡Qué celebración tan especial! Les deseo toda la felicidad del mundo.',
    liked: true,
  },
  {
    author: 'Andrés Torres',
    timeAgo: 'Hace 18 min',
    message: 'Gracias por compartir este gran momento con nosotros. ¡Inolvidable!',
    liked: true,
  },
  {
    author: 'Laura Gómez',
    timeAgo: 'Hace 24 min',
    message: 'Una noche increíble. Que esta nueva etapa esté llena de amor y bendiciones.',
    liked: true,
  },
];

/**
 * AUREVIA SOCIAL — DEMO INVITATION CINEMATIC EXPERIENCE
 * Opening: Single monumental official Aurevia Social logo over deep emerald
 * velvet & golden illumination, smoothly evolving on scroll into a visual
 * memory gallery of the celebration before continuing into the 5 chapters.
 */
export function DescubreAureviaSocialDemo({
  coupleTitle,
  eventCategoryLabel,
  photos,
  theme,
  discoverHref,
  onSkipToFullSocial,
  onExitToInvitation,
}: DescubreAureviaSocialDemoProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroTrackRef = useRef<HTMLDivElement | null>(null);
  const splitTrackRef = useRef<HTMLDivElement | null>(null);
  const showcaseTrackRef = useRef<HTMLDivElement | null>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [captureCount, setCaptureCount] = useState(0);
  const [dedications, setDedications] = useState<SocialPhoneDedication[]>(INITIAL_DEDICATIONS);

  const galleryPhotos = useMemo(() => {
    const valid = photos.filter((p) => Boolean(p.src));
    return valid.length >= 3 ? valid.slice(0, 4) : FALLBACK_PHOTOS;
  }, [photos]);

  const activeChapter = SOCIAL_CHAPTERS[activeIdx] ?? SOCIAL_CHAPTERS[0];

  const themeVars = useMemo<CSSProperties>(
    () =>
      ({
        ['--ny-emerald' as string]: theme.primaryColor || '#0B2E1E',
        ['--ny-gold' as string]: theme.accentColor || '#C5A059',
      }) as CSSProperties,
    [theme.accentColor, theme.primaryColor],
  );

  const handleAddDedication = useCallback((message: string) => {
    setDedications((prev) => [
      {
        author: 'Invitado de ejemplo',
        timeAgo: 'Ahora mismo',
        message,
        liked: true,
      },
      ...prev,
    ]);
  }, []);

  const handleCapturePhoto = useCallback(() => {
    setCaptureCount((prev) => prev + 1);
  }, []);

  const scrollToChapter = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(SOCIAL_CHAPTERS.length - 1, idx));
    setActiveIdx(clamped);

    const showcase = showcaseTrackRef.current;
    const isDesktop = typeof window !== 'undefined' && window.innerWidth > 900;
    if (isDesktop && showcase) {
      const rect = showcase.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const scrollable = Math.max(1, showcase.offsetHeight - window.innerHeight);
      window.scrollTo({
        top: top + scrollable * ((clamped + 0.14) / SOCIAL_CHAPTERS.length),
        behavior: 'smooth',
      });
      return;
    }

    const mobileEl = document.getElementById(`ny-mobile-${SOCIAL_CHAPTERS[clamped].id}`);
    mobileEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleReset = useCallback(() => {
    setActiveIdx(0);
    setCaptureCount(0);
    setDedications(INITIAL_DEDICATIONS);
    rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // ── ACT 1: SINGLE MONUMENTAL OFFICIAL LOGO -> SCROLL-DRIVEN MEMORY GALLERY REVEAL ──
      const heroTrack = heroTrackRef.current;
      if (heroTrack) {
        const heroLogo = heroTrack.querySelector('.ny-emerald-logo');
        const heroGlow = heroTrack.querySelector('.ny-emerald-glow');
        const heroCue = heroTrack.querySelector('.ny-emerald-cue');
        const memoryStage = heroTrack.querySelector('.ny-memory-reveal');
        const memoryCards = heroTrack.querySelectorAll('.ny-memory-tile');
        const menuCards = heroTrack.querySelectorAll('.ny-menu-card');

        // Smooth cinematic entrance for the single official logo
        const introTl = gsap.timeline();
        introTl
          .fromTo(
            heroGlow,
            { opacity: 0, scale: 0.85 },
            { opacity: 1, scale: 1, duration: 1.0, ease: 'power2.out' },
            0,
          )
          .fromTo(
            heroLogo,
            { opacity: 0, y: 24, scale: 0.94 },
            { opacity: 1, y: 0, scale: 1, duration: 0.95, ease: 'power3.out' },
            0.12,
          )
          .fromTo(
            heroCue,
            { opacity: 0, y: -8 },
            { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' },
            0.55,
          );

        // Scroll-driven NYPhil-inspired transformation (100% reversible on scroll up)
        const heroScroll = gsap.timeline({
          scrollTrigger: {
            trigger: heroTrack,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.65,
          },
        });

        heroScroll
          .to(heroCue, { opacity: 0, y: 12, ease: 'none', duration: 0.18 }, 0)
          .to(
            heroGlow,
            { scale: 1.45, opacity: 0.55, ease: 'none', duration: 0.65 },
            0,
          )
          .to(
            heroLogo,
            { scale: 1.18, y: -64, opacity: 0.08, ease: 'power1.inOut', duration: 0.55 },
            0.04,
          )
          .fromTo(
            memoryStage,
            { opacity: 0, y: 36 },
            { opacity: 1, y: 0, ease: 'power2.out', duration: 0.42 },
            0.34,
          )
          .fromTo(
            memoryCards,
            { clipPath: 'inset(100% 0% 0% 0%)', y: 28, scale: 0.94 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              scale: 1,
              stagger: 0.06,
              ease: 'power2.out',
              duration: 0.42,
            },
            0.36,
          )
          .fromTo(
            menuCards,
            { yPercent: 140, opacity: 0 },
            { yPercent: 0, opacity: 1, stagger: 0.045, ease: 'power2.out', duration: 0.34 },
            0.56,
          );
      }

      // ── ACT 2: SPLIT-TITLE VERTICAL PARTING (_TextRevealSplitWithContent) ──
      const splitTrack = splitTrackRef.current;
      if (splitTrack) {
        const upperWord = splitTrack.querySelector('.ny-split-word--upper');
        const lowerWord = splitTrack.querySelector('.ny-split-word--lower');
        const revealBox = splitTrack.querySelector('.ny-split-reveal');

        const splitTl = gsap.timeline({
          scrollTrigger: {
            trigger: splitTrack,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
          },
        });

        splitTl
          .fromTo(
            upperWord,
            { y: -16, scale: 1 },
            { y: -155, scale: 0.72, opacity: 0.45, ease: 'none', duration: 1 },
            0,
          )
          .fromTo(
            lowerWord,
            { y: 16, scale: 1 },
            { y: 155, scale: 0.72, opacity: 0.45, ease: 'none', duration: 1 },
            0,
          )
          .fromTo(
            revealBox,
            { clipPath: 'inset(48% 0% 48% 0%)', opacity: 0 },
            { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, ease: 'power2.out', duration: 0.75 },
            0.15,
          );
      }

      // ── ACT 3 (DESKTOP): COLOR-SHIFTING 5-SCENE INTERACTIVE SHOWCASE ──
      mm.add('(min-width: 901px)', () => {
        const showcase = showcaseTrackRef.current;
        if (!showcase) return;
        ScrollTrigger.create({
          trigger: showcase,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const idx = Math.min(
              SOCIAL_CHAPTERS.length - 1,
              Math.max(0, Math.floor(self.progress * SOCIAL_CHAPTERS.length)),
            );
            setActiveIdx((prev) => (prev === idx ? prev : idx));
          },
        });
      });

      // ── ACT 3 (MOBILE): SMOOTH REVERSIBLE CHAPTER REVEALS ──
      mm.add('(max-width: 900px)', () => {
        const mobileCards = rootEl.querySelectorAll('.ny-mobile-chapter');
        mobileCards.forEach((card) => {
          const inner = card.querySelector('.ny-mobile-chapter-inner');
          if (!inner) return;
          gsap.fromTo(
            inner,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.6,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 84%',
                toggleActions: 'play none none reverse',
              },
            },
          );
        });
      });
    }, rootEl);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className="ny-root"
      style={themeVars}
      aria-label={`Aurevia Social — Experiencia editorial para ${coupleTitle}`}
    >
      {/* Discreet sticky bar inside demo invitation */}
      <div className="ny-bar">
        <span className="ny-bar-label">
          Aurevia Social · {coupleTitle}
          {captureCount > 0 ? ` · ${captureCount} captura${captureCount > 1 ? 's' : ''}` : ''}
        </span>
        <div className="ny-bar-actions">
          <button type="button" onClick={handleReset} className="ny-bar-btn">
            <RotateCcw className="h-3 w-3" />
            Inicio
          </button>
          <button type="button" onClick={onSkipToFullSocial} className="ny-bar-btn">
            Ver galería demo
          </button>
          <button
            type="button"
            onClick={onExitToInvitation}
            className="ny-bar-btn ny-bar-btn--gold"
          >
            <X className="h-3 w-3" />
            Volver a la invitación
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          ACT 1: SINGLE GIANT OFFICIAL LOGO ON DEEP EMERALD -> VISUAL MEMORIES
          ═══════════════════════════════════════════════════════════════════════ */}
      <div ref={heroTrackRef} className="ny-hero-track">
        <div className="ny-hero-sticky">
          {/* Deep Emerald Velvet Atmosphere + Golden Radial Key-Light + Bokeh */}
          <div className="ny-emerald-glow" aria-hidden="true" />
          <div className="ny-emerald-bokeh" aria-hidden="true" />

          {/* Single Monumental Official Logo (Zero Duplication, Zero Box) */}
          <div className="ny-emerald-logo-stage">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Aurevia Social"
              className="ny-emerald-logo"
              loading="eager"
            />
          </div>

          {/* Minimal golden scroll chevron */}
          <button
            type="button"
            onClick={() => scrollToChapter(0)}
            className="ny-emerald-cue"
            aria-label="Deslizar para descubrir Aurevia Social"
          >
            <ChevronDown className="h-5 w-5" />
          </button>

          {/* Scroll-Revealed Visual Gallery of Real Event Memories + Chapter Menu */}
          <div className="ny-memory-reveal">
            <div className="ny-memory-header">
              <span className="ny-stage1-kicker">
                <span className="ny-diamond" aria-hidden="true" />
                <span>{coupleTitle} · Recuerdos compartidos</span>
                <span className="ny-diamond" aria-hidden="true" />
              </span>
              <p className="ny-stage1-sub">
                Una nueva forma de vivir, capturar y conservar los recuerdos de tu celebración.
              </p>
            </div>

            <div className="ny-memory-grid" aria-label="Galería de recuerdos del evento">
              {galleryPhotos.slice(0, 4).map((photo, idx) => (
                <figure key={`${photo.src}-${idx}`} className="ny-memory-tile">
                  <img src={photo.src} alt={photo.label} loading="eager" />
                </figure>
              ))}
            </div>

            <nav className="ny-hero-menu" aria-label="Capítulos de Aurevia Social">
              {SOCIAL_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => scrollToChapter(idx)}
                  className="ny-menu-card"
                >
                  <span className="ny-menu-num">{ch.shortNum}</span>
                  <span className="ny-menu-label">{ch.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          ACT 2: SPLIT-TITLE VERTICAL PARTING (_TextRevealSplitWithContent)
          ═══════════════════════════════════════════════════════════════════════ */}
      <div ref={splitTrackRef} className="ny-split-track">
        <div className="ny-split-sticky">
          <div className="ny-split-word ny-split-word--upper" aria-hidden="true">
            RECUERDOS
          </div>

          <div className="ny-split-reveal">
            <span className="ny-split-reveal-eyebrow">
              Fotografías · Mensajes · Momentos en vivo
            </span>
            <p className="ny-split-reveal-copy">
              Cada invitado mira tu celebración desde un ángulo irrepetible. Aurevia Social reúne
              esas fotografías, videos y dedicatorias en una experiencia privada hecha a la medida
              de {coupleTitle}.
            </p>
          </div>

          <div className="ny-split-word ny-split-word--lower" aria-hidden="true">
            COMPARTIDOS
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          ACT 3 (DESKTOP): COLOR-SHIFTING 5-SCENE INTERACTIVE SHOWCASE
          ═══════════════════════════════════════════════════════════════════════ */}
      <div ref={showcaseTrackRef} className="ny-showcase-track">
        <div className="ny-showcase-sticky" data-palette={activeChapter.palette}>
          <div className="ny-showcase-grid">
            <div className="ny-narrative-col">
              {SOCIAL_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <article
                    key={chapter.id}
                    className={`ny-chapter-copy ${isActive ? 'is-active' : ''}`}
                    aria-hidden={!isActive}
                  >
                    <span className="ny-chapter-tag">
                      <span className="ny-diamond" aria-hidden="true" />
                      {chapter.index} · {chapter.label}
                    </span>
                    <h2 className="ny-chapter-title">
                      {chapter.titlePrefix}
                      <em>{chapter.titleAccent}</em>
                    </h2>
                    <div className="ny-chapter-rule" aria-hidden="true">
                      <span className="ny-diamond" />
                      <span className="ny-rule-line" />
                    </div>
                    <p className="ny-chapter-text">{chapter.text}</p>
                    {chapter.interactiveHint && (
                      <span className="ny-chapter-hint">
                        <Sparkles className="h-3.5 w-3.5" />
                        {chapter.interactiveHint}
                      </span>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="ny-phone-col">
              <div className="ny-constellation" data-scene={activeChapter.id} aria-hidden="true">
                <div className="ny-float-img ny-float-img--a">
                  <img src={galleryPhotos[0]?.src} alt="" loading="lazy" />
                </div>
                <div className="ny-float-img ny-float-img--b">
                  <img src={galleryPhotos[1]?.src ?? galleryPhotos[0]?.src} alt="" loading="lazy" />
                </div>
                <div className="ny-float-img ny-float-img--c">
                  <img src={galleryPhotos[2]?.src ?? galleryPhotos[0]?.src} alt="" loading="lazy" />
                </div>
              </div>

              <div className="ny-phone-actor" data-scene={activeChapter.id}>
                <AureviaSocialPhoneMockup
                  scene={activeChapter.id}
                  coupleTitle={coupleTitle}
                  eventCategoryLabel={eventCategoryLabel}
                  photos={galleryPhotos}
                  dedications={dedications}
                  onCapturePhoto={handleCapturePhoto}
                  onAddDedication={handleAddDedication}
                />
              </div>
            </div>
          </div>

          <nav className="ny-chapter-nav" aria-label="Navegación de capítulos">
            {SOCIAL_CHAPTERS.map((chapter, idx) => (
              <button
                key={chapter.id}
                type="button"
                onClick={() => scrollToChapter(idx)}
                className={`ny-chapter-pill ${idx === activeIdx ? 'is-active' : ''}`}
                aria-current={idx === activeIdx ? 'step' : undefined}
              >
                {chapter.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          ACT 3 (MOBILE): COLOR-SHIFTING FLUID CHAPTERS
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="ny-mobile-chapters">
        {SOCIAL_CHAPTERS.map((chapter) => (
          <section
            key={chapter.id}
            id={`ny-mobile-${chapter.id}`}
            className="ny-mobile-chapter"
            data-palette={chapter.palette}
          >
            <div className="ny-mobile-chapter-inner">
              <span className="ny-chapter-tag">
                <span className="ny-diamond" aria-hidden="true" />
                {chapter.index} · {chapter.label}
              </span>
              <h2 className="ny-chapter-title">
                {chapter.titlePrefix}
                <em>{chapter.titleAccent}</em>
              </h2>
              <div className="ny-chapter-rule" aria-hidden="true">
                <span className="ny-diamond" />
                <span className="ny-rule-line" />
              </div>

              <AureviaSocialPhoneMockup
                scene={chapter.id}
                coupleTitle={coupleTitle}
                eventCategoryLabel={eventCategoryLabel}
                photos={galleryPhotos}
                dedications={dedications}
                onCapturePhoto={handleCapturePhoto}
                onAddDedication={handleAddDedication}
                compact
              />

              <p className="ny-chapter-text">{chapter.text}</p>
            </div>
          </section>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          ACT 4: EDITORIAL QUOTE FRAME (_PhilosophyQuote) + BRAND FINALE
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="ny-quote-section">
        <div className="ny-quote-frame">
          <span className="ny-quote-marks" aria-hidden="true">
            “
          </span>
          <blockquote className="ny-quote-text">
            Una celebración dura una noche; los recuerdos compartidos por quienes amas permanecen
            para siempre.
          </blockquote>
          <span className="ny-quote-author">Aurevia Social · {coupleTitle}</span>
        </div>
      </div>

      <div className="ny-finale">
        <div className="ny-finale-inner">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="Aurevia Social"
            className="ny-finale-logo"
            loading="lazy"
          />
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
    </section>
  );
}
