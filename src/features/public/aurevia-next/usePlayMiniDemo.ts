import { useEffect, useRef } from 'react';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { usePlayV2LocalSession } from '@/features/play-v2/usePlayV2LocalSession';
import type { PlayV2Config, PlayV2GameKey, PlayV2MissionKey } from '@/features/play-v2/types';
import { getMediaById } from './media/celebrationMediaLibrary';

const { event } = SIGNATURE_DEMO;
const weddingPlay = event.config.playV2!;

export const COMMERCIAL_DEMO_CONFIG: PlayV2Config = {
  ...weddingPlay,
  soundEffectsEnabled: false,
  trivia: {
    ...weddingPlay.trivia,
    questionSeconds: 30,
    finalQuestionSeconds: 30,
    questions: [
      {
        id: 'comm-trivia-valeria-alejandro',
        prompt: '¿Dónde comenzó la historia de Valeria y Alejandro?',
        options: [
          'En un café de Cartagena',
          'Durante un concierto en Bogotá',
          'En el matrimonio de unos amigos',
          'En un viaje a Medellín',
        ],
        correctIndex: 0,
        correctConfirmed: true,
      },
    ],
  },
  dilemma: {
    ...weddingPlay.dilemma,
    roundSeconds: 25,
    items: [
      {
        id: 'comm-dilemma-escapada',
        prompt: 'Para su escapada soñada, ¿qué eligieron Valeria y Alejandro?',
        optionALabel: 'Playa al atardecer',
        optionAPhotoUrl: '/images/editorial/demo-wedding-cover.webp',
        optionBLabel: 'Refugio en la montaña',
        optionBPhotoUrl: '/images/editorial/wedding-moment-2.webp',
        officialIndex: 0,
        officialConfirmed: true,
        explanation:
          'Eligieron despertar frente al mar para brindar sin prisa después de su gran noche.',
      },
    ],
  },
  fourMoments: {
    ...weddingPlay.fourMoments,
    hasHoraLoca: true,
    missions: [
      {
        key: 'protagonist',
        title: '1. La llegada',
        description: 'El primer retrato al llegar a la celebración.',
        iconKey: 'crown',
        lockedUntilHoraLoca: false,
      },
      {
        key: 'my_people',
        title: '2. El brindis',
        description: 'Copas arriba compartiendo con tu mesa.',
        iconKey: 'sparkles',
        lockedUntilHoraLoca: false,
      },
      {
        key: 'new_connection',
        title: '3. El baile',
        description: 'La pista encendida en el momento más emotivo.',
        iconKey: 'heart',
        lockedUntilHoraLoca: false,
      },
      {
        key: 'hora_loca',
        title: '4. La hora loca',
        description: 'Energía colectiva, luces y alegría total.',
        iconKey: 'party',
        lockedUntilHoraLoca: false,
      },
    ],
  },
  secretMessage: {
    ...weddingPlay.secretMessage,
    phrase: 'Gracias por celebrar con nosotros',
    scrambledTokens: [
      { id: 'comm-tok-1', word: 'celebrar' },
      { id: 'comm-tok-2', word: 'Gracias' },
      { id: 'comm-tok-3', word: 'nosotros' },
      { id: 'comm-tok-4', word: 'por' },
      { id: 'comm-tok-5', word: 'con' },
    ],
    signature: 'Con todo nuestro cariño, Valeria & Alejandro',
    durationSeconds: 60,
    soundEnabled: false,
  },
};

const theme = {
  ...resolvePlayV2Theme(event.config, COMMERCIAL_DEMO_CONFIG, 'romantic_ivory'),
  heroImageUrl: event.coverPhotoUrl,
};

export const PLAY_SAMPLE_PHOTOS: Record<PlayV2MissionKey, string> = {
  protagonist:
    getMediaById('wed-cover-editorial')?.src ?? '/images/editorial/demo-wedding-cover.jpg',
  my_people:
    getMediaById('wed-moment-1')?.src ?? '/images/editorial/wedding-moment-1.jpg',
  new_connection:
    getMediaById('wed-moment-2')?.src ?? '/images/editorial/wedding-moment-2.jpg',
  hora_loca:
    getMediaById('shared-hero-celebration')?.src ?? '/images/editorial/hero-celebration.jpg',
};
const samplePhotos = PLAY_SAMPLE_PHOTOS;

export interface PlayMiniDemoProps {
  game: PlayV2GameKey;
  reducedMotion: boolean;
  onClose: () => void;
  onReset: () => void;
  onSelectOtherGame?: () => void;
  onExplorePlanCelebra?: () => void;
}

export function usePlayMiniDemo(
  {
    game,
    onClose,
    onReset,
    reducedMotion = false,
    onSelectOtherGame,
  }: Omit<PlayMiniDemoProps, 'reducedMotion'> & { reducedMotion?: boolean },
  demoSamplePhotos = samplePhotos,
) {
  const initialized = useRef(false);
  const session = usePlayV2LocalSession({
    slug: 'signature-home-demo',
    eventTitle: event.headline,
    honorees: event.coupleOrHonoree,
    eventDateLabel: event.dateLabel,
    config: COMMERCIAL_DEMO_CONFIG,
    inMemory: true,
    pausedPolling: true,
  });
  const { myParticipant, registerParticipant, resetSingleGameInLab } = session;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    registerParticipant('Invitado de demostración');
    resetSingleGameInLab(game);
  }, [game, registerParticipant, resetSingleGameInLab]);

  if (!myParticipant) return null;
  const { id } = myParticipant;
  const shared = {
    config: COMMERCIAL_DEMO_CONFIG,
    state: session.state,
    participant: myParticipant,
    theme,
  };
  const switchOrBack = onSelectOtherGame ?? onClose;
  const hideInnerFooter = Boolean(onSelectOtherGame);
  const navigation = { onBackToHub: switchOrBack, onResetGame: onReset };

  const isCompleted =
    game === 'trivia'
      ? session.state.triviaCursor.phase === 'reveal' ||
        session.state.triviaCursor.phase === 'finished' ||
        myParticipant.triviaAnswers.length > 0
      : game === 'dilemma'
        ? session.state.dilemmaCursor.phase === 'reveal' ||
          session.state.dilemmaCursor.phase === 'finished' ||
          myParticipant.dilemmaVotes.length > 0
        : game === 'four_moments'
          ? COMMERCIAL_DEMO_CONFIG.fourMoments.missions.every(
              (m) => myParticipant.moments[m.key]?.validationStatus === 'approved',
            )
          : session.state.secretMessagePhase === 'revealed' ||
            Boolean(myParticipant.secretMessageAttempt?.isSolved);

  return {
    isCompleted,
    trivia: {
      ...shared,
      onSubmitAnswer: (question: string, answer: 0 | 1 | 2 | 3) =>
        session.submitTriviaAnswer(id, question, answer),
      demoControls: {
        ...navigation,
        hasNext: false,
        onNextQuestion: onReset,
        onAfterAnswer: () => session.setTriviaStep(0, 'reveal'),
        commercialQuickDemo: true,
        visibleOptionsCount: 3 as const,
        instantSubmitOnSelect: true,
        hideFooterControls: hideInnerFooter,
        reducedMotion,
      },
    },
    dilemma: {
      ...shared,
      onSubmitVote: (question: string, option: 0 | 1) =>
        session.submitDilemmaVote(id, question, option),
      demoControls: {
        ...navigation,
        hasNext: false,
        onNextDilemma: onReset,
        simulatedResults: true,
        commercialQuickDemo: true,
        instantVoteOnSelect: true,
        hideFooterControls: hideInnerFooter,
        demoSeedVotes: [7, 4] as [number, number],
        onAfterVote: () => {
          session.setDilemmaStep(0, 'reveal');
        },
      },
    },
    four_moments: {
      ...shared,
      slug: 'signature-home-demo',
      demoSamplePhotos,
      sampleOnly: true,
      commercialQuickDemo: true,
      onUploadMissionPhoto: (mission: PlayV2MissionKey, url: string, frame: string) =>
        session.submitMomentPhoto(id, mission, url, frame, true),
    },
    secret_message: {
      ...shared,
      onSubmitAttempt: (words: string[]) => session.submitSecretMessageAttempt(id, words),
      demoControls: {
        ...navigation,
        targetPhraseWords: COMMERCIAL_DEMO_CONFIG.secretMessage.phrase.split(' '),
        onRevealEnvelope: () => session.setSecretMessagePhase('revealed'),
        commercialQuickDemo: true,
        autoVerifyOnComplete: true,
        hideFooterControls: hideInnerFooter,
      },
    },
  };
}
