export interface PlayTestQuestion {
  prompt: string;
  options: string[];
  correct: number;
}

export const PLAY_TEST_TRIVIA: PlayTestQuestion[];
export const PLAY_TEST_DILEMMAS: PlayTestQuestion[];
export const PLAY_TEST_SECRET_PHRASE: string;
export const PLAY_PHOTO_CHALLENGES: string[];
