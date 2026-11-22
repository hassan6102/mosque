/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Cairo', 'Tajawal', 'system-ui', 'sans-serif'] },
      colors: {
        green: { 50: '#eef5f1', 100: '#dcebe3', 200: '#b9d6c7', 600: '#237a59', 700: '#1b6a4e', 800: '#14513c', 900: '#0f3d2e', 950: '#0a2a20' },
        gold: { DEFAULT: '#b8923f', dark: '#8f6e27', light: '#e6d5a8', soft: '#f6efdc' },
        ivory: '#faf7ef',
        paper: '#fffdf8',
        ink: '#232826',
        mute: '#667069',
        line: '#e7e1d1',
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'none' } },
        pop: { from: { opacity: 0, transform: 'scale(.97)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: { rise: 'rise .6s ease-out both', pop: 'pop .18s ease-out both' },
    },
  },
  plugins: [],
};
