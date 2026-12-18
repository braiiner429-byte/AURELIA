import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  AmbientGlow,
  CinematicLight,
  GoldenBokeh,
  GoldenDust,
  PetalFlow,
  SilkMotion,
} from '@/components/cinematic/LightingEffects';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { DemoEventDefinition } from '@/features/demo/demoEventsData';

interface DemoIntroSequenceProps {
  def: DemoEventDefinition;
  onComplete: (withSound: boolean) => void;
}

/**
 * Introducciones cinematográficas diferenciadas por celebración:
 * - Boda: Romantic Cinema (Sobre digital con sello, pétalos, revelación secuencial)
 * - XV Años: Royal Fantasy (Esmeralda, partículas doradas, revelación del 15 y retrato)
 * - Cumpleaños: Golden Night (Grafito y oro, luces de gala, revelación elegante)
 */
export function DemoIntroSequence({ def, onComplete }: DemoIntroSequenceProps) {
  const { reducedMotion } = useMotionPreferences();
  const [weddingPhase, setWeddingPhase] = useState<'sealed' | 'opening' | 'revealed'>('sealed');
  const [sequenceStep, setSequenceStep] = useState(0);

  // Secuencia automática progresiva para XV Años y Golden Night
  useEffect(() => {
    if (def.slug === 'boda-valeria-alejandro') return;
    if (reducedMotion) {
      setSequenceStep(5);
      return;
    }
    const timers = [
      window.setTimeout(() => setSequenceStep(1), 400),
      window.setTimeout(() => setSequenceStep(2), 1100),
      window.setTimeout(() => setSequenceStep(3), 1900),
      window.setTimeout(() => setSequenceStep(4), 2700),
      window.setTimeout(() => setSequenceStep(5), 3400),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [def.slug, reducedMotion]);

  const handleOpenEnvelope = () => {
    if (weddingPhase !== 'sealed') return;
    if (reducedMotion) {
      setWeddingPhase('revealed');
      return;
    }
    setWeddingPhase('opening');
    window.setTimeout(() => setWeddingPhase('revealed'), 950);
  };

  /* ───────────────────────────────────────────────────────────────────────────
   * 1. BODA — ROMANTIC CINEMA (Marfil, oro champaña, pétalos, sobre con sello)
   * ─────────────────────────────────────────────────────────────────────────── */
  if (def.slug === 'boda-valeria-alejandro') {
    return (
      <div className="relative flex min-h-[82vh] flex-col items-center justify-center overflow-hidden bg-[#FAF8F3] px-5 py-12 text-[#202320]">
        <SilkMotion tone="ivory" />
        <AmbientGlow color="rgba(185, 154, 97, 0.24)" position="center" />
        {weddingPhase !== 'sealed' && <PetalFlow count={14} />}
        {weddingPhase === 'revealed' && <CinematicLight intensity="soft" />}

        {/* Opción discreta de saltar o entrar sin sonido */}
        <div className="relative z-20 mb-6 flex flex-wrap items-center justify-center gap-3">
          <span className="rounded-full border border-[#B99A61]/40 bg-white/80 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
            Boda · Romantic Cinema
          </span>
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="text-xs font-semibold text-[#585E58] underline-offset-4 hover:text-[#193B32] hover:underline"
          >
            Entrar sin sonido →
          </button>
        </div>

        {weddingPhase !== 'revealed' ? (
          <div className="relative z-10 flex flex-col items-center text-center">
            <button
              type="button"
              onClick={handleOpenEnvelope}
              aria-label="Abrir sobre de invitación"
              className="group relative w-full max-w-md cursor-pointer focus:outline-none"
            >
              {/* Cuerpo del sobre */}
              <div className="relative mx-auto flex h-64 w-80 flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#B99A61]/50 bg-gradient-to-br from-[#FDFCF9] to-[#EDE5D8] p-6 shadow-2xl transition-transform duration-700 group-hover:scale-[1.02] sm:h-72 sm:w-96">
                {/* Solapa superior */}
                <div
                  className={`absolute inset-x-0 top-0 h-32 origin-top border-b border-[#B99A61]/30 bg-[#FAF8F3] transition-transform duration-700 ${
                    weddingPhase === 'opening' ? '-translate-y-4 -rotate-x-90 opacity-0' : ''
                  }`}
                  style={{ clipPath: 'polygon(0 0, 100% 0, 50% 95%)' }}
                />

                {/* Sello de cera personalizado */}
                <div
                  className={`relative z-20 flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-[#FAF8F3]/70 bg-gradient-to-br from-[#B99A61] to-[#826735] text-[#FAF8F3] shadow-lg transition-all duration-500 ${
                    weddingPhase === 'opening' ? 'scale-125 opacity-0' : 'group-hover:scale-105'
                  }`}
                >
                  <span className="font-display text-sm font-bold tracking-[0.18em]">
                    {def.config.monogram}
                  </span>
                </div>

                <p className="mt-6 font-serif text-xl italic text-[#193B32]">
                  {weddingPhase === 'opening'
                    ? 'Abriendo tu invitación...'
                    : 'Toca el sello para abrir tu invitación'}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-[#826735]">
                  {def.dateLabel}
                </p>
              </div>
            </button>
          </div>
        ) : (
          <div className="anim-editorial_reveal relative z-10 mx-auto max-w-xl text-center">
            <div className="mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-[2rem] border-2 border-[#B99A61]/50 bg-[#EDE5D8] shadow-2xl">
              <img
                src={def.coverPhotoUrl}
                alt={def.headline}
                className="h-full w-full object-cover transition-transform duration-[4000ms] ease-out hover:scale-105"
              />
            </div>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#826735]">
              Nos casamos
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[#193B32] sm:text-5xl">
              {def.headline}
            </h2>
            <p className="mt-2 text-sm text-[#585E58]">
              {def.dateLabel} · {def.cityLabel}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onComplete(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#193B32] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F3] shadow-lg transition hover:bg-[#235044]"
              >
                <Volume2 className="h-4 w-4 text-[#B99A61]" />
                Abrir invitación con música
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onComplete(false)}
                className="inline-flex items-center gap-2 rounded-full border border-[#193B32]/25 bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#193B32] transition hover:bg-[#EDE5D8]/60"
              >
                <VolumeX className="h-4 w-4" />
                Entrar sin sonido
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 2. XV AÑOS — ROYAL FANTASY (Esmeralda profundo, oro, número 15 y retrato)
   * ─────────────────────────────────────────────────────────────────────────── */
  if (def.slug === 'xv-isabella') {
    return (
      <div className="relative flex min-h-[82vh] flex-col items-center justify-center overflow-hidden bg-[#193B32] px-5 py-12 text-[#FAF8F3]">
        <AmbientGlow color="rgba(185, 154, 97, 0.25)" position="center" />
        <GoldenDust density={26} color="212, 175, 55" />
        {sequenceStep >= 3 && <CinematicLight intensity="medium" />}

        {/* Detalle botánico SVG sutil */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -left-10 -top-10 h-64 w-64 text-[#B99A61]/15"
        >
          <path
            d="M20,180 C60,120 90,60 170,20 C130,90 95,140 20,180 Z"
            fill="currentColor"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-xl text-center">
          <div className="mb-4 flex items-center justify-center gap-4">
            <span className="rounded-full border border-[#B99A61]/40 bg-black/20 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#B99A61]">
              Mis XV Años · Royal Fantasy
            </span>
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="text-xs text-[#EDE5D8]/80 underline-offset-4 hover:text-white hover:underline"
            >
              Saltar intro →
            </button>
          </div>

          {/* Revelación del número 15 */}
          <div
            className={`transition-all duration-1000 ${
              sequenceStep >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <p className="font-display text-6xl font-bold tracking-[0.18em] text-[#B99A61] sm:text-7xl">
              15
            </p>
          </div>

          {/* Fotografía editorial de la quinceañera (sin alterar rostro) */}
          <div
            className={`mx-auto mt-4 aspect-[4/3] w-full max-w-md overflow-hidden rounded-[2rem] border border-[#B99A61]/50 bg-[#0F251F] shadow-2xl transition-all duration-1000 ${
              sequenceStep >= 4 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <img
              src={def.coverPhotoUrl}
              alt={def.headline}
              className="h-full w-full object-cover object-top"
            />
          </div>

          {/* Revelación del nombre */}
          <div
            className={`mt-6 transition-all duration-700 ${
              sequenceStep >= 5 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#B99A61]">
              {def.dateLabel} · {def.cityLabel}
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-white sm:text-5xl">
              {def.headline}
            </h2>
            <p className="mt-2 text-xs text-[#EDE5D8]/85">
              Una noche mágica bajo luces esmeralda y detalles dorados.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onComplete(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#193B32] shadow-lg transition hover:bg-[#FAF8F3]"
              >
                <Sparkles className="h-4 w-4" />
                Entrar a la invitación
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onComplete(false)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-black/40"
              >
                <VolumeX className="h-4 w-4" />
                Entrar sin sonido
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 2B. BABY SHOWER — SWEET BLOOM (Crema cálido, rosa empolvado, verde salvia)
   * ─────────────────────────────────────────────────────────────────────────── */
  if (def.slug === 'baby-shower-emma') {
    return (
      <div className="relative flex min-h-[82vh] flex-col items-center justify-center overflow-hidden bg-[#FDF8F4] px-5 py-12 text-[#3A2B2D]">
        <SilkMotion tone="ivory" />
        <AmbientGlow color="rgba(212, 165, 116, 0.24)" position="center" />
        <GoldenBokeh count={5} tone="champagne" />

        <div className="relative z-10 mx-auto max-w-xl text-center">
          <div className="mb-4 flex items-center justify-center gap-4">
            <span className="rounded-full border border-[#8C5259]/30 bg-white/85 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8C5259]">
              Baby Shower · Sweet Bloom
            </span>
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="text-xs text-[#585E58] underline-offset-4 hover:text-[#3A2B2D] hover:underline"
            >
              Saltar intro →
            </button>
          </div>

          <div
            className={`transition-all duration-1000 ${
              sequenceStep >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <p className="font-serif text-xs uppercase tracking-[0.3em] text-[#7A9484]">
              {def.config.categoryMeta?.parentsNames ?? 'Con todo nuestro amor'}
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[#3A2B2D] sm:text-5xl">
              {def.headline}
            </h2>
          </div>

          <div
            className={`mx-auto mt-5 aspect-[4/5] w-full max-w-xs overflow-hidden rounded-[2.2rem] border border-[#D4A574]/45 bg-white shadow-xl transition-all duration-1000 ${
              sequenceStep >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <img src={def.coverPhotoUrl} alt={def.headline} className="h-full w-full object-cover" />
          </div>

          <div
            className={`mt-6 transition-all duration-700 ${
              sequenceStep >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <p className="text-xs text-[#585E58]">
              {def.dateLabel} · {def.cityLabel}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onComplete(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#8C5259] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#FDF8F4] shadow-lg transition hover:bg-[#744047]"
              >
                <Sparkles className="h-4 w-4" />
                Entrar a la celebración
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onComplete(false)}
                className="inline-flex items-center gap-2 rounded-full border border-[#8C5259]/35 bg-white/85 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#3A2B2D] transition hover:bg-white"
              >
                <VolumeX className="h-4 w-4" />
                Entrar sin sonido
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 2C. GRADUACIONES — GOLDEN ACHIEVEMENT & CORPORATIVO — EXECUTIVE BLACK
   * ─────────────────────────────────────────────────────────────────────────── */
  if (def.slug === 'graduacion-valentina' || def.slug === 'aurevia-business-summit-2027') {
    const isCorporate = def.slug === 'aurevia-business-summit-2027';
    return (
      <div className="relative flex min-h-[82vh] flex-col items-center justify-center overflow-hidden bg-[#0D0E12] px-5 py-12 text-[#FAF8F3]">
        <SilkMotion tone="dark" />
        {isCorporate ? <CinematicLight intensity="medium" /> : <GoldenDust density={18} color="212, 175, 55" />}
        <AmbientGlow color="rgba(212, 175, 55, 0.2)" position="center" />

        <div className="relative z-10 mx-auto max-w-xl text-center">
          <div className="mb-4 flex items-center justify-center gap-4">
            <span className="rounded-full border border-[#D4AF37]/40 bg-white/5 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
              {def.categoryLabel}
            </span>
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="text-xs text-white/70 underline-offset-4 hover:text-white hover:underline"
            >
              Saltar intro →
            </button>
          </div>

          <div
            className={`transition-all duration-1000 ${
              sequenceStep >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <p className="font-display text-xs uppercase tracking-[0.32em] text-[#D4AF37]">
              {isCorporate
                ? def.config.categoryMeta?.companyName ?? 'Encuentro Ejecutivo'
                : def.config.categoryMeta?.institutionName ?? 'Promoción de Honor'}
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-white sm:text-5xl">
              {def.headline}
            </h2>
          </div>

          <div
            className={`mx-auto mt-5 aspect-[4/5] w-full max-w-xs overflow-hidden rounded-[2rem] border border-[#D4AF37]/45 bg-[#161922] shadow-2xl transition-all duration-1000 ${
              sequenceStep >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <img src={def.coverPhotoUrl} alt={def.headline} className="h-full w-full object-cover" />
          </div>

          <div
            className={`mt-6 transition-all duration-700 ${
              sequenceStep >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <p className="text-xs text-[#EDE5D8]/80">
              {def.dateLabel} · {def.cityLabel}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onComplete(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0D0E12] shadow-lg transition hover:bg-[#FAF8F3]"
              >
                <Volume2 className="h-4 w-4" />
                {isCorporate ? 'Entrar a la experiencia' : 'Entrar a la celebración'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onComplete(false)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white/15"
              >
                <VolumeX className="h-4 w-4" />
                Entrar sin sonido
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 3. CUMPLEAÑOS — GOLDEN NIGHT (Negro grafito, oro metálico, bokeh nocturno)
   * ─────────────────────────────────────────────────────────────────────────── */
  return (
    <div className="relative flex min-h-[82vh] flex-col items-center justify-center overflow-hidden bg-[#0C0E12] px-5 py-12 text-[#FAF8F3]">
      <SilkMotion tone="dark" />
      <GoldenBokeh count={7} tone="champagne" />
      <CinematicLight intensity="medium" />

      <div className="relative z-10 mx-auto max-w-xl text-center">
        <div className="mb-4 flex items-center justify-center gap-4">
          <span className="rounded-full border border-[#D4AF37]/40 bg-white/5 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
            Celebración Exclusiva · Golden Night
          </span>
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="text-xs text-white/70 underline-offset-4 hover:text-white hover:underline"
          >
            Saltar intro →
          </button>
        </div>

        <div
          className={`transition-all duration-1000 ${
            sequenceStep >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <p className="font-display text-xs uppercase tracking-[0.35em] text-[#D4AF37]">
            Edición de Gala · 40 Años
          </p>
          <h2 className="mt-2 font-serif text-4xl font-semibold text-white sm:text-5xl">
            {def.headline}
          </h2>
        </div>

        <div
          className={`mx-auto mt-5 aspect-[4/3] w-full max-w-md overflow-hidden rounded-[2rem] border border-[#D4AF37]/40 bg-[#161922] shadow-2xl transition-all duration-1000 ${
            sequenceStep >= 3 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <img
            src={def.coverPhotoUrl}
            alt={def.headline}
            className="h-full w-full object-cover"
          />
        </div>

        <div
          className={`mt-6 transition-all duration-700 ${
            sequenceStep >= 4 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <p className="text-xs text-[#EDE5D8]/80">
            {def.dateLabel} · {def.cityLabel}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onComplete(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0C0E12] shadow-lg transition hover:bg-[#FAF8F3]"
            >
              <Volume2 className="h-4 w-4" />
              Entrar a la celebración
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white/15"
            >
              <VolumeX className="h-4 w-4" />
              Entrar sin sonido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
