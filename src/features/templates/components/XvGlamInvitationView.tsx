import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Heart,
  MapPin,
  Music,
  Navigation,
  Pause,
  Play,
  Shirt,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AmbientGlow,
  CinematicLight,
  GoldenDust,
} from '@/components/cinematic/LightingEffects';
import { RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import { InvitationPlayV2Section } from '@/features/play-v2/components/InvitationPlayV2Section';
import type { InvitationPlayStatus } from '@/features/play-individual/playIndividualApi';
import { EventRSVP } from '@/features/templates/components/EventRSVP';
import { IntegratedExperiencesHub } from '@/features/templates/components/IntegratedExperiencesHub';
import { audioManager } from '@/lib/audioManager';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';

interface XvGlamInvitationViewProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  playEnabledOverride?: boolean;
  playStatus?: InvitationPlayStatus | null;
  slug?: string;
  guestToken?: string | null;
  guestContext?: GuestInvitationContext | null;
  tokenError?: string | null;
  onRsvpUpdated?: (next: GuestInvitationContext) => void;
  isDraftPreview?: boolean;
  isDemoMode?: boolean;
  forceShowIntro?: boolean;
  onIntroDismissed?: () => void;
}

function getCountdownParts(targetIso: string | null) {
  if (!targetIso) return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: false };
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, finished: false };
}

export function XvGlamInvitationView({
  config,
  signedUrls,
  playEnabledOverride,
  playStatus,
  slug,
  guestToken,
  guestContext,
  tokenError,
  onRsvpUpdated,
  isDraftPreview = false,
  isDemoMode = false,
  forceShowIntro = false,
  onIntroDismissed,
}: XvGlamInvitationViewProps) {
  const [doorsOpen, setDoorsOpen] = useState(isDraftPreview && !forceShowIntro);
  const [overlayHidden, setOverlayHidden] = useState(isDraftPreview && !forceShowIntro);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(18);
  const [countdown, setCountdown] = useState(() => getCountdownParts(config.eventDate));

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  // Modal RSVP para modo demo o enlace general (en enlaces con token ?t=, usa EventRSVP real)
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<'confirmed' | 'declined' | 'tentative'>('confirmed');
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [rsvpCompanions, setRsvpCompanions] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSongSuggestion, setRsvpSongSuggestion] = useState('');
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const isPlayActive = playEnabledOverride ?? Boolean(config.playV2?.enabled && !config.playV2?.standaloneMode);

  useEffect(() => {
    if (forceShowIntro) {
      setDoorsOpen(false);
      setOverlayHidden(false);
    }
  }, [forceShowIntro]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown(getCountdownParts(config.eventDate));
    }, 1000);
    return () => window.clearInterval(t);
  }, [config.eventDate]);

  useEffect(() => {
    const unsub = audioManager.subscribe((st) => setAudioPlaying(st.isPlaying));
    return () => {
      unsub();
      audioManager.stopImmediate();
    };
  }, [slug]);

  useEffect(() => {
    if (!audioPlaying) return;
    const id = window.setInterval(() => {
      setAudioProgress((p) => (p >= 100 ? 0 : p + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [audioPlaying]);

  const resolvedAudioSrc = config.audio?.customTrackPath
    ? signedUrls[config.audio.customTrackPath]
    : config.audio?.trackId
      ? `/audio/${config.audio.trackId}.mp3`
      : '/audio/aurevia-quinceanera-waltz.mp3';

  const heroPhotoUrl = config.heroPhotoPath
    ? signedUrls[config.heroPhotoPath] || config.heroPhotoPath
    : '/images/demo/xv-glam-portrait.jpg';

  const midPhotoPath = config.galleryPhotos?.[0]?.storagePath;
  const midPhotoUrl = midPhotoPath
    ? signedUrls[midPhotoPath] || midPhotoPath
    : '/images/demo/xv-glam-gala.jpg';

  const closingPhotoPath = config.closingSection?.photoPath;
  const closingPhotoUrl = closingPhotoPath
    ? signedUrls[closingPhotoPath] || closingPhotoPath
    : '/images/demo/xv-glam-closing.jpg';

  const formattedDate = useMemo(() => {
    if (!config.eventDate) return 'Sábado, 19 de Junio de 2027 · 7:30 PM';
    try {
      return new Intl.DateTimeFormat('es-CO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: config.timezone || 'America/Bogota',
      }).format(new Date(config.eventDate));
    } catch {
      return config.eventDate;
    }
  }, [config.eventDate, config.timezone]);

  const handleOpenSeal = (withSound: boolean) => {
    setDoorsOpen(true);
    window.setTimeout(() => {
      setOverlayHidden(true);
      onIntroDismissed?.();
    }, 950);

    if (withSound && resolvedAudioSrc) {
      void audioManager.play(resolvedAudioSrc, {
        volume: config.audio?.volume ?? 0.35,
        loop: true,
        fadeIn: true,
      });
    } else {
      audioManager.markMutedByGuest();
    }
  };

  const toggleMusic = () => {
    if (!resolvedAudioSrc) return;
    if (audioPlaying) {
      audioManager.pause();
    } else {
      void audioManager.play(resolvedAudioSrc, {
        volume: config.audio?.volume ?? 0.35,
        loop: true,
        fadeIn: true,
      });
    }
  };

  const isSectionEnabled = (id: string) => {
    const found = config.sections.find((s) => s.id === id);
    return found ? found.enabled : true;
  };

  const recommendedColors = config.dressCode?.recommendedColors ?? [
    '#151518',
    '#4B1D3F',
    '#143328',
    '#E8DEC8',
  ];

  const handleDemoRsvpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setRsvpSubmitted(true);
  };

  const hasTokenRsvp = Boolean(guestContext || tokenError) && Boolean(slug && guestToken);

  return (
    <div
      className="relative min-h-screen overflow-x-hidden bg-[#0B0B0D] text-[#FAF6EE]"
      style={{ fontFamily: `'${config.theme.fontBody || 'Montserrat'}', sans-serif` }}
    >
      {/* Fondo geométrico sutil estilo Art Deco + Iluminación */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.07]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(212,175,55,0.45), transparent 55%), repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 42px, rgba(212,175,55,0.35) 43px, transparent 44px)',
        }}
      />
      <AmbientGlow color="rgba(212, 175, 55, 0.14)" position="top" />
      <CinematicLight intensity="soft" />
      {config.motion?.particlesEnabled !== false && <GoldenDust density={12} color="212, 175, 55" />}

      {/* APERTURA DE SOBRE / PUERTAS ART DECO */}
      {!overlayHidden && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden transition-opacity duration-700 ${
            doorsOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          style={{ perspective: '1400px' }}
        >
          {/* Hoja izquierda */}
          <div
            className={`absolute inset-y-0 left-0 w-1/2 border-r border-[#D4AF37]/40 bg-[#0B0B0D] transition-transform duration-1000 ease-in-out ${
              doorsOpen ? '-translate-x-full' : 'translate-x-0'
            }`}
            style={{
              backgroundImage:
                'repeating-radial-gradient(circle at 100% 50%, transparent 0, transparent 36px, rgba(212,175,55,0.16) 37px, transparent 38px)',
            }}
          />
          {/* Hoja derecha */}
          <div
            className={`absolute inset-y-0 right-0 w-1/2 border-l border-[#D4AF37]/40 bg-[#0B0B0D] transition-transform duration-1000 ease-in-out ${
              doorsOpen ? 'translate-x-full' : 'translate-x-0'
            }`}
            style={{
              backgroundImage:
                'repeating-radial-gradient(circle at 0% 50%, transparent 0, transparent 36px, rgba(212,175,55,0.16) 37px, transparent 38px)',
            }}
          />

          {/* Contenido central del sello */}
          <div
            className={`relative z-10 flex flex-col items-center px-6 text-center transition-all duration-700 ${
              doorsOpen ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.38em] text-[#D4AF37]">
              {config.title || 'MIS XV AÑOS'}
            </p>
            <h2
              className="mt-2 text-3xl font-bold tracking-[0.14em] text-[#FAF6EE] sm:text-4xl"
              style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
            >
              {config.honorees}
            </h2>

            <button
              type="button"
              onClick={() => handleOpenSeal(true)}
              className="group relative mt-8 flex h-32 w-32 flex-col items-center justify-center rounded-2xl rotate-45 border-2 border-[#E7C873] bg-gradient-to-br from-[#D4AF37] via-[#B9923B] to-[#8C6B23] text-[#0B0B0D] shadow-[0_0_50px_rgba(212,175,55,0.35)] transition duration-500 hover:scale-105"
              aria-label="Abrir invitación con música"
            >
              <div className="-rotate-45 flex flex-col items-center">
                <span
                  className="text-3xl font-bold tracking-widest"
                  style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                >
                  XV
                </span>
                <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.25em]">
                  Abrir
                </span>
              </div>
            </button>

            <p className="mt-10 text-xs uppercase tracking-[0.24em] text-[#E7C873]">
              Toca el sello para abrir · Sube el volumen
            </p>
            <button
              type="button"
              onClick={() => handleOpenSeal(false)}
              className="mt-4 text-[11px] text-[#FAF6EE]/60 underline underline-offset-4 hover:text-[#FAF6EE]"
            >
              Ingresar sin música
            </button>
          </div>
        </div>
      )}

      {/* Botón flotante para silenciar/activar música */}
      {overlayHidden && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={audioPlaying ? 'Silenciar música' : 'Reproducir música'}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#131317]/95 px-4 py-2 text-xs font-semibold text-[#E7C873] shadow-xl backdrop-blur-md transition hover:scale-105"
        >
          {audioPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          <span>{audioPlaying ? 'Silenciar' : 'Música'}</span>
        </button>
      )}

      <main className="relative z-10 mx-auto max-w-3xl px-4 pb-16">
        {/* 1. PORTADA */}
        {isSectionEnabled('cover') && (
          <section className="pt-12 pb-14 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.36em] text-[#D4AF37]">
              {config.title || 'MIS XV AÑOS'}
            </p>
            <div
              className="mt-2 bg-gradient-to-b from-[#F5E0A3] via-[#D4AF37] to-[#9E7B2C] bg-clip-text text-6xl font-bold tracking-[0.18em] text-transparent sm:text-7xl"
              style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
            >
              XV
            </div>
            <h1
              className="mt-2 text-4xl font-bold uppercase tracking-[0.12em] text-[#FAF6EE] sm:text-5xl"
              style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
            >
              {config.honorees}
            </h1>

            {/* Marco arco dorado con fotografía protagonista */}
            <div className="mx-auto mt-8 max-w-sm overflow-hidden rounded-t-[11rem] rounded-b-3xl border border-[#D4AF37]/60 bg-[#131317] p-2 shadow-[0_25px_70px_rgba(0,0,0,0.75)]">
              <div className="overflow-hidden rounded-t-[10.5rem] rounded-b-2xl">
                <img
                  src={heroPhotoUrl}
                  alt={config.honorees}
                  className="h-[430px] w-full object-cover object-top transition-transform duration-[4000ms] ease-out hover:scale-105"
                />
              </div>
            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.28em] text-[#E7C873]">
              {formattedDate}
            </p>
            {config.subtitle && (
              <p
                className="mx-auto mt-3 max-w-md text-lg italic text-[#FAF6EE]/85"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {config.subtitle}
              </p>
            )}
          </section>
        )}

        {/* 2. MENSAJE, REPRODUCTOR INTEGRADO Y PADRES / PADRINOS */}
        {isSectionEnabled('message') && (
          <RevealOnScroll variant="fade-up">
            <section className="my-8 rounded-3xl border border-[#D4AF37]/30 bg-[#131317]/95 p-7 text-center shadow-2xl sm:p-10">
              <Sparkles className="mx-auto h-5 w-5 text-[#D4AF37]" />
              <h2
                className="mt-3 text-2xl font-bold uppercase tracking-[0.14em] text-[#E7C873]"
                style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
              >
                {config.customMessages.welcomeTitle}
              </h2>
              <p
                className="mx-auto mt-3 max-w-lg text-lg leading-relaxed italic text-[#FAF6EE]/90"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                “{config.customMessages.welcomeBody}”
              </p>

              {/* Reproductor integrado */}
              <div className="mx-auto mt-6 flex max-w-sm items-center gap-3 rounded-full border border-[#D4AF37]/30 bg-black/40 px-4 py-2.5">
                <button
                  type="button"
                  onClick={toggleMusic}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#0B0B0D] transition hover:bg-[#E7C873]"
                  aria-label={audioPlaying ? 'Pausar música' : 'Reproducir música'}
                >
                  {audioPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                </button>
                <div className="flex-1 text-left">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[#E7C873]">
                    Melodía de la Noche
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F3DFA2] transition-all"
                      style={{ width: `${audioProgress}%` }}
                    />
                  </div>
                </div>
                <Music className="h-4 w-4 text-[#D4AF37]/70" />
              </div>

              {/* Padres y Padrinos (ocultables) */}
              {config.familySection?.enabled !== false &&
                (config.familySection?.parentsNames || config.familySection?.godparentsNames) && (
                  <div className="mt-8 grid gap-6 border-t border-[#D4AF37]/20 pt-7 sm:grid-cols-2">
                    {config.familySection?.parentsNames && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]">
                          {config.familySection.parentsTitle || 'Mis Padres'}
                        </p>
                        <p
                          className="mt-2 text-xl italic text-[#FAF6EE]"
                          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                        >
                          {config.familySection.parentsNames}
                        </p>
                      </div>
                    )}
                    {config.familySection?.godparentsNames && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]">
                          {config.familySection.godparentsTitle || 'Mis Padrinos'}
                        </p>
                        <p
                          className="mt-2 text-xl italic text-[#FAF6EE]"
                          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                        >
                          {config.familySection.godparentsNames}
                        </p>
                      </div>
                    )}
                  </div>
                )}
            </section>
          </RevealOnScroll>
        )}

        {/* 3. CUENTA REGRESIVA */}
        {isSectionEnabled('countdown') && (
          <RevealOnScroll variant="fade-up">
            <section className="my-8 rounded-3xl border border-[#D4AF37]/30 bg-[#131317]/95 p-7 text-center shadow-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#D4AF37]">
                La Cuenta Regresiva
              </p>
              {countdown.finished ? (
                <p
                  className="mt-4 text-2xl font-bold text-[#E7C873]"
                  style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                >
                  ¡Hoy celebramos mis XV Años!
                </p>
              ) : (
                <div className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-4">
                  {[
                    { label: 'Días', value: countdown.days },
                    { label: 'Horas', value: countdown.hours },
                    { label: 'Min', value: countdown.minutes },
                    { label: 'Seg', value: countdown.seconds },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#D4AF37]/35 bg-[#0B0B0D] py-4"
                    >
                      <p
                        className="text-2xl font-bold text-[#E7C873] sm:text-4xl"
                        style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                      >
                        {String(item.value).padStart(2, '0')}
                      </p>
                      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FAF6EE]/70">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </RevealOnScroll>
        )}

        {/* 4. UBICACIÓN (Ceremonia y Recepción independientes) */}
        {isSectionEnabled('location') && (
          <RevealOnScroll variant="fade-up">
            <section className="my-8 space-y-4">
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                  Dónde Celebramos
                </p>
                <h2
                  className="mt-1 text-3xl font-bold uppercase tracking-[0.12em] text-[#FAF6EE]"
                  style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                >
                  Lugar y Horarios
                </h2>
              </div>

              <div className={`grid gap-4 ${config.ceremonyLocation?.enabled ? 'sm:grid-cols-2' : ''}`}>
                {config.ceremonyLocation?.enabled && (
                  <div className="rounded-3xl border border-[#D4AF37]/35 bg-[#131317] p-6 text-center shadow-xl">
                    <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]">
                      {config.ceremonyLocation.title || 'Ceremonia'}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E7C873]">
                      <Clock className="h-3.5 w-3.5" />
                      {config.ceremonyLocation.timeLabel}
                    </p>
                    <h3
                      className="mt-2 text-2xl font-bold text-[#FAF6EE]"
                      style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                    >
                      {config.ceremonyLocation.venueName}
                    </h3>
                    <p className="mt-1 text-xs text-[#FAF6EE]/75">{config.ceremonyLocation.address}</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {config.ceremonyLocation.googleMapsUrl && (
                        <a
                          href={config.ceremonyLocation.googleMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-[11px] font-bold text-[#0B0B0D]"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          Google Maps
                        </a>
                      )}
                      {config.ceremonyLocation.wazeUrl && (
                        <a
                          href={config.ceremonyLocation.wazeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 px-4 py-2 text-[11px] font-semibold text-[#E7C873]"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Waze
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <div className="rounded-3xl border border-[#D4AF37]/35 bg-[#131317] p-6 text-center shadow-xl">
                  <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]">
                    Recepción de Gala
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E7C873]">
                    <Calendar className="h-3.5 w-3.5" />
                    {formattedDate}
                  </p>
                  <h3
                    className="mt-2 text-2xl font-bold text-[#FAF6EE]"
                    style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                  >
                    {config.location.venueName || 'Salón de Recepciones'}
                  </h3>
                  <p className="mt-1 text-xs text-[#FAF6EE]/75">{config.location.address}</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {config.location.googleMapsUrl && (
                      <a
                        href={config.location.googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-4 py-2 text-[11px] font-bold text-[#0B0B0D]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Google Maps
                      </a>
                    )}
                    {config.location.wazeUrl && (
                      <a
                        href={config.location.wazeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 px-4 py-2 text-[11px] font-semibold text-[#E7C873]"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Waze
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </RevealOnScroll>
        )}

        {/* 5. FOTOGRAFÍA EDITORIAL INTERMEDIA */}
        {isSectionEnabled('gallery') && (
          <RevealOnScroll variant="fade-up">
            <section className="my-10">
              <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/45 bg-[#131317] p-2 shadow-2xl">
                <img
                  src={midPhotoUrl}
                  alt="Celebración XV Glam"
                  className="h-72 w-full rounded-2xl object-cover transition-transform duration-[3500ms] hover:scale-105 sm:h-96"
                />
              </div>
            </section>
          </RevealOnScroll>
        )}

        {/* 6. CRONOGRAMA */}
        {isSectionEnabled('schedule') && config.schedule.length > 0 && (
          <RevealOnScroll variant="fade-up">
            <section className="my-10 rounded-3xl border border-[#D4AF37]/30 bg-[#131317]/95 p-7 shadow-2xl sm:p-10">
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                  El Programa
                </p>
                <h2
                  className="mt-1 text-3xl font-bold uppercase tracking-[0.12em] text-[#FAF6EE]"
                  style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                >
                  Paso a Paso
                </h2>
              </div>

              <div className="relative mx-auto mt-8 max-w-md space-y-6 border-l border-[#D4AF37]/40 pl-6">
                {config.schedule.map((item) => (
                  <div key={item.id} className="relative">
                    <span className="absolute -left-[31px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#E7C873] bg-[#0B0B0D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
                    </span>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E7C873]">
                      {item.time}
                    </p>
                    <h3
                      className="mt-0.5 text-lg font-bold text-[#FAF6EE]"
                      style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                    >
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-[#FAF6EE]/70">{item.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </RevealOnScroll>
        )}

        {/* 7. VESTUARIO */}
        {isSectionEnabled('dress_code') && (
          <RevealOnScroll variant="fade-up">
            <section className="my-8 rounded-3xl border border-[#D4AF37]/30 bg-[#131317]/95 p-7 text-center shadow-2xl">
              <Shirt className="mx-auto h-6 w-6 text-[#D4AF37]" />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                Código de Vestimenta
              </p>
              <h2
                className="mt-1 text-3xl font-bold uppercase tracking-[0.12em] text-[#FAF6EE]"
                style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
              >
                {config.dressCode.title}
              </h2>
              <p
                className="mx-auto mt-3 max-w-md text-lg italic text-[#FAF6EE]/85"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {config.dressCode.description}
              </p>
              {config.dressCode.paletteNotes && (
                <p className="mt-2 text-xs text-[#E7C873]/85">{config.dressCode.paletteNotes}</p>
              )}

              <div className="mt-5 flex items-center justify-center gap-3">
                {recommendedColors.map((hex) => (
                  <span
                    key={hex}
                    className="h-8 w-8 rounded-full border-2 border-[#D4AF37]/70 shadow-inner"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            </section>
          </RevealOnScroll>
        )}

        {/* 8. REGALOS */}
        {isSectionEnabled('gift_info') && (
          <RevealOnScroll variant="fade-up">
            <section className="my-8 rounded-3xl border border-[#D4AF37]/30 bg-[#131317]/95 p-7 text-center shadow-2xl">
              <Gift className="mx-auto h-6 w-6 text-[#D4AF37]" />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                Regalos
              </p>
              <h2
                className="mt-1 text-3xl font-bold uppercase tracking-[0.12em] text-[#FAF6EE]"
                style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
              >
                {config.giftInfo.title}
              </h2>
              <p
                className="mx-auto mt-3 max-w-md text-lg italic text-[#FAF6EE]/85"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {config.giftInfo.description}
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {config.bankTransfer?.showEnvelopeRain !== false && (
                  <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B0B0D] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E7C873]">
                      Lluvia de Sobres
                    </p>
                    <p className="mt-1 text-xs text-[#FAF6EE]/70">
                      {config.giftInfo.note || 'Cofre especial disponible en la recepción.'}
                    </p>
                  </div>
                )}

                {config.bankTransfer?.enabled && (
                  <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B0B0D] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E7C873]">
                      Transferencia
                    </p>
                    <button
                      type="button"
                      onClick={() => setTransferModalOpen(true)}
                      className="mt-2 rounded-full border border-[#D4AF37] px-4 py-1.5 text-[11px] font-bold text-[#E7C873] transition hover:bg-[#D4AF37] hover:text-[#0B0B0D]"
                    >
                      Ver datos bancarios
                    </button>
                  </div>
                )}
              </div>
            </section>
          </RevealOnScroll>
        )}

        {/* 9. CONFIRMACIÓN DE ASISTENCIA */}
        {isSectionEnabled('rsvp') && (
          <RevealOnScroll variant="fade-up">
            {hasTokenRsvp ? (
              <EventRSVP
                config={config}
                slug={slug}
                guestToken={guestToken}
                guestContext={guestContext}
                tokenError={tokenError}
                onRsvpUpdated={onRsvpUpdated}
              />
            ) : (
              <section
                id="aurevia-rsvp-section"
                className="my-8 rounded-3xl border border-[#D4AF37]/45 bg-gradient-to-b from-[#16161B] to-[#0E0E11] p-8 text-center shadow-2xl"
              >
                <Heart className="mx-auto h-6 w-6 text-[#D4AF37]" />
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
                  Confirmación
                </p>
                <h2
                  className="mt-1 text-3xl font-bold uppercase tracking-[0.12em] text-[#FAF6EE]"
                  style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                >
                  ¿Me Acompañas?
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs text-[#FAF6EE]/75">
                  Confirma tu asistencia, acompáñame en esta noche mágica y sugiérenos una canción especial.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRsvpSubmitted(false);
                    setRsvpModalOpen(true);
                  }}
                  className="mt-6 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E7C873] px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0B0B0D] shadow-lg transition hover:scale-105"
                >
                  Confirmar Asistencia
                </button>
              </section>
            )}
          </RevealOnScroll>
        )}

        {/* SECCIÓN OFICIAL AUREVIA PLAY V2 CUANDO ESTÁ HABILITADA EN LA INVITACIÓN */}
        {isPlayActive && (
          <InvitationPlayV2Section
            slug={slug}
            config={config}
            guestContext={guestContext}
            guestToken={guestToken}
            status={playStatus}
            heroImageUrl={config.heroPhotoPath ? signedUrls[config.heroPhotoPath] : undefined}
            isDraftPreview={isDraftPreview}
          />
        )}

        {/* SECCIÓN OFICIAL AUREVIA SOCIAL CUANDO ESTÁ HABILITADA EN LA INVITACIÓN */}
        {config.social?.enabled && (
          <IntegratedExperiencesHub
            slug={slug}
            config={config}
            playEnabled={isPlayActive}
            socialEnabled={true}
            isDraftPreview={isDraftPreview}
            guestContext={guestContext}
          />
        )}

        {/* 10. DESPEDIDA */}
        {isSectionEnabled('footer') && (
          <RevealOnScroll variant="fade-up">
            <section className="relative mt-10 overflow-hidden rounded-3xl border border-[#D4AF37]/35 bg-[#131317] text-center shadow-2xl">
              <div className="relative h-80 w-full">
                <img
                  src={closingPhotoUrl}
                  alt={`Despedida ${config.honorees}`}
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/60 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#E7C873]">
                    {config.closingSection?.title || 'Te Espero'}
                  </p>
                  <h2
                    className="mt-1 text-3xl font-bold uppercase tracking-[0.14em] text-[#FAF6EE]"
                    style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
                  >
                    {config.honorees}
                  </h2>
                  <p className="mt-1 text-xs text-[#E7C873]">{formattedDate}</p>
                  <p
                    className="mx-auto mt-3 max-w-md text-base italic text-[#FAF6EE]/90"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {config.closingSection?.message || config.customMessages.footerNote}
                  </p>
                </div>
              </div>
              <div className="border-t border-[#D4AF37]/15 bg-[#0B0B0D] py-3 text-[10px] uppercase tracking-[0.26em] text-[#FAF6EE]/45">
                {isDemoMode ? 'AUREVIA INVITA · PLANTILLA XV GLAM' : 'Invitación Digital por AUREVIA'}
              </div>
            </section>
          </RevealOnScroll>
        )}
      </main>

      {/* MODAL DE TRANSFERENCIA */}
      {transferModalOpen && config.bankTransfer?.enabled && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setTransferModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[#D4AF37]/50 bg-[#131317] p-6 text-center text-[#FAF6EE] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]">
                Datos Bancarios
              </span>
              <button type="button" onClick={() => setTransferModalOpen(false)} className="text-white/60 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3
              className="mt-2 text-2xl font-bold text-[#E7C873]"
              style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
            >
              {config.bankTransfer.bankName || 'Cuenta Autorizada'}
            </h3>
            <div className="mt-4 space-y-2 rounded-2xl border border-[#D4AF37]/25 bg-[#0B0B0D] p-4 text-xs">
              <p><strong>Titular:</strong> {config.bankTransfer.accountHolder}</p>
              <p><strong>Cuenta:</strong> {config.bankTransfer.accountTypeAndNumber}</p>
              {config.bankTransfer.note && <p className="text-[#FAF6EE]/70">{config.bankTransfer.note}</p>}
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(config.bankTransfer?.accountTypeAndNumber ?? '');
                setCopiedAccount(true);
                window.setTimeout(() => setCopiedAccount(false), 2000);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-bold text-[#0B0B0D]"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedAccount ? 'Número copiado' : 'Copiar número de cuenta'}
            </button>
          </div>
        </div>
      )}

      {/* MODAL RSVP (Para demo o enlace general) */}
      {rsvpModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setRsvpModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#D4AF37]/50 bg-[#131317] p-6 text-[#FAF6EE] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]">
                Confirmación
              </p>
              <button
                type="button"
                onClick={() => setRsvpModalOpen(false)}
                className="rounded-full p-1 text-white/70 hover:bg-white/10"
                aria-label="Cerrar confirmación"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3
              className="mt-1 text-2xl font-bold text-[#FAF6EE]"
              style={{ fontFamily: `'${config.theme.fontHeading || 'Cinzel'}', serif` }}
            >
              ¿Me Acompañas?
            </h3>

            {rsvpSubmitted ? (
              <div className="mt-5 space-y-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-300" />
                <p className="text-sm font-bold text-white">
                  {rsvpStatus === 'confirmed'
                    ? `¡Gracias ${rsvpName || 'por confirmar'}! Registramos ${rsvpCompanions} cupo(s).`
                    : rsvpStatus === 'tentative'
                      ? 'Registramos tu respuesta provisional. Esperamos poder contar contigo.'
                      : 'Gracias por avisarnos. Te llevaremos en el corazón.'}
                </p>
                {rsvpSongSuggestion && (
                  <p className="text-xs text-[#E7C873]">
                    Canción sugerida: “{rsvpSongSuggestion}”
                  </p>
                )}
                {isDemoMode && (
                  <p className="text-[11px] text-white/70">
                    Modo demostración: esta prueba no modifica eventos ni registros de clientes reales.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setRsvpModalOpen(false)}
                  className="mt-2 rounded-full bg-[#D4AF37] px-6 py-2 text-xs font-bold text-[#0B0B0D]"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <form onSubmit={handleDemoRsvpSubmit} className="mt-4 space-y-3.5 text-left">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'confirmed', label: 'Asistiré' },
                      { id: 'declined', label: 'No podré' },
                      { id: 'tentative', label: 'Tal vez' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRsvpStatus(opt.id)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        rsvpStatus === opt.id
                          ? 'border-[#E7C873] bg-[#D4AF37] text-[#0B0B0D]'
                          : 'border-white/15 bg-[#0B0B0D] text-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Tu nombre completo o familia *"
                  className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-white placeholder:text-white/45"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    value={rsvpPhone}
                    onChange={(e) => setRsvpPhone(e.target.value)}
                    placeholder="Teléfono"
                    className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-white placeholder:text-white/45"
                  />
                  <input
                    type="email"
                    value={rsvpEmail}
                    onChange={(e) => setRsvpEmail(e.target.value)}
                    placeholder="Correo electrónico"
                    className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-white placeholder:text-white/45"
                  />
                </div>

                {rsvpStatus === 'confirmed' && (
                  <div>
                    <label className="mb-1 block text-[11px] text-[#E7C873]">
                      Acompañantes confirmados (según cupo)
                    </label>
                    <select
                      value={rsvpCompanions}
                      onChange={(e) => setRsvpCompanions(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-white"
                    >
                      <option value={1}>1 persona</option>
                      <option value={2}>2 personas</option>
                      <option value={3}>3 personas</option>
                      <option value={4}>4 personas</option>
                    </select>
                  </div>
                )}

                <textarea
                  rows={2}
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  placeholder="Un mensaje para la quinceañera (opcional)"
                  className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0B0B0D] px-3.5 py-2 text-xs text-white placeholder:text-white/45"
                />

                <div>
                  <input
                    type="text"
                    value={rsvpSongSuggestion}
                    onChange={(e) => setRsvpSongSuggestion(e.target.value)}
                    placeholder="Sugiere una canción opcional (no es cabina DJ)"
                    className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-white placeholder:text-white/45"
                  />
                </div>

                <p className="text-[10px] leading-snug text-white/55">
                  Al confirmar autorizas el uso de tus datos únicamente para la organización de este evento.
                </p>

                <button
                  type="submit"
                  className="w-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E7C873] py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0B0B0D]"
                >
                  Enviar confirmación
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
