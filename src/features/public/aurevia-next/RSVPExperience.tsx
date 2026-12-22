import { memo, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { AureviaAmbient3D, AureviaScrollFade, AureviaTextReveal } from '@/animations';
import { navigateToCinematicScene } from './motionDesignSystem';

gsap.registerPlugin(ScrollTrigger);

interface RSVPExperienceProps {
  reducedMotion: boolean;
  demoPortalHref: string;
  honoreeName: string;
}

interface DemoRsvpEntry {
  id: string;
  name: string;
  guests: number;
  attending: boolean;
  justAdded?: boolean;
}

const BASE_CONFIRMED_GUESTS = 42;
const BASE_RESPONSES_COUNT = 18;
const BASE_DECLINED_COUNT = 3;

const INITIAL_DEMO_ENTRIES: readonly DemoRsvpEntry[] = [
  {
    id: 'seed-1',
    name: 'Camila & Andrés Restrepo',
    guests: 2,
    attending: true,
  },
  {
    id: 'seed-2',
    name: 'Familia Gómez Salazar',
    guests: 3,
    attending: true,
  },
  {
    id: 'seed-3',
    name: 'Laura Mejía',
    guests: 0,
    attending: false,
  },
];

interface SubmittedSealState {
  id: string;
  name: string;
  attending: boolean;
  guests: number;
}

/**
 * ESCENA 04 — CONFIRMACIÓN DE ASISTENCIA (`RSVPExperience`)
 * Experiencia editorial Luxury Light (#FAF7F2 / #EDE2D2 / #FFFDFA) que demuestra sin tecnicismos:
 * 1. Cómo confirma el invitado desde su celular (réplica fiel del sello V & A de la tarjeta demo).
 * 2. Cómo el anfitrión recibe al instante las respuestas organizadas en Mi Celebración.
 * Toda la interacción usa estado local aislado con datos ficticios de demostración.
 */
export const RSVPExperience = memo(function RSVPExperience({
  reducedMotion,
  demoPortalHref,
  honoreeName,
}: RSVPExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const hostPanelRef = useRef<HTMLDivElement>(null);
  const confirmedCounterRef = useRef<HTMLSpanElement>(null);
  const responsesCounterRef = useRef<HTMLSpanElement>(null);
  const newestRowRef = useRef<HTMLDivElement>(null);
  const submissionLockRef = useRef(false);

  const [guestName, setGuestName] = useState('Sofía Villamizar');
  const [attending, setAttending] = useState(true);
  const [companions, setCompanions] = useState<1 | 2 | 3 | 4>(2);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedSeal, setSubmittedSeal] = useState<SubmittedSealState | null>(null);
  const [entries, setEntries] = useState<DemoRsvpEntry[]>([...INITIAL_DEMO_ENTRIES]);
  const [addedResponses, setAddedResponses] = useState(0);
  const [addedGuests, setAddedGuests] = useState(0);
  const [addedDeclined, setAddedDeclined] = useState(0);
  const [mobileShowFullList, setMobileShowFullList] = useState(false);

  const confirmedPeopleTotal = BASE_CONFIRMED_GUESTS + addedGuests;
  const responsesTotal = BASE_RESPONSES_COUNT + addedResponses;
  const declinedTotal = BASE_DECLINED_COUNT + addedDeclined;

  // Limpiar el destacado temporal de la respuesta recién llegada después de unos segundos
  useEffect(() => {
    if (!entries.some((e) => e.justAdded)) return;
    const timer = window.setTimeout(() => {
      setEntries((prev) => prev.map((item) => ({ ...item, justAdded: false })));
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [entries]);

  // Revelación inicial de la sección al hacer scroll
  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;
      const blocks = sectionRef.current.querySelectorAll('[data-rsvp-reveal]');
      gsap.fromTo(
        blocks,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.72,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom top',
            toggleActions: 'restart reset restart reset',
            once: false,
            invalidateOnRefresh: true,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  // Secuencia breve al confirmar: pulso visual, entrada del invitado y actualización del contador
  useEffect(() => {
    if (!submittedSeal || reducedMotion) return;

    if (pulseRef.current) {
      gsap.fromTo(
        pulseRef.current,
        { scaleX: 0, transformOrigin: '0% 50%', opacity: 1 },
        { scaleX: 1, opacity: 0.55, duration: 0.6, ease: 'power2.out' },
      );
    }

    if (newestRowRef.current) {
      gsap.fromTo(
        newestRowRef.current,
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.45, delay: 0.25, ease: 'power2.out' },
      );
    }

    [confirmedCounterRef.current, responsesCounterRef.current].forEach((el) => {
      if (!el) return;
      gsap.fromTo(
        el,
        { scale: 1.12, opacity: 0.7 },
        { scale: 1, opacity: 1, duration: 0.45, delay: 0.28, ease: 'power2.out' },
      );
    });
  }, [submittedSeal, reducedMotion]);

  const handleConfirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submissionLockRef.current || submittedSeal) return;

    const cleanName = guestName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      setFormError('Escribe tu nombre completo para confirmar.');
      return;
    }

    submissionLockRef.current = true;
    setFormError(null);

    const confirmedCount = attending ? companions : 0;
    const newId = `demo-${Date.now()}`;

    const nextEntry: DemoRsvpEntry = {
      id: newId,
      name: cleanName,
      guests: confirmedCount,
      attending,
      justAdded: true,
    };

    setEntries((prev) => [nextEntry, ...prev.map((item) => ({ ...item, justAdded: false }))].slice(0, 5));
    setAddedResponses((prev) => prev + 1);
    if (attending) {
      setAddedGuests((prev) => prev + confirmedCount);
    } else {
      setAddedDeclined((prev) => prev + 1);
    }

    setSubmittedSeal({
      id: newId,
      name: cleanName,
      attending,
      guests: confirmedCount,
    });
    submissionLockRef.current = false;
  };

  const handleTryAnother = () => {
    setSubmittedSeal(null);
    setFormError(null);
    setGuestName('');
    setAttending(true);
    setCompanions(2);
  };

  const handleResetDemo = () => {
    setSubmittedSeal(null);
    setFormError(null);
    setGuestName('Sofía Villamizar');
    setAttending(true);
    setCompanions(2);
    setEntries([...INITIAL_DEMO_ENTRIES]);
    setAddedResponses(0);
    setAddedGuests(0);
    setAddedDeclined(0);
    setMobileShowFullList(false);
  };

  const latestEntry = entries[0];
  const hasDemoChanges = addedResponses > 0 || submittedSeal !== null;

  return (
    <section
      ref={sectionRef}
      id="experiencias-recorrido"
      className="scroll-mt-16 relative overflow-x-clip bg-[#FAF7F2] px-5 py-20 text-[#342D27] sm:px-9 sm:py-28"
    >
      <AureviaAmbient3D section="antes" reducedMotion={reducedMotion} />
      <div id="antes" className="relative z-10 mx-auto max-w-[1320px]">
        {/* Cabecera editorial del arco narrativo */}
        <div
          data-rsvp-reveal=""
          className="flex flex-col items-start justify-between gap-6 border-b border-[#342D27]/12 pb-9 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]">
              <span className="inline-flex min-h-[40px] items-center border-b border-[#B99A65] text-[#342D27]">
                01 · Antes
              </span>
              <span className="text-[#342D27]/35">/</span>
              <button
                type="button"
                onClick={() => navigateToCinematicScene('social')}
                className="inline-flex min-h-[40px] items-center text-[#342D27]/65 transition hover:text-[#342D27]"
              >
                02 · Durante
              </button>
              <span className="text-[#342D27]/35">/</span>
              <button
                type="button"
                onClick={() => navigateToCinematicScene('recuerdos')}
                className="inline-flex min-h-[40px] items-center text-[#342D27]/65 transition hover:text-[#342D27]"
              >
                03 · Después
              </button>
            </div>

            <AureviaTextReveal
              as="h2"
              reducedMotion={reducedMotion}
              className="mt-3 font-serif text-[clamp(2.25rem,4.8vw,4.2rem)] font-light leading-[1.02] tracking-[-0.02em] text-[#342D27]"
            >
              Tú invitas.{' '}
              <span className="italic text-[#876637]">
                Nosotros organizamos las respuestas.
              </span>
            </AureviaTextReveal>
          </div>

          <AureviaScrollFade
            reducedMotion={reducedMotion}
            className="max-w-md text-base leading-relaxed text-[#342D27]/82 sm:text-lg"
          >
            Tus invitados confirman desde su celular y tú puedes consultar quién asistirá desde tu
            espacio privado. Sin llamadas ni listas interminables de WhatsApp.
          </AureviaScrollFade>
        </div>

        {/* Composición editorial: Escritorio simultáneo (Invitado <-> Anfitrión) | Móvil progresivo */}
        <div className="relative mt-10 grid items-center gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-6">
          {/* ── COLUMNA INVITADO (Formulario elegante -> Sello V & A al confirmar) ── */}
          <div data-rsvp-reveal="" className="lg:col-span-5">
            <div className="mx-auto max-w-[420px] rounded-3xl border border-[#D9C8B3] bg-[#FFFDFA] p-5 shadow-[0_24px_60px_-32px_rgba(52,45,39,0.22)] sm:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-[#EDE2D2] pb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#876637]">
                <span>Vista del invitado</span>
                <span className="text-[#342D27]/60">Demostración</span>
              </div>

              {submittedSeal ? (
                <div
                  role="status"
                  className={`rsvp-result mt-5 rounded-2xl border border-[#D9C8B3] bg-[#FAF7F2] p-5 text-center sm:p-6 ${
                    submittedSeal.attending ? 'rsvp-confirmed' : 'rsvp-declined'
                  }`}
                >
                  {submittedSeal.attending && (
                    <div
                      aria-hidden="true"
                      className="rsvp-seal relative mx-auto mb-4 grid h-20 w-20 place-content-center gap-0.5 rounded-full border border-[#B99A65] bg-[#EDE2D2] font-serif text-[#68574A]"
                    >
                      <span className="text-base tracking-wide">V &amp; A</span>
                      <svg
                        viewBox="0 0 24 24"
                        className="mx-auto h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <path pathLength="1" d="m5 12 4 4L19 6" />
                      </svg>
                      <Sparkles className="rsvp-glint absolute -right-4 top-0 h-5 w-5 text-[#B99A65]" />
                    </div>
                  )}

                  <div className="rsvp-message">
                    <h3 className="font-serif text-2xl font-semibold text-[#342D27]">
                      {submittedSeal.attending
                        ? '¡Qué alegría contar contigo!'
                        : 'Gracias por hacérnoslo saber'}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#342D27]/80">
                      {submittedSeal.attending
                        ? 'Tu asistencia ha sido confirmada'
                        : 'Agradecemos tu respuesta y tu cariño en este día.'}
                    </p>
                    <p className="mt-2.5 text-sm font-semibold text-[#342D27]">
                      {submittedSeal.name}
                      {submittedSeal.attending &&
                        ` · ${submittedSeal.guests} ${
                          submittedSeal.guests === 1
                            ? 'persona confirmada'
                            : 'personas confirmadas'
                        }`}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-[#EDE2D2] pt-4">
                    <button
                      type="button"
                      onClick={handleTryAnother}
                      className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#B99A65] bg-[#EDE2D2]/70 px-4 text-xs font-semibold text-[#342D27] transition hover:bg-[#EDE2D2]"
                    >
                      Probar otra respuesta
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="inline-flex min-h-[42px] items-center gap-1.5 px-3 text-xs font-medium text-[#876637] underline underline-offset-4 hover:text-[#342D27]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reiniciar
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirm} noValidate className="mt-5 space-y-4">
                  <div className="text-center">
                    <CalendarCheck
                      aria-hidden="true"
                      className="mx-auto mb-1.5 h-5 w-5 text-[#876637]"
                    />
                    <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#876637]">
                      {honoreeName}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
                      ¿Nos acompañas?
                    </h3>
                  </div>

                  <div>
                    <label
                      htmlFor="demo-rsvp-guest-name"
                      className="block text-xs font-medium text-[#342D27]/80"
                    >
                      Nombre del invitado
                    </label>
                    <input
                      id="demo-rsvp-guest-name"
                      type="text"
                      value={guestName}
                      onChange={(e) => {
                        setGuestName(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="Escribe tu nombre completo"
                      maxLength={48}
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D9C8B3] bg-[#FFFDFA] px-3.5 font-serif text-lg text-[#342D27] placeholder:text-[#342D27]/40 focus:border-[#B99A65] focus:outline-none"
                    />
                  </div>

                  <div role="group" aria-label="¿Asistirás?" className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      aria-pressed={attending}
                      onClick={() => setAttending(true)}
                      className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                        attending
                          ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                          : 'border-[#D9C8B3] bg-[#FAF7F2] text-[#342D27]/75 hover:border-[#B99A65]'
                      }`}
                    >
                      <Heart
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 ${attending ? 'fill-[#876637] text-[#876637]' : ''}`}
                      />
                      <span>Sí, asistiré</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={!attending}
                      onClick={() => setAttending(false)}
                      className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 text-xs font-semibold transition ${
                        !attending
                          ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                          : 'border-[#D9C8B3] bg-[#FAF7F2] text-[#342D27]/75 hover:border-[#B99A65]'
                      }`}
                    >
                      <span>No podré asistir</span>
                    </button>
                  </div>

                  {attending && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EDE2D2] bg-[#FAF7F2] px-3.5 py-2.5">
                      <span className="text-xs font-medium text-[#342D27]">
                        Cantidad de personas
                      </span>
                      <div className="inline-flex gap-1.5">
                        {([1, 2, 3, 4] as const).map((n) => (
                          <button
                            key={n}
                            type="button"
                            aria-label={`${n} ${n === 1 ? 'persona' : 'personas'}`}
                            aria-pressed={companions === n}
                            onClick={() => setCompanions(n)}
                            className={`h-9 w-9 rounded-lg border text-xs font-semibold transition ${
                              companions === n
                                ? 'border-[#876637] bg-[#342D27] text-[#FAF7F2]'
                                : 'border-[#D9C8B3] bg-[#FFFDFA] text-[#342D27] hover:border-[#B99A65]'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-[#876637]">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#342D27] px-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:bg-[#876637]"
                  >
                    <span>Confirmar asistencia</span>
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* ── PUENTE CONECTOR EDITORIAL (Escritorio) ── */}
          <div className="relative hidden flex-col items-center justify-center lg:col-span-2 lg:flex">
            <div className="relative h-px w-full bg-[#342D27]/15">
              <div ref={pulseRef} className="absolute inset-0 bg-[#B99A65] opacity-45" />
            </div>
            <span className="mt-3 text-center text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#876637]">
              Así lo recibes tú
            </span>
          </div>

          {/* ── COLUMNA ANFITRIÓN: MI CELEBRACIÓN ── */}
          {/* En móvil aparece al confirmar en formato compacto; en escritorio convive en tiempo real */}
          <div
            ref={hostPanelRef}
            data-rsvp-reveal=""
            className={`lg:col-span-5 ${submittedSeal ? 'block' : 'hidden lg:block'}`}
          >
            <div className="rounded-3xl border border-[#D9C8B3] bg-[#EDE2D2]/55 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#876637]">
                    Tu espacio privado · Mi Celebración
                  </p>
                  <p className="mt-0.5 text-xs text-[#342D27]/70">
                    Vista demostrativa con datos ficticios
                  </p>
                </div>

                {hasDemoChanges && (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#B99A65]/55 bg-[#FFFDFA] px-3 text-[11px] font-semibold text-[#876637] transition hover:border-[#876637] hover:text-[#342D27]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reiniciar demostración</span>
                  </button>
                )}
              </div>

              {/* Contadores diferenciados: Personas confirmadas vs Respuestas recibidas vs No asisten */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#342D27]/12 py-4">
                <div>
                  <span
                    ref={confirmedCounterRef}
                    className="inline-block font-serif text-3xl font-normal text-[#342D27] sm:text-4xl"
                  >
                    {confirmedPeopleTotal}
                  </span>
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.12em] text-[#342D27]/75">
                    Personas confirmadas
                  </span>
                </div>
                <div>
                  <span
                    ref={responsesCounterRef}
                    className="inline-block font-serif text-3xl font-normal text-[#342D27] sm:text-4xl"
                  >
                    {responsesTotal}
                  </span>
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.12em] text-[#342D27]/75">
                    Respuestas recibidas
                  </span>
                </div>
                <div>
                  <span className="inline-block font-serif text-3xl font-normal text-[#342D27]/75 sm:text-4xl">
                    {declinedTotal}
                  </span>
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.12em] text-[#342D27]/75">
                    No asisten
                  </span>
                </div>
              </div>

              {/* En móvil: vista compacta inmediata de la nueva respuesta + botón para abrir resumen completo */}
              <div className="mt-4 lg:hidden">
                {latestEntry && (
                  <div className="rounded-2xl border border-[#B99A65] bg-[#FFFDFA] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#876637]">
                          Última respuesta recibida
                        </span>
                        <p className="truncate font-serif text-lg font-medium text-[#342D27]">
                          {latestEntry.name}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[10.5px] font-semibold ${
                          latestEntry.attending
                            ? 'bg-[#342D27] text-[#FAF7F2]'
                            : 'border border-[#342D27]/25 text-[#342D27]/75'
                        }`}
                      >
                        {latestEntry.attending
                          ? `${latestEntry.guests} ${
                              latestEntry.guests === 1 ? 'persona' : 'personas'
                            }`
                          : 'No asiste'}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setMobileShowFullList((prev) => !prev)}
                  className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#B99A65]/55 bg-[#FFFDFA]/85 px-4 text-xs font-semibold text-[#342D27] transition hover:bg-[#FFFDFA]"
                >
                  <span>
                    {mobileShowFullList ? 'Ocultar resumen completo' : 'Ver resumen completo'}
                  </span>
                  {mobileShowFullList ? (
                    <ChevronUp className="h-4 w-4 text-[#876637]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#876637]" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Lista de respuestas (siempre visible en escritorio, desplegable bajo demanda en móvil) */}
              <div
                className={`mt-4 divide-y divide-[#342D27]/10 ${
                  mobileShowFullList ? 'block' : 'hidden lg:block'
                }`}
              >
                {entries.map((entry, idx) => (
                  <div
                    key={entry.id}
                    ref={idx === 0 && entry.justAdded ? newestRowRef : undefined}
                    className={`flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 transition-colors ${
                      entry.justAdded ? 'bg-[#FFFDFA] ring-1 ring-[#B99A65]/70' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-serif text-lg font-medium text-[#342D27]">
                        {entry.name}
                      </p>
                      {entry.justAdded && (
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#876637]">
                          Recién recibida
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-[10.5px] font-semibold ${
                        entry.attending
                          ? 'bg-[#342D27] text-[#FAF7F2]'
                          : 'border border-[#342D27]/25 text-[#342D27]/75'
                      }`}
                    >
                      {entry.attending ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="h-3 w-3 text-[#D7BD91]" aria-hidden="true" />
                          {entry.guests} {entry.guests === 1 ? 'persona' : 'personas'}
                        </span>
                      ) : (
                        'No asiste'
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Única acción secundaria hacia la tarjeta insignia */}
        <div className="mt-8 flex justify-center lg:mt-10">
          <Link
            to={demoPortalHref}
            className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-[#876637]/60 pb-0.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#342D27] transition hover:border-[#342D27] hover:text-[#876637]"
          >
            <span>Ver confirmación en una invitación real</span>
            <ArrowUpRight className="h-4 w-4 text-[#876637]" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
});
