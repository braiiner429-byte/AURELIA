import { memo, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Menu, X, Zap } from 'lucide-react';
import gsap from 'gsap';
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

type GlobalNavSectionId = (typeof GLOBAL_NAV_ITEMS)[number]['id'];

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
  const [activeSection, setActiveSection] = useState<GlobalNavSectionId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const magneticZoneRef = useRef<HTMLDivElement>(null);
  const magneticBtnRef = useRef<HTMLAnchorElement>(null);

  const isMotionReduced = reducedMotion || systemReducedMotion;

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

    const computeScrollState = () => {
      setPastHero(window.scrollY > window.innerHeight * 0.35);

      const probeY = Math.min(window.innerHeight * 0.38, 300);
      let current: GlobalNavSectionId | null = null;
      for (const item of GLOBAL_NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > 96) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    computeScrollState();
    window.addEventListener('scroll', computeScrollState, { passive: true });
    window.addEventListener('resize', computeScrollState, { passive: true });
    return () => {
      window.removeEventListener('scroll', computeScrollState);
      window.removeEventListener('resize', computeScrollState);
    };
  }, []);

  // Limpiar transformaciones magnéticas si se activa movimiento reducido o al desmontar
  useEffect(() => {
    const btn = magneticBtnRef.current;
    if (!btn) return;
    if (isMotionReduced) {
      gsap.killTweensOf(btn);
      gsap.set(btn, { x: 0, y: 0 });
    }
    return () => {
      gsap.killTweensOf(btn);
    };
  }, [isMotionReduced]);

  const handleMagneticMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (isMotionReduced || event.pointerType !== 'mouse') return;
      const zone = magneticZoneRef.current;
      const btn = magneticBtnRef.current;
      if (!zone || !btn) return;

      const rect = zone.getBoundingClientRect();
      const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const clampedX = Math.max(-1, Math.min(1, relX));
      const clampedY = Math.max(-1, Math.min(1, relY));

      gsap.to(btn, {
        x: clampedX * 7,
        y: clampedY * 4.5,
        duration: 0.32,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    [isMotionReduced],
  );

  const handleMagneticLeave = useCallback(() => {
    const btn = magneticBtnRef.current;
    if (!btn) return;
    if (isMotionReduced) {
      gsap.set(btn, { x: 0, y: 0 });
      return;
    }
    gsap.to(btn, {
      x: 0,
      y: 0,
      duration: 0.72,
      ease: 'elastic.out(1, 0.52)',
      overwrite: 'auto',
    });
  }, [isMotionReduced]);

  return (
    <>
      <header
        data-nav-reduced-motion={isMotionReduced ? 'true' : 'false'}
        className={`aurevia-header fixed inset-x-0 top-0 z-40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          pastHero
            ? 'border-b border-[#B99A65]/25 bg-[#080808]/95 py-3 shadow-[0_18px_45px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md'
            : 'bg-gradient-to-b from-[#080808]/85 via-[#080808]/40 to-transparent py-4 sm:py-5'
        }`}
      >
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-2 px-3 sm:px-9">
          <button
            type="button"
            onClick={() => {
              setActiveSection(null);
              navigateToCinematicScene('inicio');
            }}
            aria-label="AUREVIA Inicio"
            className="aurevia-nav-logo-trigger min-h-[40px] shrink-0 text-left focus-visible:outline-none max-[360px]:scale-90 max-[360px]:origin-left"
          >
            <AureviaEmblemAnimated tone="light" size="nav" interactiveGoldHover />
          </button>

          <nav
            aria-label="Navegación principal de Aurevia"
            className="hidden items-center gap-7 lg:flex"
          >
            {GLOBAL_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    navigateToCinematicScene(item.id);
                  }}
                  data-active={isActive ? 'true' : 'false'}
                  aria-current={isActive ? 'location' : undefined}
                  className="aurevia-nav-item py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#EDE2D2]/85 focus-visible:outline-none"
                >
                  {item.label}
                </button>
              );
            })}
            <Link
              to={SIGNATURE_DEMO.invitation}
              data-active="false"
              className="aurevia-nav-item py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#EDE2D2]/85 focus-visible:outline-none"
            >
              Invitación demo
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <a
                href="/lite"
                data-aurevia-experience="lite"
                data-aurevia-mode-switch=""
                className="aurevia-nav-control aurevia-nav-lite inline-flex min-h-11 items-center gap-1 whitespace-nowrap border border-[#B99A65]/55 bg-[#141210]/80 px-2 text-xs font-semibold text-[#FAF7F2] sm:gap-1.5 sm:px-3"
              >
                <Zap size={14} className="aurevia-nav-lite-icon text-[#D7BD91]" aria-hidden="true" />
                <span>Modo ligero</span>
              </a>
              <div className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs">
                <span data-lite-hint="slow" className="border border-[#B99A65]/55 bg-[#141210] px-2 py-1 text-[#FAF7F2]">Sugerido para tu conexión</span>
                <span data-lite-hint="saved" className="border border-[#B99A65]/55 bg-[#141210] px-2 py-1 text-[#FAF7F2]">Tu modo preferido</span>
              </div>
            </div>
            {!systemReducedMotion && (
              <button
                type="button"
                onClick={onToggleMotion}
                aria-pressed={reducedMotion}
                data-motion-state={reducedMotion ? 'paused' : 'active'}
                title={reducedMotion ? 'Reactivar movimiento cinematográfico' : 'Reducir animaciones'}
                className={`aurevia-nav-control aurevia-nav-motion hidden items-center gap-1.5 border px-3 py-2 text-[10px] font-medium uppercase tracking-[0.18em] xl:inline-flex ${
                  reducedMotion
                    ? 'border-[#D9B66F]/65 bg-[#1B1711]/90 text-[#E7C986]'
                    : 'border-[#EDE2D2]/22 bg-[#141210]/80 text-[#EDE2D2]/85'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`aurevia-nav-motion-dot h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                    reducedMotion
                      ? 'border border-[#D9B66F]/85 bg-transparent'
                      : 'bg-[#D9B66F] shadow-[0_0_8px_rgba(217,182,111,0.75)]'
                  }`}
                />
                <Eye
                  className={`aurevia-nav-motion-icon h-3.5 w-3.5 ${
                    reducedMotion ? 'text-[#D9B66F]/75' : 'text-[#D9B66F]'
                  }`}
                  aria-hidden="true"
                />
                <span>{reducedMotion ? 'Movimiento pausado' : 'Movimiento'}</span>
              </button>
            )}

            <div
              ref={magneticZoneRef}
              onPointerMove={handleMagneticMove}
              onPointerLeave={handleMagneticLeave}
              className="hidden sm:inline-flex sm:items-center"
            >
              <a
                ref={magneticBtnRef}
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="aurevia-nav-cta inline-flex min-h-[40px] items-center border border-[#B99A65] bg-[#B99A65] px-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#080808]"
              >
                <span className="relative z-10">Contratar</span>
              </a>
            </div>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
              aria-controls="aurevia-mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center border border-[#EDE2D2]/25 bg-[#141210]/90 text-[#FAF7F2] transition-colors duration-300 hover:border-[#D9B66F]/65 active:scale-95 lg:hidden"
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
