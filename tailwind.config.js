/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: '#F5EEDC', deep: '#E9DDC3' },
        ink: { DEFAULT: '#1D2840', soft: '#5B6579' },
        shu: { DEFAULT: '#D8412F', deep: '#B23121' },
        ai: '#23629E',
        matsu: '#2E8B62',
      },
      fontFamily: {
        display: ['"Dela Gothic One"', '"Zen Maru Gothic"', 'sans-serif'],
        sans: ['"Zen Maru Gothic"', '"Hiragino Maru Gothic ProN"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        stamp: {
          '0%': { transform: 'scale(1.9) rotate(4deg)', opacity: '0' },
          '55%': { transform: 'scale(0.94) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(0deg)', opacity: '1' },
        },
        beat: {
          '0%': { transform: 'scale(1.25)' },
          '100%': { transform: 'scale(1)' },
        },
        rise: {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        stamp: 'stamp 0.45s cubic-bezier(0.2, 0.9, 0.3, 1) both',
        beat: 'beat 0.25s ease-out',
        rise: 'rise 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
