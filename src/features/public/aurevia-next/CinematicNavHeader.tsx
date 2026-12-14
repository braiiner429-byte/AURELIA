import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Menu, X, Zap } from 'lucide-react';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { navigateToCinematicScene } from './motionDesignSystem';

interface CinematicNavHeaderProps {
  reducedMotion: boolean;
  systemReducedMotion: boolean;
  onToggleMotion: () => void;
  whatsappUrl: string;
}

const GLOBAL_NAV_ITEMS = [
  { id: 'celebraciones', label: 'Celebraciones' },
  { id: 'experiencias-recorrido', label: 'Experiencias' },
  { id: 'planes', label: 'Planes' },
] as const;

export function scrollToScene(id: string) {
  navigateToCinematicScene(id);
}

/**
 * NAVEGACIÓN GLOBAL MINIMALISTA — CINEMATIC EDITORIAL LUXURY
 * Celebraciones · Experiencias · Planes · Contratar
 * Conserva superficie oscura sólida `#080808/95` tras superar el hero para garantizar
 * legibilidad impecable tanto sobre escenas oscuras como sobre escenas claras (`#FAF7F2`).
 */
export const CinematicNavHeader = memo(function CinematicNavHeader({
  reducedMotion,
  systemReducedMotion,
  onToggleMotion,
  whatsappUrl,
}: CinematicNavHeaderProps) {
  const [pastHero, setPastHero] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  function closeMenu() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }

  useEffect(() => {
    if (menuOpen) closeButtonRef.current?.focus();
  }, [menuOpen]);

  useEffect(() => {
    const initialSwitch = document.getElementById('aurevia-mode-initial');
    if (initialSwitch) {
      const restoreFocus = document.activeElement === initialSwitch;
      initialSwitch.hidden = true;
      if (restoreFocus) document.querySelector<HTMLAnchorElement>('[data-aurevia-mode-switch]')?.focus();
    }
    const onScroll = () => {
      setPastHero(window.scrollY > window.innerHeight * 0.35);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          pastHero
            ? 'border-b border-[#B99A65]/25 bg-[#080808]/95 py-3 shadow-[0_18px_45px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md'
            : 'bg-gradient-to-b from-[#080808]/85 via-[#080808]/40 to-transparent py-4 sm:py-5'
        }`}
      >
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-2 px-3 sm:px-9">
          <button
            type="button"
            onClick={() => navigateToCinematicScene('inicio')}
            aria-label="AUREVIA Inicio"
            className="min-h-[40px] shrink-0 text-left max-[360px]:scale-90 max-[360px]:origin-left"
          >
            <AureviaEmblemAnimated tone="light" size="nav" />
          </button>

          <nav
            aria-label="Navegación principal de Aurevia"
            className="hidden items-center gap-7 lg:flex"
          >
            {GLOBAL_NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToCinematicScene(item.id)}
                className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#EDE2D2]/85 transition hover:text-[#D7BD91]"
              >
                {item.label}
              </button>
            ))}
            <Link to={SIGNATURE_DEMO.invitation} className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#EDE2D2]/85 transition hover:text-[#D7BD91]">
              Invitación demo
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <a
                href="/lite"
                data-aurevia-experience="lite"
                data-aurevia-mode-switch=""
                className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap border border-[#B99A65]/55 bg-[#141210]/80 px-2 text-xs font-semibold text-[#FAF7F2] transition hover:border-[#D7BD91] sm:gap-1.5 sm:px-3"
              >
                <Zap size={14} className="text-[#D7BD91]" aria-hidden="true" />
                Modo ligero
              </a>
              <div className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs">
                <span data-lite-hint="slow" className="border border-[#B99A65]/55 bg-[#141210] px-2 py-1 text-[#FAF7F2]">Sugerido para tu conexión</span>
                <span data-lite-hint="saved" className="border border-[#B99A65]/55 bg-[#141210] px-2 py-1 text-[#FAF7F2]">Tu modo preferido</span>
              </div>
            </div>
            {!systemReducedMotion && <button
              type="button"
              onClick={onToggleMotion}
              aria-pressed={reducedMotion}
              title={reducedMotion ? 'Reactivar movimiento cinematográfico' : 'Reducir animaciones'}
              className="hidden items-center gap-1.5 border border-[#EDE2D2]/20 bg-[#141210]/80 px-3 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#EDE2D2]/80 transition hover:border-[#B99A65]/65 hover:text-[#FAF7F2] xl:inline-flex"
            >
              <Eye className="h-3.5 w-3.5 text-[#B99A65]" />
              <span>{reducedMotion ? 'Movimiento pausado' : 'Movimiento'}</span>
            </button>}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-[40px] items-center border border-[#B99A65] bg-[#B99A65] px-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#080808] transition duration-300 hover:border-[#D7BD91] hover:bg-[#D7BD91] sm:inline-flex"
            >
              Contratar
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
              aria-controls="aurevia-mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center border border-[#EDE2D2]/25 bg-[#141210]/90 text-[#FAF7F2] lg:hidden"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="aurevia-mobile-menu"
        role="dialog"
        aria-modal={menuOpen || undefined}
        aria-label="Navegación de Aurevia"
        aria-hidden={!menuOpen}
        onKeyDown={(event) => {
          if (event.key === 'Escape') closeMenu();
          if (event.key !== 'Tab') return;
          const items = event.currentTarget.querySelectorAll<HTMLElement>('button, a[href]');
          const first = items[0];
          const last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        className={`fixed inset-0 z-50 flex flex-col gap-5 overflow-y-auto overscroll-contain bg-[#080808] px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-[#FAF7F2] transition-all duration-500 lg:hidden ${
          menuOpen ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0'
        }`}
      >
        <div className="flex items-center justify-between">
          <AureviaEmblemAnimated tone="light" size="nav" />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeMenu}
            aria-label="Cerrar menú"
            className="inline-flex h-10 w-10 items-center justify-center border border-[#EDE2D2]/25 text-[#FAF7F2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Menú móvil de escenas" className="my-auto flex flex-col gap-3.5">
          {GLOBAL_NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigateToCinematicScene(item.id, true);
              }}
              className="flex items-baseline gap-4 border-b border-[#EDE2D2]/15 pb-3 text-left"
            >
              <span className="font-serif text-2xl font-light tracking-[0.06em] text-[#FAF7F2] uppercase">
                {item.label}
              </span>
            </button>
          ))}

          <Link
            to={SIGNATURE_DEMO.invitation}
            onClick={() => setMenuOpen(false)}
            className="flex items-baseline gap-4 border-b border-[#EDE2D2]/15 pb-3 text-left"
          >
            <span className="font-serif text-xl font-light tracking-[0.06em] text-[#EDE2D2]/90 uppercase">
              Invitación demo
            </span>
          </Link>

          <Link
            to="/admin/login"
            onClick={() => setMenuOpen(false)}
            className="flex items-baseline gap-4 border-b border-[#EDE2D2]/15 pb-3 text-left"
          >
            <span className="font-serif text-xl font-light tracking-[0.06em] text-[#EDE2D2]/85 uppercase">
              Mi Celebración
            </span>
          </Link>
        </nav>

        <div className="space-y-3">
          {!systemReducedMotion && <button
            type="button"
            onClick={() => {
              onToggleMotion();
              closeMenu();
            }}
            className="inline-flex items-center gap-2 text-xs tracking-[0.18em] text-[#D7BD91] uppercase"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{reducedMotion ? 'Reactivar movimiento' : 'Reducir animaciones'}</span>
          </button>}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] w-full items-center justify-center bg-[#B99A65] text-xs font-semibold tracking-[0.2em] text-[#080808] uppercase"
          >
            Contratar por WhatsApp
          </a>
        </div>
      </div>
    </>
  );
});
