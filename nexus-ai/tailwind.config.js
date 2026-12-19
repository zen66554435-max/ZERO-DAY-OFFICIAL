/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          primary: 'var(--color-surface-primary)',
          secondary: 'var(--color-surface-secondary)',
          tertiary: 'var(--color-surface-tertiary)',
        },
        brand: {
          50: '#F0F7FF',
          100: '#E6F0FA',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0284C7',
          700: '#1D4ED8',
          800: '#2563EB',
          900: '#1E3A8A',
        },
        ink: {
          primary: 'var(--color-ink-primary)',
          secondary: 'var(--color-ink-secondary)',
          muted: 'var(--color-ink-muted)',
        },
        edge: {
          soft: 'var(--color-edge-soft)',
          strong: 'var(--color-edge-strong)',
        },
      },
      fontFamily: {
        sans: [
          'Cairo',
          'IBM Plex Sans Arabic',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
