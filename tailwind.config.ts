import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#FAF8F3',
          soft: '#FDFCF9',
          muted: '#EDE5D8',
        },
        sand: {
          DEFAULT: '#EDE5D8',
          deep: '#DFD4C2',
        },
        champagne: {
          DEFAULT: '#B99A61',
          light: '#EFE7D6',
          dark: '#826735',
        },
        emeraldDeep: {
          DEFAULT: '#193B32',
          soft: '#235044',
          dark: '#0F251F',
        },
        graphite: {
          DEFAULT: '#202320',
          muted: '#585E58',
          light: '#868C86',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Manrope"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 8px 28px rgba(25, 59, 50, 0.06)',
        goldGlow: '0 6px 20px rgba(185, 154, 97, 0.16)',
      },
    },
  },
  plugins: [],
};

export default config;
