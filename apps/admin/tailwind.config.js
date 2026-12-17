/** @type {import('tailwindcss').Config} */

module.exports = {
  presets: [require('@visit-zimbabwe/config/tailwind-preset')],
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    '../../packages/ui/**/*.{js,jsx}',
  ],
  plugins: [require('@tailwindcss/forms')],
};
