/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4fa',
          100: '#dce6f5',
          200: '#bed2eb',
          300: '#93b4de',
          400: '#6491cd',
          500: '#4573bf',
          600: '#355b9e',
          700: '#2c4a80',
          800: '#283f6a',
          900: '#1e3255',
          950: '#131f38',
        },
        sky: {
          accent: '#0ea5e9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(19, 31, 56, 0.08), 0 4px 16px rgba(19, 31, 56, 0.06)',
        'card-hover': '0 2px 6px rgba(19, 31, 56, 0.1), 0 12px 28px rgba(19, 31, 56, 0.1)',
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        'fade-in': 'fade-in 0.3s ease-out both',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
