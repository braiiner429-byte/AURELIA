import type { InvitationConfig } from '@/types/template.types';

export type MarblePaletteId =
  | 'marble_champagne'
  | 'marble_emerald'
  | 'marble_rose'
  | 'marble_midnight'
  | 'marble_obsidian'
  | 'marble_lavender';

export interface MarblePaletteSpec {
  id: MarblePaletteId;
  label: string;
  swatch: string;
  theme: Pick<
    InvitationConfig['theme'],
    | 'backgroundColor'
    | 'surfaceColor'
    | 'primaryColor'
    | 'secondaryColor'
    | 'accentColor'
    | 'textColor'
  >;
}

export const MARBLE_PALETTES: readonly MarblePaletteSpec[] = [
  {
    id: 'marble_champagne',
    label: 'Marble Champagne',
    swatch: 'linear-gradient(135deg, #FBF8F1 0%, #EFE6D5 55%, #C5A059 100%)',
    theme: {
      backgroundColor: '#FAF6EE',
      surfaceColor: '#FFFDFA',
      primaryColor: '#362D24',
      secondaryColor: '#E5D3B3',
      accentColor: '#B89146',
      textColor: '#362D24',
    },
  },
  {
    id: 'marble_emerald',
    label: 'Marble Emerald',
    swatch: 'linear-gradient(135deg, #102620 0%, #193A30 55%, #D9B778 100%)',
    theme: {
      backgroundColor: '#0F241E',
      surfaceColor: '#163129',
      primaryColor: '#F5ECDC',
      secondaryColor: '#C8AE7D',
      accentColor: '#D9B778',
      textColor: '#F5ECDC',
    },
  },
  {
    id: 'marble_rose',
    label: 'Marble Rose',
    swatch: 'linear-gradient(135deg, #FBF4F4 0%, #F0DDE0 55%, #B87B87 100%)',
    theme: {
      backgroundColor: '#FAF2F3',
      surfaceColor: '#FFFDFD',
      primaryColor: '#4A2C34',
      secondaryColor: '#E8CDD2',
      accentColor: '#B47683',
      textColor: '#4A2C34',
    },
  },
  {
    id: 'marble_midnight',
    label: 'Marble Midnight',
    swatch: 'linear-gradient(135deg, #101A28 0%, #1B2C42 55%, #C6D4E4 100%)',
    theme: {
      backgroundColor: '#0F1926',
      surfaceColor: '#172538',
      primaryColor: '#F2F6FA',
      secondaryColor: '#9CB2C9',
      accentColor: '#C4D3E3',
      textColor: '#F2F6FA',
    },
  },
  {
    id: 'marble_obsidian',
    label: 'Marble Obsidian',
    swatch: 'linear-gradient(135deg, #121110 0%, #24201C 55%, #D7B879 100%)',
    theme: {
      backgroundColor: '#11100F',
      surfaceColor: '#1B1917',
      primaryColor: '#FAF5EC',
      secondaryColor: '#C8B088',
      accentColor: '#D7B879',
      textColor: '#FAF5EC',
    },
  },
  {
    id: 'marble_lavender',
    label: 'Marble Lavender',
    swatch: 'linear-gradient(135deg, #F7F4FA 0%, #E7DFF0 55%, #8D75A8 100%)',
    theme: {
      backgroundColor: '#F6F3FA',
      surfaceColor: '#FEFDFF',
      primaryColor: '#372B47',
      secondaryColor: '#DDD2EC',
      accentColor: '#8B72A6',
      textColor: '#372B47',
    },
  },
];
