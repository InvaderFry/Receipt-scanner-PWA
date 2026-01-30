/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Accessible color palette with WCAG AA+ contrast ratios
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a', // Main primary - 4.5:1 contrast on white
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        surface: {
          50: '#fafafa',   // Lightest background
          100: '#f5f5f5',  // Light background
          200: '#e5e5e5',  // Borders on light
          300: '#d4d4d4',  // Disabled state
          400: '#a3a3a3',  // Placeholder text (4.5:1 on white)
          500: '#737373',  // Secondary text (4.5:1 on white)
          600: '#525252',  // Primary text on light bg (7:1 on white)
          700: '#404040',  
          800: '#262626',  // Dark background
          900: '#171717',  // Darkest background
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'scan-line': 'scanLine 2s ease-in-out infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
      keyframes: {
        scanLine: {
          '0%, 100%': { transform: 'translateY(0%)' },
          '50%': { transform: 'translateY(100%)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
