import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookHeart,
  Camera,
  ChevronRight,
  Heart,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';

export type SocialOnboardingTopicId =
  | 'social'
  | 'photos'
  | 'dedications'
  | 'forever';

interface OnboardingTopic {
  id: SocialOnboardingTopicId;
  chipLabel: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  targetTab?: 'inicio' | 'galeria' | 'camara' | 'mensajes';
  Icon: typeof Sparkles;
}

const ONBOARDING_TOPICS: readonly OnboardingTopic[] = [
  {
    id: 'social',
    chipLabel: 'Aurevia Social',
    badge: 'Red social privada',
    title: 'Aurevia Social',
    description:
      'Una red privada donde tus invitados comparten y conservan los recuerdos de tu celebración.',
    ctaLabel: 'Descubrir experiencia',
    targetTab: 'inicio',
    Icon: Lock,
  },
  {
    id: 'photos',
    chipLabel: 'Fotos y recuerdos',
    badge: 'Galería colectiva',
    title: 'Fotos y recuerdos',
    description:
      'Cada invitado aporta sus fotografías y videos para construir una galería colectiva.',
    ctaLabel: 'Ver galería demo',
    targetTab: 'galeria',
    Icon: Camera,
  },
  {
    id: 'dedications',
    chipLabel: 'Dedicatorias',
    badge: 'Mensajes y firmas',
    title: 'Dedicatorias',
    description:
      'Mensajes y buenos deseos que acompañan los recuerdos de tu celebración.',
    ctaLabel: 'Probar dedicatorias',
    targetTab: 'mensajes',
    Icon: BookHeart,
  },
  {
    id: 'forever',
    chipLabel: 'Tu celebración, siempre',
    badge: 'Recuerdo duradero',
    title: 'Tu celebración, siempre',
    description:
      'Todos los recuerdos reunidos en un espacio privado para revivirlos cuando quieras.',
    ctaLabel: 'Explorar demo social',
    targetTab: 'inicio',
    Icon: Heart,
  },
];

export interface AureviaSocialOnboardingPopupsProps {
  /** Whether the user is currently inside the invitation view or already in social view */
  context: 'invitation' | 'social';
  /** Triggered when user clicks the CTA inside a popup */
  onExploreSocial: (targetTab?: 'inicio' | 'galeria' | 'camara' | 'mensajes') => void;
}

/**
 * Compact, mobile-first explanatory popups for the Valeria & Alejandro demo.
 * Uses the refined Aurevia Social palette:
 * - Deep Emerald #193B32 (primary actions & ink)
 * - Warm Ivory #F7F1E5 (surfaces)
 * - Champagne #C5A568 (borders & accents)
 * - Soft Sage #E6EEE8 (active chips & secondary areas)
 * - Warm White #FFFFFF (popup cards)
 */
export function AureviaSocialOnboardingPopups({
  context,
  onExploreSocial,
}: AureviaSocialOnboardingPopupsProps) {
  const [activeId, setActiveId] = useState<SocialOnboardingTopicId | null>(null);
  const [dockExpanded, setDockExpanded] = useState(context === 'invitation');

  const activeTopic = activeId
    ? ONBOARDING_TOPICS.find((t) => t.id === activeId) ?? null
    : null;

  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId]);

  const handleNext = () => {
    if (!activeId) return;
    const idx = ONBOARDING_TOPICS.findIndex((t) => t.id === activeId);
    const next = ONBOARDING_TOPICS[(idx + 1) % ONBOARDING_TOPICS.length];
    setActiveId(next.id);
  };

  return (
    <>
      {/* Discreet trigger strip (never blocks invitation content) */}
      <div
        className={`fixed z-40 transition-all duration-300 ${
          context === 'invitation'
            ? 'bottom-4 left-1/2 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 sm:bottom-5'
            : 'bottom-20 right-3 sm:bottom-6 sm:right-5'
        }`}
      >
        {context === 'invitation' && dockExpanded ? (
          <div
            role="region"
            aria-label="Descubre Aurevia Social dentro de la invitación"
            className="rounded-2xl border border-[#C5A568]/45 bg-[#F7F1E5]/95 p-2 shadow-[0_18px_45px_-18px_rgba(25,59,50,0.38)] backdrop-blur-md"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 px-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#193B32]">
                <Sparkles className="h-3 w-3 text-[#C5A568]" aria-hidden="true" />
                Experiencia privada · Aurevia Social
              </span>
              <button
                type="button"
                onClick={() => setDockExpanded(false)}
                className="rounded-full p-1 text-[#193B32]/65 transition hover:bg-[#E6EEE8] hover:text-[#193B32]"
                aria-label="Minimizar barra de descubrimiento"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {ONBOARDING_TOPICS.map(({ id, chipLabel, Icon }) => {
                const isActive = activeId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveId(isActive ? null : id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 ${
                      isActive
                        ? 'border-[#C5A568] bg-[#193B32] text-[#FFFFFF] shadow-sm'
                        : 'border-[#C5A568]/40 bg-[#FFFFFF] text-[#193B32] hover:border-[#C5A568] hover:bg-[#E6EEE8]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${isActive ? 'text-[#C5A568]' : 'text-[#193B32]'}`}
                      aria-hidden="true"
                    />
                    <span>{chipLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (context === 'invitation') {
                setDockExpanded(true);
              } else {
                setActiveId('social');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A568]/70 bg-[#193B32] px-3 py-2 text-[11px] font-semibold text-[#FFFFFF] shadow-[0_14px_34px_-10px_rgba(25,59,50,0.55)] transition hover:bg-[#193B32]/92 active:scale-[0.98] sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs"
            aria-label="¿Cómo funciona Aurevia Social?"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#C5A568]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {context === 'invitation' ? 'Descubre Aurevia Social' : '¿Qué es Aurevia Social?'}
            </span>
            <span className="sm:hidden">
              {context === 'invitation' ? 'Aurevia Social' : 'Guía'}
            </span>
          </button>
        )}
      </div>

      {/* Compact animated explanatory popup */}
      {activeTopic && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#193B32]/25 p-4 backdrop-blur-[4px] transition-opacity duration-200 sm:items-center"
          onClick={() => setActiveId(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="aurevia-social-popup-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm animate-[aureviaPopupEnter_240ms_cubic-bezier(0.22,1,0.36,1)] rounded-[24px] border border-[#C5A568]/55 bg-[#FFFFFF] p-5 text-[#193B32] shadow-[0_28px_70px_-20px_rgba(25,59,50,0.45)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#C5A568]/45 bg-[#E6EEE8] text-[#193B32]">
                  <activeTopic.Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A568]">
                    {activeTopic.badge}
                  </span>
                  <h3
                    id="aurevia-social-popup-title"
                    className="font-serif text-xl font-semibold leading-tight text-[#193B32]"
                  >
                    {activeTopic.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="rounded-full p-1.5 text-[#193B32]/65 transition hover:bg-[#E6EEE8] hover:text-[#193B32]"
                aria-label="Cerrar ventana"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3.5 text-sm leading-relaxed text-[#193B32]/85">
              {activeTopic.description}
            </p>

            {/* Quick topic indicators */}
            <div className="mt-4 flex items-center gap-1.5" aria-label="Temas de Aurevia Social">
              {ONBOARDING_TOPICS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  aria-label={item.title}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    item.id === activeTopic.id
                      ? 'w-6 bg-[#193B32]'
                      : 'w-2 bg-[#C5A568]/40 hover:bg-[#C5A568]'
                  }`}
                />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F7F1E5] pt-3.5">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#C5A568]/40 bg-[#E6EEE8] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] transition hover:border-[#C5A568]"
              >
                <span>Siguiente</span>
                <ChevronRight className="h-3.5 w-3.5 text-[#C5A568]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const targetTab = activeTopic.targetTab;
                  setActiveId(null);
                  onExploreSocial(targetTab);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-1.5 text-xs font-bold text-[#FFFFFF] shadow-sm transition hover:bg-[#193B32]/90 active:scale-[0.98]"
              >
                <span>{activeTopic.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C5A568]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes aureviaPopupEnter {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes aureviaPopupEnter {
            from { opacity: 1; transform: none; }
            to { opacity: 1; transform: none; }
          }
        }
      `}</style>
    </>
  );
}
