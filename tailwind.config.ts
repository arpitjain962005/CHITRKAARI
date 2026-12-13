import type { Config } from 'tailwindcss';

/**
 * Modern minimalist streetwear system.
 * Off-white canvas, white cards, 1px #EAEAEA borders.
 * Crimson is the ONLY saturated colour and appears on primary CTAs and
 * active progress only. Amber appears on live status badges only.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas:  '#FAFAFA',
        surface: '#FFFFFF',
        hairline:'#EAEAEA',
        ink:     '#111111',
        muted:   '#666666',
        crimson: '#C82333',
        amber:   '#D97706',
        amberBg: '#FEF6EC',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '14px', letterSpacing: '0.06em' }],
      },
      borderRadius: { xl2: '12px' },
      boxShadow: {
        soft: '0 1px 2px rgba(17,17,17,0.04)',
        pop:  '0 4px 24px -8px rgba(17,17,17,0.14)',
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        rise:    { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        shimmer: 'shimmer 1.6s linear infinite',
        rise:    'rise .26s cubic-bezier(.2,.7,.3,1) both',
      },
    },
  },
  plugins: [],
};
export default config;
