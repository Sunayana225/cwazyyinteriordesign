/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: {
          50: '#0c0a09',
          100: '#1c1917',
          200: '#292524',
          300: '#a8a29e',
          400: '#c9a87c',
          500: '#d4b896'
        },
        taupe: {
          50: '#0c0a09',
          100: '#1c1917',
          200: '#292524',
          300: '#a8a29e',
          400: '#c9a87c',
          500: '#d4b896',
          600: '#fafaf9'
        },
        charcoal: {
          50: '#0c0a09',
          100: '#1c1917',
          200: '#292524',
          300: '#a8a29e',
          400: '#c9a87c',
          500: '#fafaf9',
          600: '#d4b896',
          700: '#fafaf9'
        }
      },
      // Near-square corners read as "atelier" rather than generic app cards.
      // `full` is retained for status dots, avatars and toggles.
      borderRadius: {
        none: '0',
        sm: '1px',
        DEFAULT: '2px',
        md: '2px',
        lg: '2px',
        xl: '3px',
        '2xl': '4px',
        '3xl': '4px',
        full: '9999px'
      },
      // Depth comes from hairlines, not heavy drop shadows.
      boxShadow: {
        none: 'none',
        sm: '0 1px 0 rgba(26,26,26,.03)',
        DEFAULT: '0 1px 0 rgba(26,26,26,.04)',
        md: '0 1px 0 rgba(26,26,26,.04)',
        lg: '0 1px 0 rgba(26,26,26,.04)',
        xl: '0 2px 0 rgba(26,26,26,.04)',
        '2xl': '0 2px 0 rgba(26,26,26,.05)',
        inner: 'inset 0 1px 0 rgba(26,26,26,.04)'
      },
      letterSpacing: {
        label: '.18em',
        wider: '.14em',
        widest: '.22em'
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      }
    },
  },
  plugins: [],
}
