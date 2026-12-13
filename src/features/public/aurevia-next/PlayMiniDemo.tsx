import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RotateCcw, Sparkles } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  PlayV2DilemmaGame,
  PlayV2FourMomentsGame,
  PlayV2SecretMessageGame,
  PlayV2TriviaGame,
} from '@/features/play-v2/components/PlayV2GameViews';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { appendReturnTo } from '@/lib/demoReturnNavigation';
import { usePlayMiniDemo, type PlayMiniDemoProps } from './usePlayMiniDemo';

export default function PlayMiniDemo(props: PlayMiniDemoProps) {
  const { game, reducedMotion, onReset, onSelectOtherGame, onExplorePlanCelebra, onClose } = props;
  const scene = useRef<HTMLDivElement>(null);
  const demo = usePlayMiniDemo(props);
  const ready = Boolean(demo);

  useGSAP(
    () => {
      if (!reducedMotion && scene.current) {
        gsap.from(scene.current, { opacity: 0, y: 12, duration: 0.36, ease: 'power2.out' });
      }
    },
    { scope: scene, dependencies: [game, ready, reducedMotion], revertOnUpdate: true },
  );

  if (!demo) return null;

  return (
    <div ref={scene} className="mx-auto max-w-2xl space-y-5">
      {game === 'trivia' && <PlayV2TriviaGame {...demo.trivia} />}
      {game === 'dilemma' && <PlayV2DilemmaGame {...demo.dilemma} />}
      {game === 'four_moments' && <PlayV2FourMomentsGame {...demo.four_moments} />}
      {game === 'secret_message' && <PlayV2SecretMessageGame {...demo.secret_message} />}

      {/* Conversión comercial discreta: aparece únicamente al completar el juego */}
      {demo.isCompleted && (
        <aside
          aria-label="Incluido en el Plan Celebra"
          className="play-reveal rounded-[24px] border border-[#DFCFAE] bg-gradient-to-br from-[#FFFDFA] via-[#FAF7F2] to-[#EDE2D2]/70 p-5 text-[#342D27] shadow-[0_14px_36px_rgba(33,28,24,0.08)] sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#876637]">
                <Sparkles className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                <span>Aurevia Play · Experiencia en vivo</span>
              </p>
              <h4 className="mt-1.5 font-serif text-2xl leading-snug text-[#211C18] sm:text-[1.65rem]">
                Imagina esta experiencia con tus propios invitados.
              </h4>
              <p className="mt-1 text-sm font-medium text-[#68574A]">
                Disponible en el <strong className="text-[#342D27]">Plan Celebra — $130.000 COP</strong>.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {onSelectOtherGame ? (
              <button
                type="button"
                onClick={onSelectOtherGame}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#342D27] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#FFFDFA] transition hover:bg-[#211C18]"
              >
                Probar otro juego
              </button>
            ) : null}

            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#342D27] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/55"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#876637]" aria-hidden="true" />
              Repetir
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E6D9C7] pt-3.5 text-xs font-semibold text-[#876637]">
            {onExplorePlanCelebra ? (
              <button
                type="button"
                onClick={onExplorePlanCelebra}
                className="inline-flex min-h-[36px] items-center gap-1 underline decoration-[#B99A65]/70 underline-offset-4 transition hover:text-[#211C18]"
              >
                Conocer Plan Celebra
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <a
                href="#planes"
                onClick={onClose}
                className="inline-flex min-h-[36px] items-center gap-1 underline decoration-[#B99A65]/70 underline-offset-4 transition hover:text-[#211C18]"
              >
                Conocer Plan Celebra
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            <Link
              to={appendReturnTo(SIGNATURE_DEMO.play, '/#play')}
              className="inline-flex min-h-[36px] items-center gap-1 underline decoration-[#B99A65]/70 underline-offset-4 transition hover:text-[#211C18]"
            >
              Vivir la experiencia completa
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      )}
    </div>
  );
}
