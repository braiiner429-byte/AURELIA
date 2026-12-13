import { lazy } from 'react';
import { usePlayMiniDemo, type PlayMiniDemoProps } from '@/features/public/aurevia-next/usePlayMiniDemo';
import '@/index.css';

const Trivia = lazy(() => import('@/features/play-v2/components/PlayV2TriviaGame').then(
  ({ PlayV2TriviaGame }) => ({ default: PlayV2TriviaGame }),
));
const Dilemma = lazy(() => import('@/features/play-v2/components/PlayV2DilemmaGame').then(
  ({ PlayV2DilemmaGame }) => ({ default: PlayV2DilemmaGame }),
));
const FourMoments = lazy(() => import('@/features/play-v2/components/PlayV2FourMomentsGame').then(
  ({ PlayV2FourMomentsGame }) => ({ default: PlayV2FourMomentsGame }),
));
const SecretMessage = lazy(() => import('@/features/play-v2/components/PlayV2SecretMessageGame').then(
  ({ PlayV2SecretMessageGame }) => ({ default: PlayV2SecretMessageGame }),
));

const photos = {
  protagonist: '/images/lite/portada-720.webp',
  my_people: '/images/lite/ceremonia-640.webp',
  new_connection: '/images/lite/primer-baile-640.webp',
  hora_loca: '/images/lite/fiesta-640.webp',
};

export default function LitePlayDemo(props: Omit<PlayMiniDemoProps, 'reducedMotion'>) {
  const demo = usePlayMiniDemo(props, photos);
  if (!demo) return null;

  return (
    <div className="lite-game-entry">
      {props.game === 'trivia' && <Trivia {...demo.trivia} />}
      {props.game === 'dilemma' && <Dilemma {...demo.dilemma} />}
      {props.game === 'four_moments' && <FourMoments {...demo.four_moments} />}
      {props.game === 'secret_message' && <SecretMessage {...demo.secret_message} />}
    </div>
  );
}
