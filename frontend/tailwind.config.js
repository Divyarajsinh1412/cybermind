/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F4F8',
          100: '#D9E2EC',
          200: '#BCCCDC',
          300: '#9FB3C8',
          400: '#829AB1',
          500: '#537CA4',
          600: '#315C85', // Primary Brand
          700: '#244563',
          800: '#193046',
          900: '#0F1E2C',
          DEFAULT: '#315C85',
          primary: '#315C85',
          accent: '#537CA4',
        },
        'brand-primary': '#315C85',
        'brand-accent': '#537CA4',
        surface: {
          bg: '#F5F7FA',       // Main Background
          card: '#FFFFFF',     // Content Surfaces
          subtle: '#F8FAFC',   // Secondary Panels / Table Headers
          hover: '#F1F5F9',    // Interactive hover
        },
        border: {
          DEFAULT: '#E3E8EF',  // Primary Borders
          light: '#EEF2F6',
          dark: '#CBD5E1',
        },
        content: {
          primary: '#202B3C',   // Primary Text
          secondary: '#687386', // Secondary Text
          tertiary: '#9AA5B5',  // Tertiary / Metadata
          muted: '#9AA5B5',     // Metadata & Disabled
        },
        'content-tertiary': '#9AA5B5',
        status: {
          success: '#2E7D32',
          successBg: '#E8F5E9',
          successBorder: '#C8E6C9',
          warning: '#B76E00',
          warningBg: '#FFF4E5',
          warningBorder: '#FFE7C2',
          critical: '#C62828',
          criticalBg: '#FFEBEE',
          criticalBorder: '#FFCDD2',
          info: '#1565C0',
          infoBg: '#E3F2FD',
          infoBorder: '#BBDEFB',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        DEFAULT: '0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -1px rgba(0, 0, 0, 0.04)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)',
        card: '0 2px 8px -1px rgba(0, 0, 0, 0.06), 0 1px 3px 0 rgba(0, 0, 0, 0.04)',
        'card-hover': '0 12px 28px -4px rgba(49, 92, 133, 0.14), 0 4px 10px -2px rgba(49, 92, 133, 0.06)',
        glow: '0 0 25px -4px rgba(49, 92, 133, 0.28)',
        'glow-critical': '0 0 25px -4px rgba(198, 40, 40, 0.35)',
        'glow-warning': '0 0 25px -4px rgba(183, 110, 0, 0.3)',
        'glow-success': '0 0 25px -4px rgba(46, 125, 50, 0.3)',
      },
      keyframes: {
        radarSweep: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' }
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' }
        },
        pulseSlow: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.85', transform: 'scale(1.04)' }
        }
      },
      animation: {
        radar: 'radarSweep 4s linear infinite',
        float: 'floatSlow 4s ease-in-out infinite',
        'pulse-slow': 'pulseSlow 3s ease-in-out infinite'
      }
    },
  },
  plugins: [],
}
