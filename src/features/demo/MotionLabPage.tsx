import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Gift,
  MapPin,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  AmbientGlow,
  CinematicLight,
  GoldenBokeh,
  GoldenDust,
} from '@/components/cinematic/LightingEffects';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import {
  getPresetSettings,
  LabBotanicalAmbientStage,
  LabCinematicEntryStage,
  LabDynamicLightingStage,
  LabEffectCard,
  LabGoldenDustStage,
  LabIlluminatedMonogramStage,
  LabLineDrawOrnamentStage,
  LabMaskPhotoStage,
  LabMetallicSweepStage,
  LabOrganicSparklesStage,
  LabParallaxPhotoStage,
  LabScrollTextStage,
  LabSectionTransitionStage,
  type LabIntensityPreset,
  type LabMotionSettings,
} from './motionLab/MotionLabPrimitives';

gsap.registerPlugin(ScrollTrigger);

const EFFECT_META = [
  { id: 1, title: 'Polvo dorado flotando lentamente', subtitle: 'Partículas ascendentes con opacidad controlada.' },
  { id: 2, title: 'Destellos dorados con movimiento orgánico', subtitle: 'Bokeh cálido y respiración luminosa en profundidad.' },
  { id: 3, title: 'Reflejos metálicos recorriendo textos y marcos', subtitle: 'Barrido puntual champagne sobre tipografía y bordes.' },
  { id: 4, title: 'Líneas de luz que dibujan ornamentos', subtitle: 'Trazado SVG progresivo de filigranas y laurel.' },
  { id: 5, title: 'Monogramas con iluminación animada', subtitle: 'Emblema XV · I con halo cálido y destello metálico.' },
  { id: 6, title: 'Fotografías con máscaras cinematográficas', subtitle: 'Revelado vertical suave con asentamiento de escala.' },
  { id: 7, title: 'Fotografías con profundidad y parallax', subtitle: 'Capas 3D que responden al puntero y la perspectiva.' },
  { id: 8, title: 'Textos que se revelan progresivamente en scroll', subtitle: 'Líneas editoriales con aparición escalonada.' },
  { id: 9, title: 'Elementos decorativos con movimiento ambiental', subtitle: 'Ramas botánicas con balanceo orgánico continuo.' },
  { id: 10, title: 'Transiciones elegantes entre secciones', subtitle: 'Cambio fluido entre capítulos de la celebración.' },
  { id: 11, title: 'Fondos con iluminación dinámica', subtitle: 'Luz radial de museo que respira detrás del contenido.' },
  { id: 12, title: 'Entrada cinematográfica de la invitación', subtitle: 'Velo inicial, sello iluminado y apertura a portada.' },
] as const;

export function MotionLabPage() {
  const isabella = DEMO_EVENTS['xv-isabella'];
  const [globalSettings, setGlobalSettings] = useState<LabMotionSettings>(() =>
    getPresetSettings('elegant'),
  );
  const [localPresets, setLocalPresets] = useState<Record<number, LabIntensityPreset>>({});
  const [replayKeys, setReplayKeys] = useState<Record<number, number>>({});
  const [showcaseReplay, setShowcaseReplay] = useState(0);
  const [rsvpState, setRsvpState] = useState<'idle' | 'yes' | 'no'>('idle');
  const [rsvpName, setRsvpName] = useState('Sofía Ramírez');

  const showcaseRef = useRef<HTMLDivElement>(null);

  const applyGlobalPreset = (preset: LabIntensityPreset) => {
    setGlobalSettings(getPresetSettings(preset));
    setLocalPresets({});
    setShowcaseReplay((n) => n + 1);
  };

  const getModuleSettings = (id: number): LabMotionSettings => {
    const override = localPresets[id];
    if (!override) return globalSettings;
    return getPresetSettings(override);
  };

  const triggerReplay = (id: number) => {
    setReplayKeys((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  const replayAll = () => {
    setReplayKeys((prev) => {
      const next: Record<number, number> = {};
      for (const item of EFFECT_META) {
        next[item.id] = (prev[item.id] ?? 0) + 1;
      }
      return next;
    });
    setShowcaseReplay((n) => n + 1);
  };

  // Coreografía completa de la invitación demostrativa al final del laboratorio
  useEffect(() => {
    if (!showcaseRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const durScale = 1 / globalSettings.speed;
    const amp = globalSettings.intensity;

    const ctx = gsap.context(() => {
      // 1. Entrada escalonada de portada
      const coverTl = gsap.timeline({ delay: 0.15 });
      coverTl
        .fromTo(
          '[data-sc-monogram]',
          { y: 14 * amp, opacity: 0, scale: 0.94 },
          { y: 0, opacity: 1, scale: 1, duration: 0.7 * durScale, ease: 'power3.out' },
        )
        .fromTo(
          '[data-sc-title]',
          { y: 18 * amp, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65 * durScale, stagger: 0.1 * durScale, ease: 'power3.out' },
          '-=0.35',
        )
        .fromTo(
          '[data-sc-hero-frame]',
          { clipPath: 'inset(16% 0% 0% 0% round 28px)', opacity: 0, scale: 1.04 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 28px)',
            opacity: 1,
            scale: 1,
            duration: 1.05 * durScale,
            ease: 'power3.out',
          },
          '-=0.35',
        );

      // 2. Trazado de ornamentos SVG al entrar en vista
      const drawPaths = showcaseRef.current?.querySelectorAll<SVGPathElement | SVGLineElement>(
        '[data-sc-draw]',
      );
      drawPaths?.forEach((el) => {
        const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 100;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(el, {
          strokeDashoffset: 0,
          duration: 1.25 * durScale,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        });
      });

      // 3. Secciones con aparición progresiva (nunca desaparecen al volver arriba)
      showcaseRef.current?.querySelectorAll('[data-sc-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 22 * amp, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8 * durScale,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });

      // 4. Máscaras fotográficas de galería en scroll
      showcaseRef.current?.querySelectorAll('[data-sc-photo]').forEach((el, idx) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(14% 0% 0% 0% round 20px)', opacity: 0.25, y: 18 * amp },
          {
            clipPath: 'inset(0% 0% 0% 0% round 20px)',
            opacity: 1,
            y: 0,
            duration: 0.9 * durScale,
            delay: (idx % 2) * 0.1 * durScale,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          },
        );
      });

      // 5. Parallax suave de fotografía de gala
      const parallaxImg = showcaseRef.current?.querySelector('[data-sc-parallax]');
      if (parallaxImg) {
        gsap.fromTo(
          parallaxImg,
          { yPercent: -6 * amp },
          {
            yPercent: 6 * amp,
            ease: 'none',
            scrollTrigger: {
              trigger: parallaxImg,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      }

      // 6. Cajas de cuenta regresiva escalonadas
      const boxes = showcaseRef.current?.querySelectorAll('[data-sc-count]');
      if (boxes?.length) {
        gsap.fromTo(
          boxes,
          { y: 16 * amp, opacity: 0, scale: 0.95 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.55 * durScale,
            stagger: 0.08 * durScale,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: boxes[0],
              start: 'top 92%',
              once: true,
            },
          },
        );
      }
    }, showcaseRef);

    return () => ctx.revert();
  }, [globalSettings.speed, globalSettings.intensity, showcaseReplay]);

  const countdownItems = useMemo(
    () => [
      { val: '48', lbl: 'Días' },
      { val: '14', lbl: 'Horas' },
      { val: '26', lbl: 'Min' },
      { val: '09', lbl: 'Seg' },
    ],
    [],
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#342D27]">
      {/* BARRA SUPERIOR FIJA DE CONTROLES DEL LABORATORIO */}
      <header className="sticky top-0 z-40 border-b border-[#B99A65]/30 bg-[#FFFDFA]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                to="/demo/xv-isabella"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#B99A65]/45 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-semibold text-[#193B32] transition hover:bg-[#EDE2D2]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver a demo
              </Link>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#7A5E35]">
                  Aurevia Motion Lab · Referencia Isabella Restrepo
                </p>
                <h1
                  className="text-lg font-bold leading-tight text-[#193B32] sm:text-xl"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  Laboratorio Visual de Animaciones
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="#efectos-lab"
                className="rounded-full border border-[#B99A65]/35 px-3 py-1 text-[11px] font-semibold text-[#68574A] hover:border-[#876637]"
              >
                12 Efectos
              </a>
              <a
                href="#invitacion-completa"
                className="rounded-full border border-[#B99A65]/35 px-3 py-1 text-[11px] font-semibold text-[#68574A] hover:border-[#876637]"
              >
                Invitación completa
              </a>
              <button
                type="button"
                onClick={replayAll}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FAF7F2] transition hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Repetir todo
              </button>
            </div>
          </div>

          {/* Controles globales de intensidad y parámetros */}
          <div className="mt-3 grid gap-3 border-t border-[#B99A65]/20 pt-3 lg:grid-cols-[auto_1fr] lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#7A5E35]">
                <Sliders className="h-3 w-3" />
                Preset:
              </span>
              {(
                [
                  { id: 'subtle', label: 'Sutil' },
                  { id: 'elegant', label: 'Elegante' },
                  { id: 'cinematic', label: 'Cinematográfico' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => applyGlobalPreset(opt.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    globalSettings.preset === opt.id
                      ? 'bg-[#876637] text-[#FFFDFA]'
                      : 'border border-[#B99A65]/40 bg-[#FAF7F2] text-[#68574A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="block text-[10px] font-semibold text-[#68574A]">
                Velocidad: {globalSettings.speed.toFixed(2)}x
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={globalSettings.speed}
                  onChange={(e) =>
                    setGlobalSettings((s) => ({ ...s, speed: Number(e.target.value) }))
                  }
                  className="mt-1 w-full accent-[#876637]"
                />
              </label>

              <label className="block text-[10px] font-semibold text-[#68574A]">
                Intensidad: {Math.round(globalSettings.intensity * 100)}%
                <input
                  type="range"
                  min={0.35}
                  max={1.4}
                  step={0.05}
                  value={globalSettings.intensity}
                  onChange={(e) =>
                    setGlobalSettings((s) => ({ ...s, intensity: Number(e.target.value) }))
                  }
                  className="mt-1 w-full accent-[#876637]"
                />
              </label>

              <label className="block text-[10px] font-semibold text-[#68574A]">
                Partículas: {globalSettings.particleCount}
                <input
                  type="range"
                  min={4}
                  max={36}
                  step={2}
                  value={globalSettings.particleCount}
                  onChange={(e) =>
                    setGlobalSettings((s) => ({ ...s, particleCount: Number(e.target.value) }))
                  }
                  className="mt-1 w-full accent-[#876637]"
                />
              </label>

              <label className="block text-[10px] font-semibold text-[#68574A]">
                Brillo: {Math.round(globalSettings.glow * 100)}%
                <input
                  type="range"
                  min={0.4}
                  max={1.5}
                  step={0.05}
                  value={globalSettings.glow}
                  onChange={(e) =>
                    setGlobalSettings((s) => ({ ...s, glow: Number(e.target.value) }))
                  }
                  className="mt-1 w-full accent-[#876637]"
                />
              </label>
            </div>
          </div>
        </div>
      </header>

      {/* SECCIÓN 1: LOS 12 EFECTOS INDEPENDIENTES */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        <section id="efectos-lab" className="scroll-mt-40">
          <div className="mb-6 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#7A5E35]">
              Catálogo Funcional Interactivo
            </p>
            <h2
              className="mt-1 text-3xl font-bold text-[#193B32] sm:text-4xl"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              12 Efectos para Evaluar en Tiempo Real
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs text-[#68574A] sm:text-sm">
              Ajusta los controles superiores o prueba cada tarjeta en nivel{' '}
              <strong>Sutil</strong>, <strong>Elegante</strong> o{' '}
              <strong>Cinematográfico</strong> con su botón de repetición.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {EFFECT_META.map((meta) => {
              const modSettings = getModuleSettings(meta.id);
              const activePreset = localPresets[meta.id] ?? globalSettings.preset;
              const rKey = replayKeys[meta.id] ?? 0;

              return (
                <LabEffectCard
                  key={meta.id}
                  index={meta.id}
                  title={meta.title}
                  subtitle={meta.subtitle}
                  localPreset={activePreset}
                  onChangePreset={(p) =>
                    setLocalPresets((prev) => ({ ...prev, [meta.id]: p }))
                  }
                  onReplay={() => triggerReplay(meta.id)}
                >
                  {meta.id === 1 && <LabGoldenDustStage settings={modSettings} />}
                  {meta.id === 2 && <LabOrganicSparklesStage settings={modSettings} />}
                  {meta.id === 3 && (
                    <LabMetallicSweepStage settings={modSettings} replayKey={rKey} />
                  )}
                  {meta.id === 4 && (
                    <LabLineDrawOrnamentStage settings={modSettings} replayKey={rKey} />
                  )}
                  {meta.id === 5 && (
                    <LabIlluminatedMonogramStage settings={modSettings} replayKey={rKey} />
                  )}
                  {meta.id === 6 && <LabMaskPhotoStage settings={modSettings} replayKey={rKey} />}
                  {meta.id === 7 && <LabParallaxPhotoStage settings={modSettings} />}
                  {meta.id === 8 && <LabScrollTextStage settings={modSettings} replayKey={rKey} />}
                  {meta.id === 9 && <LabBotanicalAmbientStage settings={modSettings} />}
                  {meta.id === 10 && (
                    <LabSectionTransitionStage settings={modSettings} replayKey={rKey} />
                  )}
                  {meta.id === 11 && <LabDynamicLightingStage settings={modSettings} />}
                  {meta.id === 12 && (
                    <LabCinematicEntryStage settings={modSettings} replayKey={rKey} />
                  )}
                </LabEffectCard>
              );
            })}
          </div>
        </section>

        {/* SECCIÓN 2: INVITACIÓN DEMOSTRATIVA COMPLETA COMBINANDO LOS MEJORES EFECTOS */}
        <section id="invitacion-completa" className="mt-16 scroll-mt-40">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#B99A65]/30 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#7A5E35]">
                Experiencia Integrada · Scroll Showcase
              </p>
              <h2
                className="mt-1 text-3xl font-bold text-[#193B32] sm:text-4xl"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Invitación Completa: Los XV de Isabella
              </h2>
              <p className="mt-1 text-xs text-[#68574A]">
                Desciende suavemente para experimentar portada, ornamentos trazados con luz,
                máscaras fotográficas, parallax y destellos dorados en conjunto.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowcaseReplay((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B99A65]/60 bg-[#FFFDFA] px-4 py-2 text-xs font-bold text-[#193B32] shadow-sm transition hover:bg-[#EDE2D2]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar coreografía completa
            </button>
          </div>

          {/* Contenedor estilo invitación móvil/editorial centrada */}
          <div
            ref={showcaseRef}
            className="relative mx-auto max-w-[460px] overflow-hidden rounded-[2rem] border border-[#B99A65]/45 bg-[#FFFDFA] shadow-[0_28px_80px_rgba(25,59,50,0.12)]"
          >
            {/* Iluminación ambiental + polvo dorado */}
            <AmbientGlow
              color={`rgba(185, 154, 101, ${0.14 * globalSettings.glow})`}
              position="top"
            />
            <CinematicLight intensity={globalSettings.glow > 1.1 ? 'medium' : 'soft'} />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ opacity: Math.min(0.85, 0.52 * globalSettings.intensity) }}
            >
              <GoldenDust
                density={Math.min(18, Math.round(globalSettings.particleCount * 0.55))}
                color="185, 154, 101"
              />
            </div>
            <div
              className="pointer-events-none absolute inset-0"
              style={{ opacity: Math.min(0.75, 0.4 * globalSettings.glow) }}
            >
              <GoldenBokeh
                count={Math.min(10, Math.round(globalSettings.particleCount * 0.3))}
                tone="champagne"
              />
            </div>

            {/* PORTADA EDITORIAL */}
            <div className="relative z-10 px-6 pt-10 pb-6 text-center">
              <div
                data-sc-monogram
                className="mx-auto inline-flex items-center justify-center rounded-full border border-[#B99A65]/60 bg-[#FAF7F2] px-5 py-1.5 shadow-sm"
              >
                <span
                  className="text-base font-bold tracking-[0.35em] text-[#7A5E35]"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  {isabella.config.monogram}
                </span>
              </div>

              <p
                data-sc-title
                className="mt-4 text-[10px] font-bold uppercase tracking-[0.34em] text-[#7A5E35]"
              >
                {isabella.config.title}
              </p>

              <h3
                data-sc-title
                className="mt-1.5 text-4xl font-bold leading-tight text-[#193B32] sm:text-5xl"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {isabella.coupleOrHonoree}
              </h3>

              {/* Ornamento trazado con luz */}
              <svg viewBox="0 0 220 34" className="mx-auto my-2 h-8 w-44" fill="none">
                <line
                  data-sc-draw
                  x1="12"
                  y1="17"
                  x2="82"
                  y2="17"
                  stroke="#B99A65"
                  strokeWidth="1.2"
                />
                <path
                  data-sc-draw
                  d="M110 27 C100 22, 95 14, 98 7 C104 10, 108 16, 110 22 C112 16, 116 10, 122 7 C125 14, 120 22, 110 27 Z"
                  stroke="#876637"
                  strokeWidth="1.3"
                />
                <line
                  data-sc-draw
                  x1="208"
                  y1="17"
                  x2="138"
                  y2="17"
                  stroke="#B99A65"
                  strokeWidth="1.2"
                />
              </svg>

              <p data-sc-title className="text-xs italic text-[#68574A]">
                {isabella.config.subtitle}
              </p>
              <p data-sc-title className="mt-1 text-[11px] font-semibold text-[#342D27]">
                {isabella.dateLabel} · {isabella.cityLabel}
              </p>

              {/* Fotografía protagonista con máscara */}
              <div
                data-sc-hero-frame
                className="relative mx-auto mt-5 aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-3xl border-2 border-[#B99A65] bg-[#FAF7F2] shadow-xl"
              >
                <img
                  src="/images/editorial/demo-xv-cover.jpg"
                  alt="Isabella Restrepo"
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#B99A65] bg-[#0F1613]/85 px-4 py-1 text-[10px] font-bold uppercase tracking-widest text-[#FAF7F2] backdrop-blur-md">
                  {isabella.config.location.venueName}
                </div>
              </div>
            </div>

            {/* CUENTA REGRESIVA */}
            <div
              data-sc-reveal
              className="relative z-10 mx-4 my-4 rounded-2xl border border-[#B99A65]/40 bg-[#FAF7F2] p-5 text-center shadow-sm"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#7A5E35]">
                Cuenta Regresiva
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {countdownItems.map((item) => (
                  <div
                    key={item.lbl}
                    data-sc-count
                    className="rounded-xl border border-[#B99A65]/30 bg-[#FFFDFA] py-2.5 px-1"
                  >
                    <div
                      className="text-xl font-bold text-[#193B32]"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {item.val}
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-[#68574A]">
                      {item.lbl}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* MENSAJE DE BIENVENIDA */}
            <div
              data-sc-reveal
              className="relative z-10 mx-4 my-4 rounded-2xl border border-[#B99A65]/40 bg-[#FAF7F2] p-6 text-center shadow-sm"
            >
              <h4
                className="text-2xl font-bold text-[#193B32]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Un Capítulo Inolvidable
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-[#342D27]/85">
                Con inmensa alegría te invito a compartir una noche mágica llena de música,
                abrazos y recuerdos que atesoraremos por siempre.
              </p>
            </div>

            {/* GALERÍA EN PROFUNDIDAD Y PARALLAX */}
            <div
              data-sc-reveal
              className="relative z-10 mx-4 my-4 rounded-3xl border border-[#B99A65]/35 bg-[#FAF7F2] p-5 shadow-sm"
            >
              <p className="mb-3 text-center text-[10px] font-bold uppercase tracking-[0.25em] text-[#7A5E35]">
                Galería Editorial · Máscaras y Parallax
              </p>

              {/* Foto horizontal con parallax */}
              <div className="mb-3 h-48 overflow-hidden rounded-2xl border border-[#B99A65]/45">
                <img
                  data-sc-parallax
                  src="/images/demo/xv-glam-gala.jpg"
                  alt="Salón de Gala"
                  className="h-[118%] w-full object-cover"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div data-sc-photo className="aspect-[4/5] overflow-hidden rounded-2xl border border-[#B99A65]/45">
                  <img
                    src="/images/demo/xv-glam-portrait.jpg"
                    alt="Retrato Real"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div data-sc-photo className="aspect-[4/5] overflow-hidden rounded-2xl border border-[#B99A65]/45">
                  <img
                    src="/images/editorial/hero-celebration.jpg"
                    alt="Brindis de Honor"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* ITINERARIO & UBICACIÓN */}
            <div
              data-sc-reveal
              className="relative z-10 mx-4 my-4 rounded-2xl border border-[#B99A65]/40 bg-[#FAF7F2] p-6 shadow-sm"
            >
              <div className="mb-4 text-center">
                <Clock className="mx-auto mb-1.5 h-5 w-5 text-[#7A5E35]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#7A5E35]">
                  Itinerario
                </p>
                <h4
                  className="mt-1 text-2xl font-bold text-[#193B32]"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  Cronograma de la Noche
                </h4>
              </div>
              <ol className="space-y-3 border-l-2 border-[#B99A65] pl-4">
                {isabella.config.schedule.map((item) => (
                  <li key={item.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#B99A65] bg-[#FAF7F2]" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A5E35]">
                      {item.time}
                    </span>
                    <p className="text-sm font-bold text-[#193B32]">{item.title}</p>
                    <p className="text-xs text-[#68574A]">{item.description}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* UBICACIÓN, VESTIMENTA Y OBSEQUIOS */}
            <div
              data-sc-reveal
              className="relative z-10 mx-4 my-4 grid gap-3 rounded-2xl border border-[#B99A65]/40 bg-[#FAF7F2] p-5 text-center shadow-sm"
            >
              <div>
                <MapPin className="mx-auto mb-1 h-4 w-4 text-[#7A5E35]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#7A5E35]">
                  {isabella.config.location.venueName}
                </p>
                <p className="text-xs text-[#68574A]">{isabella.config.location.address}</p>
              </div>
              <div className="border-t border-[#B99A65]/25 pt-3">
                <Sparkles className="mx-auto mb-1 h-4 w-4 text-[#7A5E35]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#7A5E35]">
                  Vestimenta · {isabella.config.dressCode.title}
                </p>
                <p className="text-xs text-[#68574A]">{isabella.config.dressCode.paletteNotes}</p>
              </div>
              <div className="border-t border-[#B99A65]/25 pt-3">
                <Gift className="mx-auto mb-1 h-4 w-4 text-[#7A5E35]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#7A5E35]">
                  {isabella.config.giftInfo.title}
                </p>
                <p className="text-xs text-[#68574A]">{isabella.config.giftInfo.description}</p>
              </div>
            </div>

            {/* RSVP DEMOSTRATIVO */}
            <div
              data-sc-reveal
              className="relative z-10 mx-4 my-4 rounded-2xl border border-[#B99A65]/45 bg-[#FAF7F2] p-5 text-center shadow-sm"
            >
              <Calendar className="mx-auto mb-1.5 h-5 w-5 text-[#7A5E35]" />
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#7A5E35]">
                Confirmación de Asistencia
              </p>
              <h4
                className="mt-1 text-2xl font-bold text-[#193B32]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                ¿Nos acompañas?
              </h4>

              {rsvpState === 'idle' ? (
                <div className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    aria-label="Nombre del invitado"
                    className="w-full rounded-xl border border-[#B99A65]/45 bg-[#FFFDFA] px-3 py-2 text-center text-xs text-[#342D27]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRsvpState('yes')}
                      className="rounded-full bg-[#193B32] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#FAF7F2]"
                    >
                      Sí, asistiré
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpState('no')}
                      className="rounded-full border border-[#B99A65]/60 bg-[#FFFDFA] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#68574A]"
                    >
                      No podré
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-[#B99A65]/50 bg-[#FFFDFA] p-4">
                  <Check className="mx-auto mb-1 h-5 w-5 text-[#193B32]" />
                  <p
                    className="text-lg font-bold text-[#193B32]"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {rsvpState === 'yes'
                      ? `¡Qué alegría contar contigo, ${rsvpName}!`
                      : `Gracias por avisarnos, ${rsvpName}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRsvpState('idle')}
                    className="mt-2 text-[10px] font-bold uppercase tracking-wider text-[#7A5E35] underline"
                  >
                    Probar otra respuesta
                  </button>
                </div>
              )}
            </div>

            {/* CIERRE CINEMATOGRÁFICO */}
            <footer className="relative z-10 px-6 py-8 text-center">
              <p
                className="text-xl font-bold tracking-[0.3em] text-[#7A5E35]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {isabella.config.monogram}
              </p>
              <p className="mt-2 text-xs italic text-[#68574A]">
                Gracias por formar parte de este capítulo tan especial.
              </p>
              <p className="mt-4 text-[9px] uppercase tracking-[0.25em] text-[#68574A]/80">
                Aurevia Motion Lab · Demostración Visual
              </p>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
