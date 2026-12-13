import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Volume2, VolumeX } from 'lucide-react';
import { MotionPreferencesProvider, useMotionPreferences, useViewportVisibility } from '@/components/cinematic/MotionContext';
import { SIGNATURE_DEMO_LINKS } from '@/features/demo/signatureDemoLinks';
import { audioManager } from '@/lib/audioManager';
import { formatSafeEventDate } from '@/lib/eventDate.mjs';
import { LivingFrame, PetalLayer } from './MotionStageLayers';
import { motionCover, romanticMotionPreset } from './motionPreset';
import type { createMotionAtmosphere } from './cinematicMotion';
import './invitationMotion.css';

const InvitationDetails = lazy(() => import('./MotionInvitationDetails'));
const portraitSizes = '(max-width: 480px) 84vw, 462px';
const portraitSrc = '/images/lite/portada-720.webp';
const portraitSet = '/images/lite/portada-400.webp 400w, /images/lite/portada-720.webp 720w, /images/lite/portada-1080.webp 1080w';
const date = formatSafeEventDate(motionCover.date, { dateStyle: 'long' }, 'es-CO', motionCover.timezone);
const [firstName, secondName] = motionCover.honorees;
type Phase = 'sealed' | 'opening' | 'open';

function MotionInvitation() {
  const [lite, setLite] = useState(() => new URLSearchParams(location.search).get('movimiento') === 'ligero');
  const [phase, setPhase] = useState<Phase>(() => lite ? 'open' : 'sealed');
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState('');
  const { reducedMotion } = useMotionPreferences();
  const { ref: stage, isVisible } = useViewportVisibility<HTMLElement>({ threshold: 0.08, rootMargin: '0px' });
  const heading = useRef<HTMLHeadingElement>(null);
  const atmosphere = useRef<ReturnType<typeof createMotionAtmosphere>>();
  const stageVisible = useRef(isVisible);
  const interacted = useRef(false);
  const still = lite || reducedMotion;
  const finishOpen = useCallback(() => setPhase('open'), []);

  useEffect(() => {
    const unsubscribe = audioManager.subscribe((state) => {
      setIsPlaying(state.src === SIGNATURE_DEMO_LINKS.audio && state.isPlaying);
    });
    return () => {
      unsubscribe();
      audioManager.stopImmediate();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'opening') return;
    if (still || !romanticMotionPreset.opening.enabled) {
      finishOpen();
      return;
    }
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import('./cinematicMotion').then(({ openMotionInvitation }) => {
      if (!cancelled && stage.current) {
        dispose = openMotionInvitation(stage.current, romanticMotionPreset, finishOpen);
      }
    }).catch(() => {
      if (!cancelled) finishOpen();
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [finishOpen, phase, stage, still]);

  useEffect(() => {
    if (phase === 'open' && interacted.current) heading.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    stageVisible.current = isVisible;
    atmosphere.current?.setVisible(isVisible);
  }, [isVisible]);

  useEffect(() => {
    if (phase !== 'open' || still) return;
    let cancelled = false;
    void import('./cinematicMotion').then(({ createMotionAtmosphere }) => {
      if (cancelled || !stage.current) return;
      atmosphere.current = createMotionAtmosphere(stage.current, romanticMotionPreset);
      atmosphere.current.setVisible(stageVisible.current);
    }).catch(() => {
      // La invitación sigue siendo legible si el navegador no carga los efectos.
    });
    return () => {
      cancelled = true;
      atmosphere.current?.dispose();
      atmosphere.current = undefined;
    };
  }, [phase, stage, still]);

  function playMusic() {
    setAudioError('');
    void audioManager.play(SIGNATURE_DEMO_LINKS.audio, { volume: 0.28, loop: true }).then((playing) => {
      if (!playing) setAudioError('No se pudo iniciar la música. Puedes intentarlo otra vez.');
    });
  }

  function openInvitation(withAudio: boolean) {
    if (phase !== 'sealed') return;
    interacted.current = true;
    if (withAudio) playMusic();
    setPhase(still ? 'open' : 'opening');
  }

  function changeMode() {
    const url = new URL(location.href);
    if (lite) {
      url.searchParams.delete('movimiento');
    } else {
      url.searchParams.set('movimiento', 'ligero');
      interacted.current = true;
      finishOpen();
    }
    history.replaceState(history.state, '', url);
    setLite(!lite);
  }

  return (
    <main className="motion-invite" data-motion-mode={still ? 'ligero' : 'cinematografico'}>
      <section ref={stage} className="motion-stage" data-motion-phase={phase} aria-label="Portada de Valeria y Alejandro">
        <div data-motion-layer="fondo" className="motion-background" aria-hidden="true">
          {!still && romanticMotionPreset.depth.enabled && (
            <img data-depth-background="" src={portraitSrc} srcSet={portraitSet} sizes={portraitSizes} width="720" height="540" alt="" decoding="async" />
          )}
        </div>
        <div data-motion-layer="ambiente" className="motion-atmosphere" aria-hidden="true" />

        {!still && phase === 'open' && romanticMotionPreset.petals.enabled && <PetalLayer petals={romanticMotionPreset.petals} plane="back" />}

        <div className="motion-portrait" data-motion-layer="fotografia" data-depth-portrait="">
          <div className="motion-portrait-opening" data-portrait-enter="">
            <img
              src={portraitSrc} srcSet={portraitSet} sizes={portraitSizes} width="720" height="540"
              alt="Valeria y Alejandro bajo un arco de piedra rodeado de flores"
              fetchPriority="high" decoding="async"
            />
          </div>
        </div>

        <div className="motion-copy" data-motion-layer="textos" aria-hidden={phase !== 'open'}>
          <p className="motion-label" data-reveal-copy="">Nuestra boda</p>
          <h1 ref={heading} tabIndex={-1} data-motion-name="">
            <span>{firstName}</span>{' '}<em>&amp;</em>{' '}<span>{secondName}</span>
          </h1>
          <p className="motion-date" data-reveal-copy="">{date}</p>
        </div>

        {romanticMotionPreset.liveFrame.enabled && <LivingFrame />}
        {!still && phase === 'open' && romanticMotionPreset.petals.enabled && <PetalLayer petals={romanticMotionPreset.petals} plane="front" />}

        <header className="motion-header">
          <span className="motion-wordmark">AUREVIA</span>
          <button type="button" className="motion-control" onClick={changeMode}>
            {lite ? 'Versión completa' : 'Versión ligera'}
          </button>
        </header>

        {phase !== 'open' && (
          <div className="motion-opening">
            <div className="motion-curtain motion-curtain-top" data-curtain="top" aria-hidden="true" />
            <div className="motion-curtain motion-curtain-bottom" data-curtain="bottom" aria-hidden="true" />
            <div className="motion-seal-area" data-seal="">
              <p className="motion-label">Invitación de demostración</p>
              <button
                type="button" className="motion-seal-button" aria-label="Abrir invitación"
                disabled={phase === 'opening'} onClick={() => openInvitation(false)}
              >
                <span aria-hidden="true">{motionCover.monogram}</span>
              </button>
              <p className="motion-seal-instruction">Toca el sello para abrir</p>
              <button
                type="button" className="motion-open-music"
                disabled={phase === 'opening'} onClick={() => openInvitation(true)}
              >
                <Volume2 size={16} aria-hidden="true" /> Abrir con música
              </button>
            </div>
          </div>
        )}

        {phase === 'open' && (
          <div className="motion-stage-actions">
            <a href="#detalles-motion">Ver los detalles</a>
            <button
              type="button" className="motion-control"
              aria-label={isPlaying ? 'Pausar música' : 'Reproducir música'}
              onClick={() => isPlaying ? audioManager.pause(false) : playMusic()}
            >
              {isPlaying ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
              <span>Música</span>
            </button>
          </div>
        )}
      </section>
      {audioError && <p role="status" className="motion-status">{audioError}</p>}
      {phase === 'open' && (
        <Suspense fallback={<p id="detalles-motion" role="status" className="motion-status">Cargando los detalles…</p>}>
          <InvitationDetails />
        </Suspense>
      )}
    </main>
  );
}

const root = document.getElementById('motion-invitation');
if (root) {
  createRoot(root).render(<MotionPreferencesProvider><MotionInvitation /></MotionPreferencesProvider>);
}
