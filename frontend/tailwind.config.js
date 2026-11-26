/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: '#F7F5F0',
        surface: '#FFFFFF',
        muted: '#EFECE6',
        ink: {
          DEFAULT: '#141413',
          secondary: '#57534E',
          tertiary: '#78716C',
        },
        line: '#E6E2D8',
        brand: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          500: '#22C55E',
          600: '#166534',
          700: '#14532D',
          900: '#052E16',
        },
        warm: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          600: '#B45309',
          700: '#92400E',
        },
      },
    },
  },
  plugins: [],
}
