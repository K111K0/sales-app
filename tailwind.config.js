
/** @type {import('tailwindcss').Config} */
/**
 * PREMIUM LIGHT MODE GLASSMORPHISM CONFIG
 * 
 * This Tailwind configuration provides a sophisticated light mode design system
 * with advanced glassmorphism effects. The color palette is optimized for a
 * white, light, and modern premium aesthetic.
 * 
 * Key Features:
 * - Enhanced glass color scale (50-300)
 * - Premium brand colors with gradients
 * - Extended backdrop blur options
 * - Premium shadow system for glassmorphic effects
 * - Accent color palette for rich interactions
 * - Responsive and accessible by design
 * 
 * Usage Examples:
 * - bg-glass-50 to bg-glass-300 (backgrounds)
 * - border-glass (premium borders)
 * - shadow-glass-sm to shadow-glass-xl (premium shadows)
 * - bg-gradient-to-br from-brand-500 to-brand-600
 * 
 */
export default {
  content: [
    "./index.html",
    "./App.tsx",
    "./index.tsx",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./constants/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./i18n/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
    "./utils/**/*.{js,ts,jsx,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'sans-serif'],
      },
      colors: {
        glass: {
          50: 'rgba(255, 255, 255, 0.98)',
          100: 'rgba(255, 255, 255, 0.95)',
          200: 'rgba(248, 250, 252, 0.90)',
          300: 'rgba(241, 245, 249, 0.85)',
          border: 'rgba(15, 23, 42, 0.08)',
          text: 'rgba(15, 23, 42, 0.95)',
          muted: 'rgba(15, 23, 42, 0.65)',
        },
        brand: {
          400: '#818cf8',
          500: '#6366f1', // Indigo
          600: '#4f46e5',
        },
        premium: {
          light: '#ffffff',
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
        },
        accent: {
          emerald: '#10b981',
          blue: '#3b82f6',
          purple: '#a855f7',
          pink: '#ec4899',
        }
      },
      backdropBlur: {
        xs: '2px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      borderColor: {
        'border-glass': 'rgba(15, 23, 42, 0.08)',
      },
      boxShadow: {
      'glass-sm': '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)',
      'glass-md': '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      'glass-lg': '0 20px 25px -5px rgba(0, 0, 0, 0.10), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      'glass-xl': '0 25px 50px -12px rgba(0, 0, 0, 0.12)',
      'glow-brand': '0 0 30px rgba(99, 102, 241, 0.2)',
      'glow-emerald': '0 0 30px rgba(16, 185, 129, 0.2)',
      }
    },
  },
  plugins: [],
}
