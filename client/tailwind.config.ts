import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        noir: '#0a0908',
        charcoal: '#1c1b1a',
        brown: '#2a1d14',
        gold: '#b89b5e',
        burgundy: '#5c1a28',
        cream: '#ece3cf',
        blood: '#7a1414',
      },
      fontFamily: {
        display: ['Limelight', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      fontSize: {
        // TV (host) scale, readable from across a room
        'tv-sm': ['2rem', '1.3'],
        'tv-md': ['3rem', '1.2'],
        'tv-lg': ['5rem', '1.1'],
        'tv-xl': ['8rem', '1'],
        // Phone (player) scale
        'ph-sm': ['1rem', '1.4'],
        'ph-md': ['1.25rem', '1.35'],
        'ph-lg': ['2rem', '1.2'],
        'ph-xl': ['3rem', '1.1'],
      },
      keyframes: {
        drift: {
          '0%': { transform: 'translate3d(-8%,0,0)' },
          '100%': { transform: 'translate3d(8%,-3%,0)' },
        },
        grain: {
          '0%,100%': { transform: 'translate(0,0)' },
          '25%': { transform: 'translate(-3%,2%)' },
          '50%': { transform: 'translate(2%,-3%)' },
          '75%': { transform: 'translate(-2%,-1%)' },
        },
      },
      animation: { drift: 'drift 40s ease-in-out infinite alternate', grain: 'grain 0.8s steps(4) infinite' },
    },
  },
} satisfies Config;
