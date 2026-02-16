/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./index.tsx",
    "./App.tsx",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./context/**/*.{js,ts,jsx,tsx}",
    "./utils/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./workers/**/*.{js,ts,jsx,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
        sans: ['Cairo', 'sans-serif'],
      },
      colors: {
        // Glass Morphism - DhyafaTech Managementcolor scheme
        glass: {
          100: 'rgba(255, 255, 255, 0.1)',
          200: 'rgba(255, 255, 255, 0.2)',
          300: 'rgba(255, 255, 255, 0.3)',
          border: 'rgba(255, 255, 255, 0.1)',
          text: 'rgba(255, 255, 255, 0.9)',
          muted: 'rgba(255, 255, 255, 0.6)',
        },
        // Brand Colors - from DhyafaTech Managementmain app
        brand: {
          500: '#6366f1', // Indigo
          600: '#4f46e5',
        },
        // Admin-specific colors that align with SalesPro
        primary: 'rgba(255, 255, 255, 0.2)',
        secondary: '#653baf',
        accent: '#10B981',
        success: '#10B981',
        error: '#EF4444',
        warning: '#F59E0B',
        info: '#3B82F6',  
      },
      spacing: {
      '112.5': '450px',
      '125': '500px',
      '150': '600px',
      },
      borderRadius: {
      'xs': '0.5rem',
      'sm': '0.75rem',
      'md': '1rem',
      'lg': '1.5rem',
      'xl': '2rem',
      '2xl': '2.5rem',
      },
      boxShadow: {
      'soft': '0 2px 8px rgba(31, 38, 135, 0.05)',
      'default': '0 4px 12px rgba(31, 38, 135, 0.08)',
      'hover': '0 8px 20px rgba(31, 38, 135, 0.12)',
      'deep': '0 12px 40px rgba(31, 38, 135, 0.1)',
      },
      animation: {
        fadeIn: 'fadeIn 0.5s ease-in forwards',
      'spin-slow': 'spin 2s linear infinite',
      'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
        '0%': { opacity: '0' },
        '100%': { opacity: '1' },
        },
        float: {
        '0%, 100%': { transform: 'translateY(0px)' },
        '50%': { transform: 'translateY(-10px)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      }
    }
  },
  plugins: [],
}
