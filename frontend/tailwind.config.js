export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        eip: {
          bg: '#0b0e14',
          surface: '#10141d',
          elevated: '#1b2230',
          card: '#141923',
          'card-hover': '#19202d',
        },
        accent: {
          DEFAULT: '#ff7a1a',
          hover: '#ff8f3d',
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#ff7a1a',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'monospace'],
      },
      borderColor: {
        'eip-subtle': 'rgba(255, 255, 255, 0.06)',
        'eip-default': 'rgba(255, 255, 255, 0.09)',
        'eip-strong': 'rgba(255, 122, 26, 0.35)',
      },
      boxShadow: {
        'glow': '0 0 28px rgba(255, 122, 26, 0.14)',
        'glow-lg': '0 0 48px rgba(255, 122, 26, 0.24)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'fade-in-up': 'fadeInUp 0.4s ease-out',
        'fade-in-down': 'fadeInDown 0.4s ease-out',
        'slide-in': 'slideInTop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'float': 'float 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
