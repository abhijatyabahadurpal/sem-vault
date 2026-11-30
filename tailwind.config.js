/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', 'src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: {
          50: '#f6f7f9',
          100: '#eceef2',
          200: '#d5d9e1',
          300: '#b0b6c4',
          400: '#828ba0',
          500: '#626b81',
          600: '#4d5468',
          700: '#404456',
          800: '#383b4a',
          900: '#1d1f29',
          950: '#0e0f17',
        },
        brand: {
          50: 'var(--brand-50)',
          100: 'var(--brand-100)',
          200: 'var(--brand-200)',
          300: 'var(--brand-300)',
          400: 'var(--brand-400)',
          500: 'var(--brand-500)',
          600: 'var(--brand-600)',
          700: 'var(--brand-700)',
          800: 'var(--brand-800)',
          900: 'var(--brand-900)',
          950: 'var(--brand-950)',
        },
        amber: {
          50: '#fff8eb',
          100: '#ffefc6',
          200: '#ffdd88',
          300: '#ffc543',
          400: '#ffab20',
          500: '#f88607',
          600: '#e06500',
          700: '#bb4702',
          800: '#953707',
          900: '#7a2e0a',
          950: '#451503',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15,17,25,0.04), 0 4px 16px rgba(15,17,25,0.04)',
        card: '0 1px 2px rgba(15,17,25,0.05), 0 12px 32px -12px rgba(15,17,25,0.12)',
        lift: '0 2px 4px rgba(15,17,25,0.06), 0 24px 48px -16px rgba(15,17,25,0.18)',
        glow: '0 0 0 1px color-mix(in srgb, var(--brand-500) 25%, transparent), 0 8px 32px -8px color-mix(in srgb, var(--brand-500) 35%, transparent)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.94) translateY(10px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float': {
          '0%,100%': { transform: 'translate(0,0) scale(1)' },
          '50%': { transform: 'translate(20px,-24px) scale(1.08)' },
        },
        'float-slow': {
          '0%,100%': { transform: 'translate(0,0) scale(1)' },
          '50%': { transform: 'translate(-24px,18px) scale(1.06)' },
        },
        'pop': {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.18)' },
          '100%': { transform: 'scale(1)' },
        },
        'tilt': {
          '0%,100%': { transform: 'rotate(0deg)' },
          '50%': { transform: 'rotate(0.6deg)' },
        },
        'streak-pop': {
          '0%': { transform: 'scale(1)', filter: 'brightness(1)' },
          '40%': { transform: 'scale(1.12) rotate(-3deg)', filter: 'brightness(1.2)' },
          '100%': { transform: 'scale(1) rotate(0)', filter: 'brightness(1)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'shimmer-sweep': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'glow-pulse': {
          '0%,100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        'gradient-shift': {
          '0%,100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'rise': {
          '0%': { opacity: '0', transform: 'translateY(28px) scale(0.97)' },
          '60%': { opacity: '1', transform: 'translateY(-4px) scale(1.01)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'flip-in': {
          '0%': { opacity: '0', transform: 'perspective(800px) rotateY(-12deg) translateY(10px)' },
          '100%': { opacity: '1', transform: 'perspective(800px) rotateY(0) translateY(0)' },
        },
        'counter-pop': {
          '0%': { transform: 'scale(1)' },
          '30%': { transform: 'scale(1.25)', color: 'var(--brand-500)' },
          '100%': { transform: 'scale(1)' },
        },
        'breath': {
          '0%,100%': { transform: 'scale(1)', opacity: '0.5' },
          '50%': { transform: 'scale(1.12)', opacity: '0.35' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'scale-in': 'scale-in 0.22s cubic-bezier(0.16,1,0.3,1)',
        'slide-up': 'slide-up 0.35s cubic-bezier(0.16,1,0.3,1) both',
        'float': 'float 14s ease-in-out infinite',
        'float-slow': 'float-slow 18s ease-in-out infinite',
        'pop': 'pop 0.4s cubic-bezier(0.34,1.56,0.64,1)',
        'tilt': 'tilt 6s ease-in-out infinite',
        'streak-pop': 'streak-pop 0.8s cubic-bezier(0.34,1.56,0.64,1)',
        'slide-in-right': 'slide-in-right 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'shimmer-sweep': 'shimmer-sweep 2.5s linear infinite',
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 6s ease-in-out infinite',
        'rise': 'rise 0.5s cubic-bezier(0.16,1,0.3,1) both',
        'flip-in': 'flip-in 0.55s cubic-bezier(0.16,1,0.3,1) both',
        'counter-pop': 'counter-pop 0.6s ease-out',
        'breath': 'breath 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
