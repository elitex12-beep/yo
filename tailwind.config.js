/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        leaf: {
          50: '#f1f7f2', 100: '#dcebdf', 200: '#bbd7c1', 300: '#8fbb99', 400: '#5f9a6d',
          500: '#3f7d4f', 600: '#2f643d', 700: '#265032', 800: '#20402a', 900: '#1a3423', 950: '#0d1d13',
        },
        honey: {
          50: '#fdf8ec', 100: '#f9ecca', 200: '#f3d890', 300: '#ecbf56', 400: '#e6a82f',
          500: '#d88b1b', 600: '#bf6b14', 700: '#9f4e15', 800: '#813e18', 900: '#6a3417',
        },
        clay: {
          50: '#fcf4f1', 100: '#f8e5de', 200: '#f1cabc', 300: '#e6a48f', 400: '#d87861',
          500: '#c95a42', 600: '#b44535', 700: '#96372d', 800: '#7c302a', 900: '#672c27',
        },
        cream: { 50: '#fdfcf8', 100: '#f8f5ec', 200: '#efe9d8' },
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(24px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'scale-in': { '0%': { opacity: '0', transform: 'scale(.96)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        'slide-in': { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
        'ken-burns': { '0%': { transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        bump: { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.35)' } },
      },
      animation: {
        'fade-up': 'fade-up .8s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .3s ease-out both',
        'scale-in': 'scale-in .3s cubic-bezier(.2,.7,.2,1) both',
        'slide-in': 'slide-in .4s cubic-bezier(.2,.7,.2,1) both',
        'ken-burns': 'ken-burns 12s ease-out both',
        marquee: 'marquee 40s linear infinite',
        bump: 'bump .4s ease-out',
      },
    },
  },
  plugins: [],
};
