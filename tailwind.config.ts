import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#FAF7F2',
          soft: '#FCFBF8',
          muted: '#F2ECE1',
        },
        champagne: {
          DEFAULT: '#C5A059',
          light: '#EFE4CD',
          dark: '#9C7A38',
        },
        emeraldDeep: {
          DEFAULT: '#14261F',
          soft: '#1F3A30',
          dark: '#0C1713',
        },
        graphite: {
          DEFAULT: '#1F2421',
          muted: '#5C6660',
          light: '#8A948E',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Montserrat"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 12px 32px rgba(20, 38, 31, 0.08)',
        goldGlow: '0 8px 24px rgba(197, 160, 89, 0.22)',
      },
    },
  },
  plugins: [],
};

export default config;
