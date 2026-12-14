import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  AmbientGlow,
  CinematicLight,
  CrystalLight,
  GoldenBokeh,
  GoldenDust,
  PetalFlow,
  SilkMotion,
} from '@/components/cinematic/LightingEffects';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { InvitationConfig, IntroType } from '@/types/template.types';

const LazySignatureGommageOverlay = lazy(() =>
  import('./gommage/SignatureGommageOverlay').then((m) => ({
    default: m.SignatureGommageOverlay,
  })),
);

interface EventIntroOverlayProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  onEnter: (withSound: boolean) => void;
}

export const INTRO_CATALOG: Array<{
  id: IntroType;
  code: string;
  label: string;
  description: string;
}> = [
  { id: 'none', code: '—', label: 'Sin apertura', description: 'Muestra la invitación directamente al abrir el enlace.' },
  { id: 'envelope_seal', code: 'A', label: 'Sobre digital con sello', description: 'Sobre elegante con monograma sellado que se abre al tocarlo.' },
  { id: 'monogram_reveal', code: 'B', label: 'Revelación del monograma', description: 'El emblema o iniciales emergen suavemente entre destellos.' },
  { id: 'silk_curtains', code: 'C', label: 'Cortinas de seda', description: 'Dos velos translúcidos se deslizan lateralmente para revelar la celebración.' },
  { id: 'cinematic_light', code: 'D', label: 'Iluminación cinematográfica', description: 'Haces de luz cálida descubren el título y la fotografía principal.' },
  { id: 'number_reveal', code: 'E', label: 'Revelación de número o edad', description: 'Ideal para XV años o aniversarios (resalta el número especial).' },
  { id: 'photo_fade', code: 'F', label: 'Aparición progresiva de foto', description: 'La fotografía protagonista aparece con nitidez sin alterar rasgos.' },
  { id: 'minimalist', code: 'G', label: 'Apertura minimalista', description: 'Líneas tipográficas limpias con transición discreta y veloz.' },
  { id: 'floral_reveal', code: 'H', label: 'Composición floral progresiva', description: 'Trazos botánicos y pétalos suaves revelan la portada.' },
  { id: 'particle_reveal', code: 'I', label: 'Apertura con partículas suaves', description: 'Destellos cálidos y luz ambiental descubren el nombre.' },
  { id: 'signature_gommage', code: 'S', label: 'Signature Gommage', description: 'El monograma o nombre se disuelve en polvo luminoso y pétalos para revelar la invitación.' },
];

export function EventIntroOverlay({
  config,
  signedUrls,
  onEnter,
}: EventIntroOverlayProps) {
  const { reducedMotion } = useMotionPreferences();
  const motion = config.motion;
  const introType = motion?.introType ?? 'none';
  const durationMs = motion?.introDurationMs ?? 2800;

  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (introType === 'none' || introType === 'envelope_seal') return;
    if (reducedMotion) {
      setStep(4);
      return;
    }
    const unit = Math.max(250, Math.round(durationMs / 4));
    const timers = [
      window.setTimeout(() => setStep(1), 150),
      window.setTimeout(() => setStep(2), unit),
      window.setTimeout(() => setStep(3), unit * 2),
      window.setTimeout(() => setStep(4), unit * 3),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [introType, durationMs, reducedMotion]);

  if (introType === 'none') return null;

  if (introType === 'signature_gommage') {
    return (
      <Suspense
        fallback={
          <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ backgroundColor: config.theme.backgroundColor, color: config.theme.textColor }}
          >
            <button
              type="button"
              onClick={() => onEnter(false)}
              className="rounded-full border px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ borderColor: config.theme.accentColor }}
            >
              Abrir invitación
            </button>
          </div>
        }
      >
        <LazySignatureGommageOverlay
          config={config}
          signedUrls={signedUrls}
          onEnter={onEnter}
        />
      </Suspense>
    );
  }

  const heroUrl = config.heroPhotoPath ? signedUrls[config.heroPhotoPath] : undefined;
  const bg = config.theme.backgroundColor;
  const accent = config.theme.accentColor;
  const text = config.theme.textColor;
  const hasAudio = Boolean(config.audio?.enabled && (config.audio.customTrackPath || config.audio.trackId));

  // Extraer número destacado para 'number_reveal' (ej. "15", "50") o usar monograma
  const numberMatch = `${config.title} ${config.honorees} ${config.monogram}`.match(/\d+/);
  const highlightNumber = numberMatch ? numberMatch[0] : config.monogram || 'XV';
  const headline = motion?.introHeadline?.trim() || config.honorees || config.title;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 py-10"
      style={{ backgroundColor: bg, color: text }}
    >
      {/* Efectos ambientales según configuración */}
      <AmbientGlow color={`${motion?.lightingColor || accent}38`} position="center" />
      {motion?.lightingEffect === 'cinematic_light' && (
        <CinematicLight intensity={motion.lightingIntensity} />
      )}
      {motion?.lightingEffect === 'silk_motion' && <SilkMotion tone="ivory" />}
      {motion?.lightingEffect === 'crystal_light' && <CrystalLight />}
      {(introType === 'particle_reveal' ||
        (motion?.particlesEnabled && motion.particlesType === 'golden_dust')) && (
        <GoldenDust density={18} />
      )}
      {(introType === 'floral_reveal' ||
        (motion?.particlesEnabled && motion.particlesType === 'petals')) && (
        <PetalFlow count={10} />
      )}
      {(introType === 'particle_reveal' ||
        (motion?.particlesEnabled && motion.particlesType === 'bokeh')) && (
        <GoldenBokeh count={5} tone="champagne" />
      )}

      {/* Cortinas de seda (Tipo C) */}
      {introType === 'silk_curtains' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-0 z-10 w-1/2 transition-transform duration-[1400ms] ease-out"
            style={{
              backgroundColor: config.theme.primaryColor,
              transform: step >= 2 ? 'translateX(-100%)' : 'translateX(0)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 right-0 z-10 w-1/2 transition-transform duration-[1400ms] ease-out"
            style={{
              backgroundColor: config.theme.primaryColor,
              transform: step >= 2 ? 'translateX(100%)' : 'translateX(0)',
            }}
          />
        </>
      )}

      {/* Botón superior discreto para saltar siempre disponible */}
      <button
        type="button"
        onClick={() => onEnter(false)}
        className="absolute right-5 top-5 z-30 rounded-full border border-current/20 bg-black/10 px-4 py-1.5 text-xs font-semibold backdrop-blur-sm transition hover:bg-black/20"
      >
        Saltar introducción →
      </button>

      {/* Contenido central */}
      <div className="relative z-20 mx-auto max-w-lg text-center">
        {introType === 'envelope_seal' && !envelopeOpen ? (
          <button
            type="button"
            onClick={() => setEnvelopeOpen(true)}
            className="group mx-auto flex h-64 w-80 flex-col items-center justify-center rounded-3xl border p-6 shadow-2xl transition-transform duration-500 hover:scale-[1.02] sm:w-96"
            style={{
              borderColor: `${accent}70`,
              backgroundColor: config.theme.surfaceColor,
              color: config.theme.primaryColor,
            }}
          >
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full border-2 shadow-lg transition-transform duration-500 group-hover:scale-105"
              style={{
                backgroundColor: accent,
                borderColor: config.theme.surfaceColor,
                color: '#FAF8F3',
              }}
            >
              <span className="font-display text-sm font-bold tracking-[0.18em]">
                {config.monogram || config.honorees.slice(0, 3)}
              </span>
            </div>
            <p className="mt-5 font-serif text-xl italic">
              Toca el sello para abrir tu invitación
            </p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.2em] opacity-75">
              {headline}
            </p>
          </button>
        ) : (
          <div className="space-y-5">
            {introType === 'number_reveal' && (
              <p
                className={`font-display text-6xl font-bold tracking-[0.16em] transition-all duration-1000 sm:text-7xl ${
                  step >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                }`}
                style={{ color: accent }}
              >
                {highlightNumber}
              </p>
            )}

            {introType === 'monogram_reveal' && (
              <div
                className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 transition-all duration-1000 ${
                  step >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                }`}
                style={{ borderColor: accent, color: accent }}
              >
                <span className="font-display text-xl font-bold tracking-widest">
                  {config.monogram || headline.slice(0, 3)}
                </span>
              </div>
            )}

            {heroUrl && (
              <div
                className={`mx-auto aspect-[4/3] w-full max-w-sm overflow-hidden rounded-[2rem] border shadow-2xl transition-all duration-1000 ${
                  introType === 'envelope_seal' || step >= 2
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-95'
                }`}
                style={{ borderColor: `${accent}60` }}
              >
                <img
                  src={heroUrl}
                  alt={headline}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            )}

            <div
              className={`space-y-2 transition-all duration-700 ${
                introType === 'envelope_seal' || step >= 3
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-3'
              }`}
            >
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.26em]"
                style={{ color: accent }}
              >
                {config.title}
              </p>
              <h2
                className="text-4xl font-semibold sm:text-5xl"
                style={{ fontFamily: `"${config.theme.fontHeading}", Georgia, serif` }}
              >
                {headline}
              </h2>
              {config.subtitle && (
                <p className="text-sm opacity-80">{config.subtitle}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              {hasAudio ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEnter(true)}
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.15em] shadow-lg transition hover:-translate-y-0.5"
                    style={{ backgroundColor: accent, color: '#FAF8F3' }}
                  >
                    <Volume2 className="h-4 w-4" />
                    Abrir con música
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnter(false)}
                    className="inline-flex items-center gap-2 rounded-full border border-current/25 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition hover:bg-black/5"
                  >
                    <VolumeX className="h-4 w-4" />
                    Entrar sin sonido
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onEnter(false)}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.15em] shadow-lg transition hover:-translate-y-0.5"
                  style={{ backgroundColor: accent, color: '#FAF8F3' }}
                >
                  <Sparkles className="h-4 w-4" />
                  Ver Invitación
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
