/**
 * Design System - Unified Tokens
 * Prevents inconsistencies and ensures scalable UI
 */

export const designTokens = {
  // Spacing Scale (in rem)
  spacing: {
    xs: '0.25rem',    // 4px
    sm: '0.5rem',     // 8px
    md: '1rem',       // 16px
    lg: '1.5rem',     // 24px
    xl: '2rem',       // 32px
  '2xl': '2.5rem',  // 40px
  },

  // Border Radius (standardized)
  borderRadius: {
    sm: '0.5rem',     // 8px - small elements
    md: '1rem',       // 16px - cards, inputs
    lg: '1.5rem',     // 24px - panels, sections
    xl: '2rem',       // 32px - large panels
  },

  // Shadow System
  shadows: {
    soft: '0 2px 8px rgba(31, 38, 135, 0.05)',           // Subtle
    default: '0 4px 12px rgba(31, 38, 135, 0.08)',       // Medium
    hover: '0 8px 20px rgba(31, 38, 135, 0.12)',         // Interactive
    deep: '0 12px 40px rgba(31, 38, 135, 0.1)',          // Featured
  },

  // Color Palette (limited to reduce chaos)
  colors: {
    primary: '#0077BE',           // Main brand color
    secondary: '#653baf',         // Accent/nav active
    success: '#10B981',           // Green
    warning: '#F59E0B',           // Amber
    danger: '#EF4444',            // Red
    info: '#3B82F6',              // Blue
    
    // Semantic colors
    background: '#F0F0F7',        // Lavender
    surface: 'rgba(255, 255, 255, 0.85)',
    glass: 'rgba(255, 255, 255, 0.85)',
    glassBorder: 'rgba(255, 255, 255, 0.5)',
    
    // Text colors (WCAG AA compliant on lavender)
    text: {
      primary: '#1F2937',         // Dark gray
      secondary: '#4B5563',       // Medium gray (updated for contrast)
      tertiary: '#6B7280',        // Light gray
      muted: '#9CA3AF',           // Muted gray
      inverse: '#F9FAFB',         // For dark backgrounds
    },
  },

  // Typography
  typography: {
    heading: {
      h1: 'text-4xl font-extrabold',
      h2: 'text-3xl font-bold',
      h3: 'text-2xl font-bold',
      h4: 'text-xl font-bold',
      h5: 'text-lg font-bold',
    },
    body: {
      lg: 'text-lg font-medium',
      base: 'text-base font-medium',
      sm: 'text-sm font-medium',
      xs: 'text-xs font-medium',
    },
  },

  // Animation Durations
  animation: {
    fast: '150ms',
    normal: '300ms',
    slow: '500ms',
  },
} as const;

// CSS Classes for common patterns
export const classPatterns = {
  glassPanel: 'bg-white/85 backdrop-blur-md border border-white/50 shadow-lg',
  glassCard: 'bg-white/60 backdrop-filter backdrop-blur-lg border border-white/40',
  
  // Interactive elements
  buttonBase: 'transition-all duration-300 font-medium rounded-lg',
  buttonPrimary: 'bg-gradient-to-r from-blue-500 to-blue-600 text-on-accent hover:shadow-lg hover:scale-105',
  buttonSecondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
  
  // Cards
  cardBase: 'rounded-2xl p-6 transition-all duration-300',
  cardHover: 'hover:shadow-lg hover:bg-white/70 hover:-translate-y-1',
  
  // Text contrast safe
  textPrimary: 'text-gray-900',
  textSecondary: 'text-gray-700',
  textTertiary: 'text-gray-600',
} as const;


