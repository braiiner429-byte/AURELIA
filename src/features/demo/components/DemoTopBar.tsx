import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  Camera,
  ExternalLink,
  Gamepad2,
  MailOpen,
  MonitorPlay,
  QrCode,
} from 'lucide-react';

export interface DemoTopBarProps {
  returnHref: string;
  returnLabel?: string;
  returnDocumentNav?: boolean;
  celebrationName: string;
  planName?: string;
  signature?: boolean;
  activeView: 'invitation' | 'social' | 'play';
  onSelectView: (view: 'invitation' | 'social' | 'play') => void;
  showRsvp?: boolean;
  onOpenRsvp?: () => void;
  showSocial?: boolean;
  showPlay?: boolean;
  showBigScreen?: boolean;
  screenHref?: string;
  tableNumber?: number | null;
  onOpenQrPass?: () => void;
}

/**
 * Barra universal de demostraciones Aurevia.
 * Estética luminosa editorial (#FAF7F2 / #E5D8C8 / #292624 / #BC9860).
 * Muestra exclusivamente los servicios incluidos en el plan seleccionado.
 */
export function DemoTopBar({
  returnHref,
  returnLabel,
  returnDocumentNav = false,
  celebrationName,
  planName,
  signature = false,
  activeView,
  onSelectView,
  showRsvp = false,
  onOpenRsvp,
  showSocial = false,
  showPlay = false,
  showBigScreen = false,
  screenHref,
  tableNumber,
  onOpenQrPass,
}: DemoTopBarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-[#EDE2D2] bg-[#FFFDFA]/92 px-3.5 py-2.5 text-[#68574A] shadow-[0_10px_30px_-18px_rgba(104,87,74,0.18)] backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 sm:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {returnDocumentNav ? (
            <a
              href={returnHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#FAF7F2]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span>{returnLabel ?? (signature ? 'Volver a la experiencia' : 'Volver al catálogo')}</span>
            </a>
          ) : (
            <Link
              to={returnHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#FAF7F2]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span>{returnLabel ?? (signature ? 'Volver a la experiencia' : 'Volver al catálogo')}</span>
            </Link>
          )}

          <div className="min-w-0">
            {planName && (
              <p className="flex items-center gap-1.5 truncate text-[9px] font-bold uppercase tracking-[0.2em] text-[#8C6E3F]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B99A65]" aria-hidden="true" />
                {signature ? 'Aurevia Signature Demo' : 'Demostración'} · Plan {planName}
              </p>
            )}
            <p className="truncate font-serif text-sm font-semibold leading-tight text-[#4B3D33] sm:text-base">
              {celebrationName}
            </p>
          </div>
        </div>

        <nav
          aria-label="Servicios de la demostración"
          className="play-no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto sm:w-auto"
        >
          {/* En móvil evitamos duplicar navegación inferior cuando está en la invitación */}
          <button
            type="button"
            onClick={() => onSelectView('invitation')}
            className={`${
              activeView === 'invitation' ? 'hidden md:inline-flex' : 'inline-flex'
            } shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeView === 'invitation'
                ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#4B3D33] shadow-sm'
                : 'border border-[#D9C8B3] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
            }`}
          >
            <MailOpen className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
            <span>Invitación</span>
          </button>

          {showRsvp && onOpenRsvp && (
            <button
              type="button"
              onClick={onOpenRsvp}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] sm:min-h-0"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span className="hidden sm:inline">Confirmar asistencia</span>
              <span className="sm:hidden">Confirmar</span>
            </button>
          )}

          {showSocial && (
            <button
              type="button"
              onClick={() => onSelectView('social')}
              className={`${signature ? 'inline-flex min-h-11' : 'hidden md:inline-flex'} shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeView === 'social'
                  ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#4B3D33] shadow-sm'
                  : 'border border-[#D9C8B3] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
              }`}
            >
              <Camera className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span>Fotos y recuerdos</span>
            </button>
          )}

          {showPlay && (
            <button
              type="button"
              onClick={() => onSelectView('play')}
              className={`${signature ? 'inline-flex min-h-11' : 'hidden md:inline-flex'} shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeView === 'play'
                  ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#4B3D33] shadow-sm'
                  : 'border border-[#D9C8B3] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jugar</span>
            </button>
          )}

          {showBigScreen && screenHref && (
            <Link
              to={screenHref}
              aria-label="Ver proyección 16:9"
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#B99A65]/60 bg-[#EDE2D2]/85 px-3 py-1.5 text-xs font-semibold text-[#4B3D33] transition hover:bg-[#EDE2D2]"
            >
              <MonitorPlay className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span className="hidden sm:inline">Pantalla gigante</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </Link>
          )}

          {tableNumber && onOpenQrPass && activeView === 'invitation' && (
            <button
              type="button"
              onClick={onOpenQrPass}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B99A65]/45 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-semibold text-[#68574A]"
            >
              <QrCode className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span>Mesa {tableNumber}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
