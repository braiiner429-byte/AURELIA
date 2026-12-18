import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';

interface EditorialQuickbarProps {
  scrollDirection: 'up' | 'down';
  isScrolled: boolean;
  reducedMotion: boolean;
  onToggleMotion: () => void;
  onReplayIntro?: () => void;
  whatsappUrl: string;
}

const NAV_ITEMS = [
  { num: '01', label: 'Experiencias', to: '/experiencias' },
  { num: '02', label: 'Demostraciones', to: '/demo' },
  { num: '03', label: 'Planes', to: '/experiencias#planes' },
  { num: '04', label: 'Mi Celebración', to: '/admin/login' },
] as const;

/**
 * Barra superior editorial inteligente:
 * Se oculta suavemente al descender y reaparece al instante al ascender.
 * En móvil despliega un menú numerado a pantalla completa con numerales en serif cursiva.
 */
export function EditorialQuickbar({
  scrollDirection,
  isScrolled,
  reducedMotion,
  onToggleMotion,
  onReplayIntro,
  whatsappUrl,
}: EditorialQuickbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const hiddenByScroll = scrollDirection === 'down' && !menuOpen;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          hiddenByScroll ? '-translate-y-[125%]' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 sm:px-9">
          <Link
            to="/"
            aria-label="AUREVIA Inicio"
            className={`rounded-full px-3.5 py-2 transition-colors duration-300 ${
              isScrolled
                ? 'bg-[#F8F4EC]/88 shadow-[0_10px_30px_-18px_rgba(38,31,26,0.28)] backdrop-blur-md'
                : 'bg-[#F8F4EC]/65 backdrop-blur-sm'
            }`}
          >
            <AureviaEmblemAnimated tone="dark" size="nav" />
          </Link>

          {/* Navegación escritorio con intercambio vertical en hover */}
          <nav
            aria-label="Navegación principal"
            className={`hidden items-center gap-7 rounded-full px-6 py-2.5 transition-all duration-300 lg:flex ${
              isScrolled
                ? 'border border-[#DFD2BE]/80 bg-[#F8F4EC]/90 shadow-[0_12px_34px_-20px_rgba(38,31,26,0.25)] backdrop-blur-md'
                : 'bg-[#F8F4EC]/65 backdrop-blur-sm'
            }`}
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group relative inline-flex items-baseline gap-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#261F1A]"
              >
                <span className="font-serif text-xs italic text-[#9A7842]">{item.num}</span>
                <span className="relative inline-block h-[1.2em] overflow-hidden">
                  <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                    {item.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 translate-y-full text-[#9A7842] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0"
                  >
                    {item.label}
                  </span>
                </span>
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                aria-label="Repetir escena de apertura"
                className="inline-flex rounded-full border border-[#DFD2BE] bg-[#F8F4EC]/90 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#68574A] backdrop-blur-sm transition hover:border-[#C5A46D] hover:text-[#261F1A]"
              >
                Repetir apertura
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMotion}
              className="hidden rounded-full border border-[#DFD2BE] bg-[#F8F4EC]/85 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#68574A] backdrop-blur-sm transition hover:border-[#C5A46D] hover:text-[#261F1A] xl:inline-block"
            >
              {reducedMotion ? 'Movimiento reducido' : 'Movimiento activo'}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full border border-[#261F1A] bg-[#261F1A] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FAF6EE] transition duration-300 hover:border-[#9A7842] hover:bg-[#9A7842] sm:inline-flex"
            >
              Cotizar
            </a>

            {/* Disparador minimalista de 2 líneas para móvil */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir navegación"
              className="inline-flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-full border border-[#DFD2BE] bg-[#F8F4EC]/90 text-[#261F1A] backdrop-blur-md lg:hidden"
            >
              <span className="h-[1.5px] w-4 bg-current" />
              <span className="h-[1.5px] w-4 bg-current" />
            </button>
          </div>
        </div>
      </header>

      {/* Menú móvil editorial a pantalla completa */}
      <div
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-50 flex flex-col justify-between bg-[#1C1714] px-6 py-7 text-[#FAF6EE] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
          menuOpen ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0'
        }`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 82% 18%, rgba(197,164,109,0.22) 0%, transparent 55%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <AureviaEmblemAnimated tone="light" size="nav" />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Cerrar navegación"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF6EE] text-[#1C1714]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="relative z-10 my-auto flex flex-col gap-5">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className="flex items-baseline gap-4 border-b border-[#FAF6EE]/10 pb-4"
            >
              <span className="font-serif text-lg italic text-[#C5A46D]">{item.num}</span>
              <span className="font-display text-2xl font-medium uppercase tracking-[0.14em] text-[#FAF6EE]">
                {item.label}
              </span>
            </Link>
          ))}
        </nav>

        <div className="relative z-10 flex flex-col gap-3">
          {onReplayIntro && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onReplayIntro();
              }}
              className="text-left text-xs uppercase tracking-[0.2em] text-[#FAF6EE]"
            >
              Repetir escena de apertura
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onToggleMotion();
              setMenuOpen(false);
            }}
            className="text-left text-xs uppercase tracking-[0.2em] text-[#D8C3A0]"
          >
            Preferencia visual: {reducedMotion ? 'Movimiento reducido' : 'Movimiento completo'}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#C5A46D] px-6 text-xs font-bold uppercase tracking-[0.22em] text-[#1C1714]"
          >
            Cotizar celebración
          </a>
        </div>
      </div>
    </>
  );
}
