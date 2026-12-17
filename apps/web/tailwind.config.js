/** @type {import('tailwindcss').Config} */

module.exports = {
  presets: [require('@visit-zimbabwe/config/tailwind-preset')],
  // The redesign is a light, editorial canvas. `class` is retained so legacy
  // components that still carry `dark:` utilities stay inert unless a dark
  // surface explicitly opts in.
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      backgroundImage: {
        'hero-pattern': "url('/images/topography.svg')",
        'hero-bg': "url('/images/tours/White-water-rafting.jpg')",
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
