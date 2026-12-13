import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { PLAY_V2_GAME_META, PLAY_V2_OFFICIAL_ORDER } from '@/features/play-v2/gameMeta';
import type { PlayV2GameKey } from '@/features/play-v2/types';

const LitePlayDemo = lazy(() => import('./LitePlayDemo'));

export function LiteGames() {
  const [game, setGame] = useState<PlayV2GameKey | null>(null);
  const [round, setRound] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const lastGame = useRef<PlayV2GameKey | null>(null);

  useEffect(() => {
    if (game) {
      title.current?.focus();
    } else if (lastGame.current) {
      picker.current?.querySelector<HTMLButtonElement>(`[data-lite-game="${lastGame.current}"]`)?.focus();
      lastGame.current = null;
    }
  }, [game, round]);

  const reset = () => setRound((current) => current + 1);
  const close = () => setGame(null);

  return game ? (
    <section className="lite-game-panel" aria-labelledby="lite-active-game">
      <div className="lite-game-toolbar">
        <h3 ref={title} tabIndex={-1} id="lite-active-game">{PLAY_V2_GAME_META[game].title}</h3>
        <div className="lite-game-controls">
          <button type="button" className="lite-button lite-button-outline" onClick={close}>Volver</button>
          <button type="button" className="lite-button lite-button-outline" onClick={reset}>Reiniciar</button>
        </div>
      </div>
      <Suspense fallback={<p className="lite-game-status" role="status">Cargando juego…</p>}>
        <LitePlayDemo key={`${game}-${round}`} game={game} onClose={close} onReset={reset} />
      </Suspense>
    </section>
  ) : (
    <div className="lite-game-picker" ref={picker} role="group" aria-label="Elige un minijuego">
      {PLAY_V2_OFFICIAL_ORDER.map((key) => (
        <button
          key={key}
          className="lite-game-choice"
          type="button"
          data-lite-game={key}
          onClick={() => {
            lastGame.current = key;
            setGame(key);
          }}
        >
          <span>{PLAY_V2_GAME_META[key].title}</span>
          <span className="lite-game-verb">Jugar aquí</span>
        </button>
      ))}
    </div>
  );
}
