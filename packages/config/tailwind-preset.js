// Shared design tokens for the Visit Zimbabwe apps.
//
// Keep the semantic tokens here so the public site and the admin can never
// drift; app-specific content paths, plugins and images live in each app's
// tailwind.config.js.

const defaultTheme = require('tailwindcss/defaultTheme');

module.exports = {
  theme: {
    extend: {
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
        line: {
          DEFAULT: '#e9e6e0',
          soft: '#ebe8e1',
          control: '#e3dfd7',
          strong: '#dcd8d0',
        },
        field: '#8f8a80',

        // Supporting surfaces and feedback tokens used by the admin app.
        surface: {
          muted: '#f3f1eb',
          raised: '#fbfaf8',
          hover: '#f5f3ee',
          soft: '#f1efe9',
          'soft-hover': '#e8e5dd',
          'white-hover': '#f4f2ed',
          media: '#efede6',
          pressed: '#eeeae2',
        },
        warning: {
          DEFAULT: '#8a4b12',
          soft: '#fdf3e7',
        },
        danger: {
          DEFAULT: '#8f2d1e',
          hover: '#7a2619',
          soft: '#fdf0ed',
          panel: '#fdf5f3',
          border: '#f0d6d1',
          'border-strong': '#e3bdb5',
        },

        // Legacy pre-redesign scales. Retained so older public components keep
        // working; new admin work must not use them.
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
};
