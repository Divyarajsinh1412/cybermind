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
          primary: '#1E293B',   // Primary Text (Accessible Slate-Navy)
          secondary: '#475569', // Secondary Text
          tertiary: '#64748B',  // Supporting Labels (WCAG AA Contrast)
          muted: '#94A3B8',     // Disabled / Muted
        },
        'content-tertiary': '#64748B',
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
        '2xs': '0 1px 2px 0 rgba(15, 23, 42, 0.03)',
        xs: '0 1px 2px 0 rgba(15, 23, 42, 0.05)',
        sm: '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        DEFAULT: '0 1px 3px 0 rgba(15, 23, 42, 0.07), 0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        md: '0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 2px 4px -1px rgba(15, 23, 42, 0.03)',
        lg: '0 10px 15px -3px rgba(15, 23, 42, 0.07), 0 4px 6px -2px rgba(15, 23, 42, 0.03)',
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 4px 12px -2px rgba(30, 58, 95, 0.10), 0 2px 4px -1px rgba(15, 23, 42, 0.04)',
        glow: '0 0 16px -4px rgba(49, 92, 133, 0.18)',
        'glow-critical': '0 0 16px -4px rgba(198, 40, 40, 0.22)',
        'glow-warning': '0 0 16px -4px rgba(183, 110, 0, 0.2)',
        'glow-success': '0 0 16px -4px rgba(46, 125, 50, 0.2)',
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
