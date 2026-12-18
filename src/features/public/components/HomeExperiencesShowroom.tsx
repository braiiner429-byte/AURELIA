import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  MailOpen,
  MapPin,
  MonitorPlay,
  RotateCcw,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { HomeSocialDemo } from './HomeSocialDemo';

type ExperienceId = 'invitaciones' | 'guest' | 'social' | 'play' | 'live';

interface NavTab {
  id: ExperienceId;
  label: string;
  brand?: string;
}

const EXPERIENCE_TABS: readonly NavTab[] = [
  { id: 'invitaciones', label: 'Invitación digital' },
  { id: 'guest', label: 'Confirmaciones', brand: 'Guest' },
  { id: 'social', label: 'Fotos y recuerdos', brand: 'Social' },
  { id: 'play', label: 'Juegos', brand: 'Play' },
  { id: 'live', label: 'Pantalla gigante', brand: 'Live' },
];

const PLAY_TRIVIA = {
  question: '¿Cuál fue el destino del primer viaje de Valeria y Alejandro?',
  options: [
    'Cartagena de Indias',
    'Villa de Leyva',
    'Medellín',
    'Santa Marta',
  ],
  correctIndex: 0,
} as const;

const LIVE_CELEBRATION_PHOTOS = [
  { id: 'l1', url: '/images/editorial/demo-wedding-cover.jpg', caption: 'Valeria & Alejandro · Brindis inicial' },
  { id: 'l2', url: '/images/editorial/hero-celebration.jpg', caption: 'Valeria & Alejandro · Iluminación de gala' },
  { id: 'l3', url: '/images/steps/step-4-disfruta.jpg', caption: 'Valeria & Alejandro · Momentos compartidos' },
  { id: 'l4', url: '/images/steps/step-5-conserva.jpg', caption: 'Valeria & Alejandro · Recuerdos para siempre' },
] as const;

function scrollToPlans() {
  const el = document.getElementById('planes');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function HomeExperiencesShowroom() {
  const [activeExp, setActiveExp] = useState<ExperienceId>('invitaciones');

  // 01. Invitación digital
  const [envelopeOpen, setEnvelopeOpen] = useState(false);

  // 02. Aurevia Guest
  const [guestNameInput, setGuestNameInput] = useState('');
  const [guestChoice, setGuestChoice] = useState<'yes' | 'no'>('yes');
  const [guestSubmitted, setGuestSubmitted] = useState(false);
  const [hostList, setHostList] = useState<Array<{ id: string; name: string; attending: boolean; isNew?: boolean }>>([
    { id: 'g1', name: 'Camila & Andrés', attending: true },
    { id: 'g2', name: 'Familia Mendoza', attending: true },
    { id: 'g3', name: 'Ricardo Gómez', attending: false },
  ]);

  // 04. Aurevia Play
  const [playSelected, setPlaySelected] = useState<number | null>(null);

  // 05. Aurevia Live
  const [livePhotoIdx, setLivePhotoIdx] = useState(0);
  const [liveProjecting, setLiveProjecting] = useState(false);

  const handleGuestSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = guestNameInput.trim() || 'Sofía Ramírez';
    setHostList((prev) => [
      { id: `g-${Date.now()}`, name: cleanName, attending: guestChoice === 'yes', isNew: true },
      ...prev.map((item) => ({ ...item, isNew: false })).slice(0, 3),
    ]);
    setGuestSubmitted(true);
    setGuestNameInput('');
  };

  const handleProjectMemory = () => {
    setLiveProjecting(true);
    setLivePhotoIdx((prev) => (prev + 1) % LIVE_CELEBRATION_PHOTOS.length);
    window.setTimeout(() => setLiveProjecting(false), 550);
  };

  const ctaByExperience: Record<ExperienceId, { label: string; to: string }> = {
    invitaciones: { label: 'Ver invitación completa', to: '/boda' },
    guest: { label: 'Explorar planes con Guest', to: '/experiencias#planes' },
    social: { label: 'Probar Aurevia Social', to: '/social/valeria-alejandro' },
    play: { label: 'Probar Aurevia Play', to: '/play/valeria-alejandro' },
    live: { label: 'Ver pantalla gigante 16:9', to: '/boda/pantalla' },
  };

  return (
    <section
      id="experiencias"
      className="scroll-mt-24 border-t border-[#E5D8C8] bg-[#FAF7F2] px-5 py-16 text-[#292624] sm:px-6 sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        {/* Encabezado */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#BC9860]/45 bg-[#E5D8C8]/50 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#7D6237]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#294139]" aria-hidden="true" />
            Ejemplo interactivo
          </span>
          <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#292624] sm:text-5xl">
            Descubre. Interactúa. Celebra.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#292624]/75 sm:text-base">
            Selecciona una experiencia y descubre cómo funcionaría en tu celebración.
          </p>
        </div>

        {/* Selector de 5 experiencias (visible y accesible en móvil) */}
        <div
          role="tablist"
          aria-label="Experiencias interactivas de Aurevia"
          className="play-no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-1 sm:justify-center"
        >
          {EXPERIENCE_TABS.map((tab) => {
            const active = activeExp === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveExp(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'border-[#BC9860] bg-[#292624] text-[#FAF7F2] shadow-md'
                    : 'border-[#E5D8C8] bg-white text-[#292624]/80 hover:border-[#BC9860]/60'
                }`}
              >
                <span>{tab.label}</span>
                {tab.brand && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                      active ? 'bg-[#BC9860]/25 text-[#E5D8C8]' : 'bg-[#FAF7F2] text-[#8A6D3B]'
                    }`}
                  >
                    {tab.brand}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Escenario interactivo independiente por experiencia */}
        <div
          key={activeExp}
          role="tabpanel"
          className="home-hero-chapter-enter mt-5 rounded-[2rem] border border-[#BC9860]/45 bg-white p-5 shadow-[0_28px_65px_-30px_rgba(41,38,36,0.18)] sm:p-8"
        >
          {/* ── 01 · INVITACIÓN DIGITAL ──────────────────────────────────── */}
          {activeExp === 'invitaciones' && (
            <div className="mx-auto max-w-xl text-center">
              {!envelopeOpen ? (
                <div className="relative overflow-hidden rounded-3xl border border-[#BC9860]/55 bg-[#FAF7F2] p-8 shadow-inner sm:p-12">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-24 border-b border-[#E5D8C8] bg-[#E5D8C8]/45"
                  />
                  <div className="relative z-10 space-y-4 pt-4">
                    <button
                      type="button"
                      onClick={() => setEnvelopeOpen(true)}
                      className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#BC9860] bg-[#292624] font-serif text-lg font-semibold tracking-widest text-[#E5D8C8] shadow-xl transition hover:scale-105"
                      aria-label="Abrir sobre de invitación"
                    >
                      V · A
                    </button>
                    <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#8A6D3B]">
                      Invitación Digital · Ejemplo interactivo
                    </p>
                    <h3 className="font-serif text-3xl font-semibold text-[#292624]">
                      Tienes una invitación especial
                    </h3>
                    <p className="text-xs text-[#292624]/70">
                      Toca el sello para revelar los detalles de la celebración.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEnvelopeOpen(true)}
                      className="home-metallic-btn inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#292624] px-7 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#FAF7F2]"
                    >
                      <MailOpen className="h-4 w-4 text-[#BC9860]" aria-hidden="true" />
                      Abrir invitación
                    </button>
                  </div>
                </div>
              ) : (
                <div className="home-hero-chapter-enter overflow-hidden rounded-3xl border border-[#BC9860]/50 bg-[#FAF7F2] text-left shadow-lg">
                  <div className="relative h-56 overflow-hidden sm:h-64">
                    <img
                      src="/images/editorial/demo-wedding-cover.jpg"
                      alt="Valeria y Alejandro"
                      className="home-hero-zoom h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#292624]/85 via-black/25 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 text-[#FAF7F2]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E5D8C8]">
                        Nuestra Boda
                      </p>
                      <h3 className="font-serif text-3xl font-semibold">Valeria & Alejandro</h3>
                    </div>
                  </div>
                  <div className="space-y-3 p-5 sm:p-6">
                    <div className="flex flex-wrap gap-4 text-xs text-[#292624]/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#BC9860]" aria-hidden="true" />
                        18 de octubre · 5:00 p. m.
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#BC9860]" aria-hidden="true" />
                        Hacienda San Gabriel
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#292624]/70">
                      Código de vestimenta: Etiqueta jardín. Toda la información de tu evento en un enlace elegante desde el celular.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEnvelopeOpen(false)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A6D3B] underline underline-offset-4"
                    >
                      <RotateCcw className="h-3 w-3" /> Cerrar sobre
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── 02 · AUREVIA GUEST (CONFIRMACIONES) ──────────────────────── */}
          {activeExp === 'guest' && (
            <div className="grid gap-6 md:grid-cols-2">
              <form onSubmit={handleGuestSubmit} className="space-y-4 rounded-3xl border border-[#E5D8C8] bg-[#FAF7F2] p-5 sm:p-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#8A6D3B]">
                    Vista del invitado · Ejemplo interactivo
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-[#292624]">
                    ¿Nos acompañas?
                  </h3>
                </div>

                <label className="block text-xs font-medium text-[#292624]/80">
                  Tu nombre
                  <input
                    type="text"
                    value={guestNameInput}
                    onChange={(e) => setGuestNameInput(e.target.value)}
                    placeholder="Ej. Sofía Ramírez"
                    maxLength={40}
                    className="mt-1.5 block min-h-11 w-full rounded-xl border border-[#E5D8C8] bg-white px-3.5 text-sm text-[#292624] focus:border-[#BC9860] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setGuestChoice('yes')}
                    className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition ${
                      guestChoice === 'yes'
                        ? 'border-[#294139] bg-[#294139] text-[#FAF7F2]'
                        : 'border-[#E5D8C8] bg-white text-[#292624]'
                    }`}
                  >
                    Sí, asistiré
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuestChoice('no')}
                    className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition ${
                      guestChoice === 'no'
                        ? 'border-[#292624] bg-[#292624] text-[#FAF7F2]'
                        : 'border-[#E5D8C8] bg-white text-[#292624]'
                    }`}
                  >
                    No podré asistir
                  </button>
                </div>

                <button
                  type="submit"
                  className="home-metallic-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#292624] px-5 text-xs font-bold uppercase tracking-[0.16em] text-[#FAF7F2]"
                >
                  <Send className="h-3.5 w-3.5 text-[#BC9860]" aria-hidden="true" />
                  Enviar confirmación
                </button>

                {guestSubmitted && (
                  <p role="status" className="text-xs font-medium text-[#294139]">
                    Confirmación recibida. Así se actualiza automáticamente para el anfitrión.
                  </p>
                )}
              </form>

              <div className="space-y-3 rounded-3xl border border-[#E5D8C8] bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-[#E5D8C8] pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#BC9860]" aria-hidden="true" />
                    <span className="font-serif text-lg font-semibold text-[#292624]">
                      Portal del anfitrión
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#294139]">
                    Lista en vivo
                  </span>
                </div>

                <ul className="space-y-2">
                  {hostList.map((item) => (
                    <li
                      key={item.id}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition-all ${
                        item.isNew
                          ? 'home-hero-chapter-enter border-[#BC9860] bg-[#FAF7F2] font-semibold'
                          : 'border-[#E5D8C8]/70 bg-[#FAF7F2]/50'
                      }`}
                    >
                      <span className="text-[#292624]">{item.name}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          item.attending
                            ? 'bg-[#294139]/10 text-[#294139]'
                            : 'bg-[#E5D8C8]/70 text-[#292624]/70'
                        }`}
                      >
                        {item.attending && <Check className="h-3 w-3" aria-hidden="true" />}
                        {item.attending ? 'Asistirá' : 'No asiste'}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="pt-1 text-[11px] leading-relaxed text-[#292624]/65">
                  Recibe confirmaciones organizadas automáticamente sin hojas de cálculo manuales.
                </p>
              </div>
            </div>
          )}

          {/* ── 03 · AUREVIA SOCIAL (RED SOCIAL PRIVADA SIMULADA) ────────── */}
          {activeExp === 'social' && <HomeSocialDemo />}

          {/* ── 04 · AUREVIA PLAY (JUEGO INTERACTIVO) ────────────────────── */}
          {activeExp === 'play' && (
            <div className="mx-auto max-w-2xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#8A6D3B]">
                  Trivia · Ejemplo interactivo
                </span>
                {playSelected !== null && (
                  <span className="rounded-full bg-[#294139] px-3 py-1 text-[11px] font-semibold text-[#FAF7F2]">
                    {playSelected === PLAY_TRIVIA.correctIndex ? '+100 puntos simulados' : '0 puntos · ¡Buen intento!'}
                  </span>
                )}
              </div>

              <h3 className="font-serif text-2xl font-semibold text-[#292624] sm:text-3xl">
                {PLAY_TRIVIA.question}
              </h3>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {PLAY_TRIVIA.options.map((opt, idx) => {
                  const isPicked = playSelected === idx;
                  const isCorrect = idx === PLAY_TRIVIA.correctIndex;
                  const answered = playSelected !== null;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => setPlaySelected(idx)}
                      className={`flex min-h-12 items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                        answered && isCorrect
                          ? 'border-[#294139] bg-[#294139] text-[#FAF7F2]'
                          : isPicked
                            ? 'border-[#BC9860] bg-[#E5D8C8] text-[#292624]'
                            : 'border-[#E5D8C8] bg-[#FAF7F2] text-[#292624] hover:border-[#BC9860]'
                      }`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && <Check className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              {playSelected !== null && (
                <div className="home-hero-chapter-enter flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D8C8] bg-[#FAF7F2] px-4 py-3 text-xs">
                  <span className="font-medium text-[#292624]">
                    {playSelected === PLAY_TRIVIA.correctIndex
                      ? '¡Correcto! Así suman puntos tus invitados desde su celular.'
                      : 'La respuesta correcta era Cartagena de Indias.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlaySelected(null)}
                    className="inline-flex items-center gap-1 font-semibold text-[#8A6D3B] underline"
                  >
                    <RotateCcw className="h-3 w-3" /> Repetir pregunta
                  </button>
                </div>
              )}

              <div className="border-t border-[#E5D8C8] pt-4 text-xs text-[#292624]/70">
                También incluye: <strong className="text-[#292624]">El Gran Dilema</strong> ·{' '}
                <strong className="text-[#292624]">Cuatro Momentos</strong> ·{' '}
                <strong className="text-[#292624]">El Mensaje Secreto</strong>
              </div>
            </div>
          )}

          {/* ── 05 · AUREVIA LIVE (CELULAR → PANTALLA GIGANTE 16:9) ───────── */}
          {activeExp === 'live' && (
            <div className="grid items-center gap-6 lg:grid-cols-12">
              {/* Celular emisor */}
              <div className="flex flex-col items-center space-y-3 lg:col-span-4">
                <div className="w-44 rounded-[1.75rem] border-2 border-[#292624] bg-[#292624] p-2 shadow-xl">
                  <div className="aspect-[3/4] overflow-hidden rounded-[1.2rem]">
                    <img
                      src={LIVE_CELEBRATION_PHOTOS[(livePhotoIdx + 1) % LIVE_CELEBRATION_PHOTOS.length].url}
                      alt="Fotografía en teléfono invitado"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleProjectMemory}
                  className="home-metallic-btn inline-flex min-h-11 items-center gap-2 rounded-full bg-[#292624] px-5 text-xs font-bold uppercase tracking-[0.16em] text-[#FAF7F2]"
                >
                  <MonitorPlay className="h-4 w-4 text-[#BC9860]" aria-hidden="true" />
                  Proyectar recuerdo
                </button>
              </div>

              {/* Pantalla gigante 16:9 de la misma celebración */}
              <div className="space-y-2.5 lg:col-span-8">
                <div
                  className={`relative aspect-video overflow-hidden rounded-2xl border border-[#BC9860]/50 bg-[#292624] p-4 text-[#FAF7F2] shadow-2xl transition-transform duration-500 ${
                    liveProjecting ? 'scale-[1.01]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#E5D8C8]">
                    <span>Aurevia Live · 16:9</span>
                    <span className="inline-flex items-center gap-1 text-[#BC9860]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" /> Valeria & Alejandro
                    </span>
                  </div>

                  <div className="mt-3 grid h-[calc(100%-3.2rem)] grid-cols-12 gap-3">
                    <div className="col-span-8 overflow-hidden rounded-xl border border-[#BC9860]/40">
                      <img
                        key={LIVE_CELEBRATION_PHOTOS[livePhotoIdx].url}
                        src={LIVE_CELEBRATION_PHOTOS[livePhotoIdx].url}
                        alt={LIVE_CELEBRATION_PHOTOS[livePhotoIdx].caption}
                        className="home-hero-chapter-enter h-full w-full object-cover"
                      />
                    </div>
                    <div className="col-span-4 flex flex-col gap-2">
                      <div className="flex-1 overflow-hidden rounded-xl border border-white/15">
                        <img
                          src={LIVE_CELEBRATION_PHOTOS[(livePhotoIdx + 1) % LIVE_CELEBRATION_PHOTOS.length].url}
                          alt="Mosaico de celebración"
                          className="h-full w-full object-cover opacity-85"
                        />
                      </div>
                      <div className="rounded-xl bg-white/10 px-2.5 py-2 text-[10px] leading-snug text-[#E5D8C8]">
                        {LIVE_CELEBRATION_PHOTOS[livePhotoIdx].caption}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-[#292624]/70">
                  En el servicio real solo se proyecta contenido autorizado y la presentación puede funcionar automáticamente durante toda la celebración.
                </p>
              </div>
            </div>
          )}

          {/* Pie unificado después de cada demostración */}
          <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-[#E5D8C8] pt-5 sm:flex-row">
            <Link
              to={ctaByExperience[activeExp].to}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#292624] underline decoration-[#BC9860] decoration-2 underline-offset-8 transition hover:text-[#8A6D3B]"
            >
              <span>{ctaByExperience[activeExp].label}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={scrollToPlans}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#BC9860]/65 bg-[#E5D8C8]/60 px-5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#292624] transition hover:bg-[#E5D8C8]"
            >
              Cotizar mi celebración
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
