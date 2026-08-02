export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        eip: {
          bg: '#0c0806',
          surface: '#1a110c',
          elevated: '#241810',
          card: '#1e1410',
          'card-hover': '#2a1c14',
        },
        accent: {
          DEFAULT: '#e8651a',
          hover: '#ff7a2e',
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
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
        'eip-subtle': 'rgba(232, 101, 26, 0.1)',
        'eip-default': 'rgba(232, 101, 26, 0.15)',
        'eip-strong': 'rgba(232, 101, 26, 0.3)',
      },
      boxShadow: {
        'glow': '0 0 30px rgba(232, 101, 26, 0.15)',
        'glow-lg': '0 0 50px rgba(232, 101, 26, 0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.5s ease-out',
        'fade-in-down': 'fadeInDown 0.5s ease-out',
        'slide-in': 'slideInTop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'float': 'float 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
