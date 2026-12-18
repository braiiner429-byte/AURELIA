import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  Pause,
  Play,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { SoftParallax } from '@/components/cinematic/LightingEffects';

interface HomeHeroEditorialProps {
  onQuoteClick: () => void;
}

interface HeroChapterMeta {
  id: 'invita' | 'organiza' | 'comparte' | 'juega' | 'proyecta';
  num: string;
  navLabel: string;
  title: string;
  summary: string;
}

const HERO_CHAPTERS: readonly HeroChapterMeta[] = [
  {
    id: 'invita',
    num: '01',
    navLabel: 'Invita',
    title: 'Invitaciones con alma editorial',
    summary: 'Una apertura memorable que revela la identidad, historia y detalles de tu celebración.',
  },
  {
    id: 'organiza',
    num: '02',
    navLabel: 'Organiza',
    title: 'Confirmaciones claras al instante',
    summary: 'Tus invitados confirman asistencia en segundos y ves tu lista y mesas actualizadas.',
  },
  {
    id: 'comparte',
    num: '03',
    navLabel: 'Comparte',
    title: 'Recuerdos reales con marcos a medida',
    summary: 'Fotografías desde el celular, historias y dedicatorias reunidas en Aurevia Social.',
  },
  {
    id: 'juega',
    num: '04',
    navLabel: 'Juega',
    title: 'Dinámicas que unen a cada mesa',
    summary: 'Preguntas, retos fotográficos y momentos compartidos con Aurevia Play desde el teléfono.',
  },
  {
    id: 'proyecta',
    num: '05',
    navLabel: 'Proyecta',
    title: 'Tu celebración en pantalla gigante',
    summary: 'Fotografías autorizadas, dedicatorias y momentos especiales proyectados en 16:9 con Aurevia Live.',
  },
];

const CHAPTER_DURATION_MS = 5200;

export function HomeHeroEditorial({ onQuoteClick }: HomeHeroEditorialProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!autoPlay || !inView) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_CHAPTERS.length);
    }, CHAPTER_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [autoPlay, inView]);

  const selectChapterManual = (index: number) => {
    setActiveIndex(index);
    setAutoPlay(false);
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      const next =
        delta < 0
          ? (activeIndex + 1) % HERO_CHAPTERS.length
          : (activeIndex - 1 + HERO_CHAPTERS.length) % HERO_CHAPTERS.length;
      selectChapterManual(next);
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectChapterManual((idx + 1) % HERO_CHAPTERS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectChapterManual((idx - 1 + HERO_CHAPTERS.length) % HERO_CHAPTERS.length);
    }
  };

  const chapter = HERO_CHAPTERS[activeIndex];
  const isRunning = autoPlay && inView;

  return (
    <section
      id="inicio"
      ref={sectionRef}
      className={`relative overflow-hidden bg-[#FAF7F2] pb-14 pt-24 text-[#272526] sm:pb-20 sm:pt-32 ${
        !inView ? 'home-hero-paused' : ''
      }`}
    >
      {/* Iluminación champagne cálida (sin grandes superficies verdes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 60% at 78% 20%, rgba(229,216,200,0.82), transparent 68%), radial-gradient(ellipse 55% 45% at 12% 85%, rgba(188,152,96,0.12), transparent 65%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid items-center gap-9 lg:grid-cols-12 lg:gap-12">
          {/* ── COLUMNA DE IDENTIDAD COMERCIAL (POSICIÓN ESTABLE) ───────────── */}
          <div className="lg:col-span-6">
            <div className="home-title-reveal inline-flex items-center gap-2.5 rounded-full border border-[#BC9860]/45 bg-[#E5D8C8]/55 px-4 py-1.5 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#294139]" aria-hidden="true" />
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#7D6237] sm:text-[11px]">
                UNA NUEVA FORMA DE CELEBRAR
              </p>
            </div>

            <h1 className="home-title-reveal home-delay-1 mt-5 font-serif text-[2.25rem] font-semibold leading-[1.05] tracking-tight text-[#272526] sm:text-5xl lg:text-[3.65rem]">
              Tu evento comienza con una invitación.{' '}
              <span className="block italic text-[#997843]">
                Y se convierte en una experiencia.
              </span>
            </h1>

            <p className="home-title-reveal home-delay-2 mt-4 max-w-lg text-[15px] leading-relaxed text-[#272526]/80 sm:mt-5 sm:text-lg">
              Invita, organiza, comparte fotografías y sorprende a tus invitados. Todo desde un solo enlace.
            </p>

            <div className="home-title-reveal home-delay-3 mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/experiencias"
                className="home-metallic-btn inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full border border-[#BC9860]/70 bg-[#272526] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.17em] text-[#FAF7F2] shadow-[0_18px_40px_-16px_rgba(39,37,38,0.45)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#383536]"
              >
                <span>VIVE LA EXPERIENCIA AUREVIA</span>
                <ArrowRight className="h-4 w-4 text-[#E5D8C8]" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={onQuoteClick}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-[#BC9860]/65 bg-[#E5D8C8]/65 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#272526] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E5D8C8]"
              >
                <span>COTIZAR MI CELEBRACIÓN</span>
              </button>
            </div>

            <p className="home-title-reveal home-delay-3 mt-4 text-xs font-medium tracking-[0.06em] text-[#272526]/65">
              Sin aplicaciones. Todo desde el celular.
            </p>
          </div>

          {/* ── COLUMNA DE NARRATIVA VISUAL INTERACTIVA (5 CAPÍTULOS) ─────── */}
          <div className="lg:col-span-6">
            {/* Navegación directa de los 5 capítulos */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Capítulos de la experiencia Aurevia"
                className="play-no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5"
              >
                {HERO_CHAPTERS.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls={`hero-chapter-panel-${item.id}`}
                      onClick={() => selectChapterManual(idx)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 ${
                        selected
                          ? 'border-[#BC9860] bg-[#272526] text-[#FAF7F2] shadow-sm'
                          : 'border-[#E5D8C8] bg-white/75 text-[#272526]/75 hover:border-[#BC9860]/60 hover:text-[#272526]'
                      }`}
                    >
                      {item.navLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                aria-label={autoPlay ? 'Pausar presentación' : 'Reproducir presentación'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5D8C8] bg-white/80 text-[#272526]/80 transition hover:border-[#BC9860] hover:text-[#272526]"
                title={autoPlay ? 'Pausar' : 'Reproducir'}
              >
                {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
            </div>

            {/* Escenario del capítulo activo (soporta gestos táctiles) */}
            <SoftParallax speed={0.035}>
              <div
                id={`hero-chapter-panel-${chapter.id}`}
                role="tabpanel"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative overflow-hidden rounded-[2rem] border border-[#BC9860]/45 bg-[#E5D8C8]/45 p-3 shadow-[0_28px_65px_-28px_rgba(39,37,38,0.28)] backdrop-blur-sm sm:p-4"
              >
                {/* Barra de progreso superior del capítulo */}
                <div className="mb-3 flex items-center justify-between gap-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-sm font-semibold text-[#997843]">
                      Capítulo {chapter.num}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#272526]/55">
                      · {chapter.navLabel}
                    </span>
                  </div>
                  <span className="rounded-full border border-[#BC9860]/40 bg-[#FAF7F2]/85 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#7D6237]">
                    Ejemplo demostrativo
                  </span>
                </div>

                {/* Indicador de progreso animado cuando está reproduciendo */}
                <div className="mb-3 h-[2px] w-full overflow-hidden rounded-full bg-[#E5D8C8]">
                  <div
                    key={`${chapter.id}-${isRunning ? 'run' : 'stop'}`}
                    className={`h-full w-full bg-[#BC9860] ${
                      isRunning ? 'home-hero-progress' : 'scale-x-100'
                    }`}
                  />
                </div>

                {/* Composición visual diferenciada según capítulo */}
                <div
                  key={chapter.id}
                  className="home-hero-chapter-enter relative min-h-[300px] overflow-hidden rounded-[1.5rem] border border-[#BC9860]/30 bg-[#FAF7F2] sm:min-h-[340px]"
                >
                  {/* 01 · INVITA */}
                  {chapter.id === 'invita' && (
                    <div className="relative grid h-full min-h-[300px] items-center gap-4 p-4 sm:min-h-[340px] sm:grid-cols-12 sm:p-6">
                      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border border-[#BC9860]/45 shadow-lg sm:col-span-6">
                        <img
                          src="/images/editorial/demo-wedding-cover.jpg"
                          alt="Portada de invitación digital editorial"
                          className="home-hero-zoom h-full w-full object-cover object-center"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#272526]/65 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-3 rounded-full border border-[#FAF7F2]/40 bg-[#272526]/60 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#FAF7F2] backdrop-blur-sm">
                          Portada privada
                        </span>
                      </div>

                      <div className="flex flex-col justify-center space-y-3 rounded-[1.25rem] border border-[#E5D8C8] bg-white/90 p-5 text-center shadow-sm sm:col-span-6">
                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#BC9860] bg-[#FAF7F2] font-serif text-xs font-semibold tracking-widest text-[#272526]">
                          V · A
                        </div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.26em] text-[#997843]">
                          Invitación Editorial
                        </p>
                        <p className="font-serif text-2xl font-semibold leading-tight text-[#272526]">
                          Valeria & Alejandro
                        </p>
                        <p className="text-[11px] text-[#272526]/65">
                          18 de octubre · Hacienda San Gabriel
                        </p>
                        <span className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-[#272526] px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FAF7F2]">
                          Abrir invitación
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 02 · ORGANIZA */}
                  {chapter.id === 'organiza' && (
                    <div className="relative grid h-full min-h-[300px] items-center gap-4 p-4 sm:min-h-[340px] sm:grid-cols-12 sm:p-6">
                      <div className="space-y-3 rounded-[1.25rem] border border-[#E5D8C8] bg-white p-4 shadow-sm sm:col-span-7">
                        <div className="flex items-center justify-between border-b border-[#E5D8C8] pb-2.5">
                          <span className="font-serif text-base font-semibold text-[#272526]">
                            ¿Nos acompañas?
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#294139]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#294139]">
                            <Check className="h-3 w-3" /> Confirmado
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold">
                          <div className="rounded-xl border border-[#294139] bg-[#294139] px-3 py-2 text-center text-[#FAF7F2]">
                            Sí, asistiré
                          </div>
                          <div className="rounded-xl border border-[#E5D8C8] bg-[#FAF7F2] px-3 py-2 text-center text-[#272526]/60">
                            No podré ir
                          </div>
                        </div>
                        <div className="space-y-1.5 pt-1 text-[11px]">
                          <div className="flex items-center justify-between rounded-lg bg-[#FAF7F2] px-3 py-1.5">
                            <span className="font-medium text-[#272526]">Familia Mendoza · 4 pases</span>
                            <span className="text-[10px] font-semibold text-[#997843]">Mesa 04</span>
                          </div>
                          <div className="flex items-center justify-between rounded-lg bg-[#FAF7F2] px-3 py-1.5">
                            <span className="font-medium text-[#272526]">Camila & Andrés · 2 pases</span>
                            <span className="text-[10px] font-semibold text-[#997843]">Mesa 07</span>
                          </div>
                        </div>
                      </div>

                      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border border-[#BC9860]/40 shadow-md sm:col-span-5">
                        <img
                          src="/images/editorial/corporate-cover.jpg"
                          alt="Organización de recepción y mesas"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#272526]/70 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3 text-[#FAF7F2]">
                          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#E5D8C8]">
                            Recepción ágil
                          </p>
                          <p className="font-serif text-sm font-semibold">
                            Pase QR y mesas listas
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 03 · COMPARTE */}
                  {chapter.id === 'comparte' && (
                    <div className="relative grid h-full min-h-[300px] items-center gap-4 p-4 sm:min-h-[340px] sm:grid-cols-12 sm:p-6">
                      <div className="relative mx-auto aspect-[3/4] w-44 overflow-hidden rounded-[1.4rem] border-2 border-[#BC9860] bg-[#272526] p-1.5 shadow-xl sm:col-span-6 sm:w-full sm:max-w-[200px]">
                        <div className="relative h-full w-full overflow-hidden rounded-[1rem]">
                          <img
                            src="/images/editorial/demo-xv-cover.jpg"
                            alt="Fotografía capturada con marco personalizado"
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          <div className="pointer-events-none absolute inset-2 rounded-[0.75rem] border border-[#BC9860]/70" />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-center text-[#FAF7F2]">
                            <p className="font-serif text-sm font-semibold">Mis XV · Isabella</p>
                            <p className="text-[8px] uppercase tracking-[0.2em] text-[#E5D8C8]">
                              Marco Signature
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 sm:col-span-6">
                        <div className="flex items-center gap-2">
                          {['I', 'M', 'L'].map((init) => (
                            <span
                              key={init}
                              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#BC9860] bg-[#FAF7F2] font-serif text-xs font-semibold text-[#272526]"
                            >
                              {init}
                            </span>
                          ))}
                          <span className="text-[11px] font-medium text-[#272526]/70">
                            Historias en vivo
                          </span>
                        </div>

                        <div className="rounded-2xl border border-[#E5D8C8] bg-white p-4 shadow-sm">
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#997843]">
                            <Camera className="h-3.5 w-3.5" aria-hidden="true" /> Aurevia Social
                          </div>
                          <p className="mt-2 font-serif text-base italic leading-snug text-[#272526]">
                            «Una noche mágica que quedará guardada en cada recuerdo.»
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 04 · JUEGA */}
                  {chapter.id === 'juega' && (
                    <div className="relative grid h-full min-h-[300px] items-center gap-4 p-4 sm:min-h-[340px] sm:grid-cols-12 sm:p-6">
                      <div className="space-y-3 rounded-[1.25rem] border border-[#E5D8C8] bg-white p-5 shadow-sm sm:col-span-7">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-[#997843]">
                          <span>Aurevia Play</span>
                          <span>Capítulo 01 · Trivia</span>
                        </div>
                        <p className="font-serif text-xl font-semibold leading-snug text-[#272526]">
                          ¿Dónde se conocieron los homenajeados?
                        </p>
                        <div className="space-y-2 text-xs">
                          <div className="flex items-center justify-between rounded-xl border border-[#BC9860] bg-[#FAF7F2] px-3.5 py-2 font-semibold text-[#272526]">
                            <span>A · En Cartagena</span>
                            <Sparkles className="h-3.5 w-3.5 text-[#BC9860]" aria-hidden="true" />
                          </div>
                          <div className="rounded-xl border border-[#E5D8C8] px-3.5 py-2 text-[#272526]/70">
                            B · En un concierto
                          </div>
                          <div className="rounded-xl border border-[#E5D8C8] px-3.5 py-2 text-[#272526]/70">
                            C · En la universidad
                          </div>
                        </div>
                      </div>

                      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] border border-[#BC9860]/40 shadow-md sm:col-span-5">
                        <img
                          src="/images/editorial/demo-birthday-cover.jpg"
                          alt="Invitados disfrutando dinámicas de celebración"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#272526]/70 via-transparent to-transparent" />
                        <p className="absolute bottom-3 left-3 right-3 font-serif text-sm font-semibold text-[#FAF7F2]">
                          Participación desde cada mesa
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 05 · PROYECTA */}
                  {chapter.id === 'proyecta' && (
                    <div className="flex h-full min-h-[300px] flex-col justify-between bg-[#272526] p-5 text-[#FAF7F2] sm:min-h-[340px] sm:p-6">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[#E5D8C8]">
                        <span>Aurevia Live · 16:9</span>
                        <span className="inline-flex items-center gap-1.5 text-[#BC9860]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#BC9860]" /> Pantalla gigante
                        </span>
                      </div>

                      <div className="my-3 grid grid-cols-12 items-center gap-3">
                        <div className="col-span-5 overflow-hidden rounded-xl border border-[#BC9860]/40">
                          <img
                            src="/images/editorial/graduation-cover.jpg"
                            alt="Proyección editorial en pantalla gigante"
                            loading="lazy"
                            className="aspect-[4/3] h-full w-full object-cover"
                          />
                        </div>
                        <div className="col-span-4 overflow-hidden rounded-xl border border-[#BC9860]/40">
                          <img
                            src="/images/editorial/hero-celebration.jpg"
                            alt="Celebración proyectada en vivo"
                            loading="lazy"
                            className="aspect-[4/3] h-full w-full object-cover"
                          />
                        </div>
                        <div className="col-span-3 flex flex-col items-center justify-center rounded-xl border border-white/15 bg-[#FAF7F2] p-2.5 text-[#272526]">
                          <QrCode className="h-8 w-8 text-[#272526]" aria-hidden="true" />
                          <span className="mt-1 text-[8px] font-bold uppercase tracking-wider">
                            Comparte
                          </span>
                        </div>
                      </div>

                      <p className="text-center font-serif text-lg italic text-[#E5D8C8]">
                        «Tus mejores fotografías y dedicatorias en vivo.»
                      </p>
                    </div>
                  )}
                </div>

                {/* Pie descriptivo breve del capítulo */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <p className="font-serif text-lg font-semibold text-[#272526]">
                      {chapter.title}
                    </p>
                    <p className="text-xs text-[#272526]/75">{chapter.summary}</p>
                  </div>
                </div>
              </div>
            </SoftParallax>
          </div>
        </div>
      </div>
    </section>
  );
}
