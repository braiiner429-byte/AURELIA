import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Calendar, Heart } from 'lucide-react';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { InvitationConfig } from '@/types/template.types';

gsap.registerPlugin(ScrollTrigger);

interface MarbleEditorialCoverProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
}

function resolveUrl(path: string | null | undefined, signedUrls: Record<string, string>): string | undefined {
  if (!path) return undefined;
  if (signedUrls[path]) return signedUrls[path];
  if (path.startsWith('/') || path.startsWith('http://') || path.startsWith('https://')) return path;
  return undefined;
}

function parseHonoreePair(honorees: string): [string, string] {
  const parts = honorees
    .split(/\s*(?:&|y|·|\+)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts[1]];
  return [honorees || 'Valeria', 'Alejandro'];
}

function buildMonthGrid(isoDate: string | null | undefined) {
  const fallback = new Date(2027, 5, 27); // 27 junio 2027
  const parsed = isoDate ? new Date(`${isoDate}T12:00:00`) : fallback;
  const date = Number.isNaN(parsed.getTime()) ? fallback : parsed;
  const year = date.getFullYear();
  const month = date.getMonth();
  const targetDay = date.getDate();

  const monthName = date.toLocaleDateString('es-CO', { month: 'long' });
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Lunes = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return {
    year,
    monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
    targetDay,
    cells,
  };
}

/**
 * MarbleEditorialCover — Portada fotográfica inclinada + presentación + calendario visual.
 * Reinterpreta la composición diagonal de dos fotografías con marcos metálicos finos,
 * parallax suave y ornamentos botánicos minimalistas propios de Aurevia.
 */
export function MarbleEditorialCover({ config, signedUrls }: MarbleEditorialCoverProps) {
  const { reducedMotion } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const photoTopRef = useRef<HTMLDivElement | null>(null);
  const photoBottomRef = useRef<HTMLDivElement | null>(null);

  const accent = config.theme.accentColor || '#B89146';
  const primary = config.theme.primaryColor || '#362D24';
  const surface = config.theme.surfaceColor || '#FFFDFA';
  const fontHeading = config.theme.fontHeading || 'Cormorant Garamond';

  const [firstName, secondName] = useMemo(
    () => parseHonoreePair(config.honorees || 'Valeria & Alejandro'),
    [config.honorees],
  );

  const primaryPhoto =
    resolveUrl(config.heroPhotoPath, signedUrls) ?? '/images/editorial/demo-wedding-cover.webp';
  const secondaryCandidate = config.galleryPhotos
    ?.map((g) => resolveUrl(g.storagePath, signedUrls))
    .find((u) => u && u !== primaryPhoto);
  const secondaryPhoto = secondaryCandidate ?? '/images/editorial/wedding-moment-2.webp';

  const calendar = useMemo(() => buildMonthGrid(config.eventDate), [config.eventDate]);

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-marble-reveal]',
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.12, duration: 0.85, ease: 'power3.out' },
      );

      if (photoTopRef.current && photoBottomRef.current) {
        gsap.to(photoTopRef.current, {
          y: -18,
          rotate: -5.5,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
        gsap.to(photoBottomRef.current, {
          y: 16,
          rotate: 5.5,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      }
    }, rootRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={rootRef}
      className="relative overflow-hidden px-5 pb-10 pt-10 text-center sm:px-8 sm:pt-14"
    >
      {/* Ornamento botánico minimalista SVG propio en borde superior */}
      <svg
        viewBox="0 0 180 28"
        className="mx-auto mb-4 h-6 w-40 opacity-80"
        aria-hidden="true"
      >
        <path
          d="M 10 14 L 74 14 M 106 14 L 170 14"
          stroke={accent}
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <path
          d="M 90 4 C 95 10, 95 18, 90 24 C 85 18, 85 10, 90 4 Z"
          fill="none"
          stroke={accent}
          strokeWidth="1.1"
        />
      </svg>

      {/* Eyebrow editorial */}
      <p
        data-marble-reveal=""
        className="text-[11px] font-semibold uppercase tracking-[0.34em]"
        style={{ color: accent }}
      >
        {config.title || 'Nuestra Boda'}
      </p>

      {/* Composición diagonal de dos fotografías inclinadas con marcos metálicos */}
      <div className="relative mx-auto mt-8 max-w-[420px] sm:max-w-[500px]">
        {/* Fila superior: foto inclinada a la izquierda + nombre 1 */}
        <div className="flex items-center justify-between gap-4">
          <div
            ref={photoTopRef}
            data-marble-reveal=""
            className="group relative w-[58%] -rotate-[3.8deg] overflow-hidden border-[1.5px] p-1.5 shadow-[0_24px_48px_-18px_rgba(0,0,0,0.3)] transition-transform duration-500 hover:rotate-0"
            style={{ borderColor: accent, backgroundColor: surface }}
          >
            <div className="aspect-[3/4] overflow-hidden">
              <img
                src={primaryPhoto}
                alt={firstName}
                className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
              />
            </div>
          </div>

          <div data-marble-reveal="" className="w-[38%] text-left">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.26em] opacity-75"
              style={{ color: accent }}
            >
              Protagonista
            </p>
            <p
              className="mt-1 font-serif text-3xl font-light leading-tight sm:text-4xl"
              style={{ color: primary, fontFamily: `"${fontHeading}", Georgia, serif` }}
            >
              {firstName}
            </p>
            <span
              className="mt-2 block h-px w-10"
              style={{ backgroundColor: `${accent}88` }}
            />
          </div>
        </div>

        {/* Fila inferior superpuesta: nombre 2 + foto inclinada a la derecha */}
        <div className="-mt-10 flex items-center justify-between gap-4 sm:-mt-14">
          <div data-marble-reveal="" className="w-[38%] pt-8 text-right">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.26em] opacity-75"
              style={{ color: accent }}
            >
              Protagonista
            </p>
            <p
              className="mt-1 font-serif text-3xl font-light leading-tight sm:text-4xl"
              style={{ color: primary, fontFamily: `"${fontHeading}", Georgia, serif` }}
            >
              {secondName}
            </p>
            <span
              className="ml-auto mt-2 block h-px w-10"
              style={{ backgroundColor: `${accent}88` }}
            />
          </div>

          <div
            ref={photoBottomRef}
            data-marble-reveal=""
            className="group relative w-[58%] rotate-[3.8deg] overflow-hidden border-[1.5px] p-1.5 shadow-[0_24px_48px_-18px_rgba(0,0,0,0.3)] transition-transform duration-500 hover:rotate-0"
            style={{ borderColor: accent, backgroundColor: surface }}
          >
            <div className="aspect-[3/4] overflow-hidden">
              <img
                src={secondaryPhoto}
                alt={secondName}
                className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Firma monumental de los protagonistas + Fecha destacada */}
      <div data-marble-reveal="" className="mx-auto mt-10 max-w-md">
        <h1
          className="font-serif text-[clamp(2.5rem,8vw,4.2rem)] font-light leading-[1.04] tracking-tight"
          style={{ color: primary, fontFamily: `"${fontHeading}", Georgia, serif` }}
        >
          {firstName}{' '}
          <span className="italic" style={{ color: accent }}>
            &amp;
          </span>{' '}
          {secondName}
        </h1>
        {config.subtitle && (
          <p className="mt-3 text-sm leading-relaxed opacity-80 sm:text-base">{config.subtitle}</p>
        )}

        {/* Bloque de fecha estilo editorial */}
        <div
          className="mx-auto mt-6 inline-flex items-center gap-4 border-y px-6 py-2.5"
          style={{ borderColor: `${accent}55` }}
        >
          <span
            className="font-serif text-4xl font-light leading-none"
            style={{ color: accent, fontFamily: `"${fontHeading}", Georgia, serif` }}
          >
            {calendar.targetDay}
          </span>
          <span className="h-7 w-px" style={{ backgroundColor: `${accent}45` }} />
          <div className="text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.24em]" style={{ color: primary }}>
              {calendar.monthName}
            </p>
            <p className="text-[11px] tracking-[0.2em] opacity-75">{calendar.year}</p>
          </div>
        </div>
      </div>

      {/* Calendario visual minimalista translúcido sobre el mármol */}
      <div
        data-marble-reveal=""
        className="mx-auto mt-8 max-w-xs rounded-2xl border p-4 backdrop-blur-sm sm:max-w-sm sm:p-5"
        style={{
          borderColor: `${accent}45`,
          backgroundColor: `${surface}B8`,
        }}
      >
        <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.2em]">
          <span className="inline-flex items-center gap-1.5" style={{ color: accent }}>
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {calendar.monthName} {calendar.year}
          </span>
          <span className="text-[10px] opacity-70">{config.monogram || 'AUREVIA'}</span>
        </div>

        <div className="grid grid-cols-7 gap-1 text-[10px] font-semibold uppercase opacity-65">
          {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'].map((d) => (
            <span key={d} className="py-1 text-center">
              {d}
            </span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1 text-xs">
          {calendar.cells.map((day, idx) => {
            if (day === null) return <span key={`empty-${idx}`} />;
            const isEventDay = day === calendar.targetDay;
            return (
              <div
                key={day}
                className="relative flex h-8 items-center justify-center font-medium"
                style={{ color: isEventDay ? '#FFFDFA' : primary }}
              >
                {isEventDay ? (
                  <span
                    className="relative inline-flex h-8 w-8 items-center justify-center rounded-full shadow-md"
                    style={{ backgroundColor: accent }}
                  >
                    <Heart
                      className="pointer-events-none absolute -right-1 -top-1 h-3 w-3 fill-current"
                      style={{ color: primary }}
                      aria-hidden="true"
                    />
                    {day}
                  </span>
                ) : (
                  day
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
