import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pearl: '#FFFDFA',
        ivory: {
          DEFAULT: '#FAF7F2',
          soft: '#FFFDFA',
          muted: '#EDE2D2',
        },
        sand: {
          DEFAULT: '#EDE2D2',
          deep: '#D9C8B3',
        },
        champagne: {
          DEFAULT: '#B99A65',
          light: '#EDE2D2',
          dark: '#876637',
        },
        hazelnut: {
          DEFAULT: '#68574A',
          ink: '#342D27',
          muted: '#716457',
          border: '#E5D8C5',
        },
        // Institucional Studio unificado a Avellana / Oro Satinado (sin verde oscuro dominante)
        emeraldDeep: {
          DEFAULT: '#68574A',
          soft: '#876637',
          dark: '#342D27',
        },
        graphite: {
          DEFAULT: '#342D27',
          muted: '#716457',
          light: '#9A8B7C',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Manrope"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 12px 32px -12px rgba(104, 87, 74, 0.12)',
        goldGlow: '0 10px 24px -10px rgba(185, 154, 101, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
