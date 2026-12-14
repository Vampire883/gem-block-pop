/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      keyframes: {
        popIn: {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '70%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        floatUp: {
          '0%': { transform: 'translateY(0px) scale(0.85)', opacity: '1' },
          '100%': { transform: 'translateY(-48px) scale(1.15)', opacity: '0' },
        },
        pulseGlow: {
          '0%, 100%': { transform: 'scale(1)', filter: 'brightness(1)' },
          '50%': { transform: 'scale(1.04)', filter: 'brightness(1.22)' },
        },
        boardShake: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '25%': { transform: 'translate(-3px, 2px)' },
          '50%': { transform: 'translate(3px, -2px)' },
          '75%': { transform: 'translate(-2px, -2px)' },
        },
      },
      animation: {
        popIn: 'popIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        floatUp: 'floatUp 0.9s ease-out forwards',
        pulseGlow: 'pulseGlow 1.6s ease-in-out infinite',
        boardShake: 'boardShake 0.22s ease-in-out',
      },
    },
  },
  plugins: [],
};
