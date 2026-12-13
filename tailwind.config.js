/** @type {import('tailwindcss').Config} */

const defaultTheme = require('tailwindcss/defaultTheme');
const colors = require('tailwindcss/colors');
module.exports = {
  // The redesign is a light, editorial canvas. `class` is retained so legacy
  // components that still carry `dark:` utilities stay inert unless a dark
  // surface explicitly opts in.
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    // For the best performance and to avoid false positives,
    // be as specific as possible with your content configuration.
  ],
  theme: {
    extend: {
      backgroundImage: {
        'hero-pattern': "url('/images/topography.svg')",
        'hero-bg': "url('/images/tours/White-water-rafting.jpg')",
      },

      blur: { xs: '1px' },
      fontFamily: {
        sans: ['Instrument Sans', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        ink: {
          DEFAULT: '#151515',
          soft: '#454545',
          muted: '#707070',
        },
        paper: {
          DEFAULT: '#ffffff',
          warm: '#f7f6f2',
          sand: '#eee8dc',
        },
        accent: {
          DEFAULT: '#0e7a44',
          dark: '#0a5c34',
          soft: '#e9f3ec',
        },
        line: '#e9e6e0',

        primary: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
        secondary: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },

        gray: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#eeeeee',
          300: '#e0e0e0',
          400: '#bdbdbd',
          500: '#9e9e9e',
          600: '#757575',
          700: '#616161',
          800: '#424242',
          900: '#212121',
          950: '#030712',
        },

        green: {
          50: '#e8f5e9',
          100: '#c8e6c9',
          200: '#a5d6a7',
          300: '#81c784',
          400: '#66bb6a',
          500: '#4caf50',
          600: '#43a047',
          700: '#388e3c',
          800: '#2e7d32',
          900: '#1b5e20',
          'accent-100': '#b9f6ca',
          'accent-200': '#69f0ae',
          'accent-400': '#00e676',
          'accent-700': '#00c853',
        },

        yellow: {
          50: '#fffde7',
          100: '#fff9c4',
          200: '#fff59d',
          300: '#fff176',
          400: '#ffee58',
          500: '#ffeb3b',
          600: '#fdd835',
          700: '#fbc02d',
          800: '#f9a825',
          900: '#f57f17',
          'accent-100': '#ffff8d',
          'accent-200': '#ffff00',
          'accent-400': '#ffea00',
          'accent-700': '#ffd600',
        },

        glass: ' rgba(249, 250, 253, 0.6)',
        dark: '#121212',
      },
      spacing: {
        7: '1.75rem',
        9: '2.25rem',
        28: '7rem',
        80: '20rem',
        96: '24rem',
      },
      height: {
        '1/2': '50%',
      },
      scale: {
        30: '.3',
      },
      boxShadow: {
        outline: '0 0 0 3px rgba(21, 21, 21, 0.18)',
        soft: '0 18px 50px -24px rgba(21, 21, 21, 0.28)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      aspectRatio: {
        'w-3': 3,
        'h-4': 4,
      },
    },
  },

  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
    require('@tailwindcss/aspect-ratio'),
    require('tailwindcss-elevation'),
    require('preline/plugin'),
  ],
};
