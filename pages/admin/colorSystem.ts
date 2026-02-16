/**
 * Color System for Admin Dashboard
 * Uses DhyafaTech Managementmain app brand colors and design system
 * Centralized for consistency and theming
 */

export const colors = {
  // Tooltips - Glass effect style
  tooltip: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    backgroundColorAlt: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Brand Colors (from DhyafaTech Managementmain app)
  primary: '#6366f1',  // Indigo - matches --brand-500
  secondary: '#6366f1', // Brand primary

  // Charts - Using DhyafaTech Managementcolor scheme
  chart: {
    gridColor: 'rgba(255, 255, 255, 0.1)',
    gridColorLight: 'rgba(255, 255, 255, 0.1)',
    textColor: 'rgba(255, 255, 255, 0.6)',
    axisText: 'rgba(255, 255, 255, 0.6)',
  },

  // Organization Chart - Using DhyafaTech Managementbrand
  orgChart: {
    linkColor: 'rgba(255, 255, 255, 0.2)',
    nodeColor: '#6366f1', // Brand color
    textDark: 'rgba(255, 255, 255, 0.9)',
    textLight: 'rgba(255, 255, 255, 0.6)',
  },

  // Performance Analytics - Glass morphism style
  performance: {
    lightBg: 'rgba(255, 255, 255, 0.1)',
    mediumBg: 'rgba(255, 255, 255, 0.2)',
    darkBg: 'rgba(255, 255, 255, 0.3)',
  },

  // Bar Colors - DhyafaTech Managementpalette
  bars: {
    green: '#10B981',   // Emerald
    blue: '#3B82F6',    // Blue
    orange: '#F59E0B',  // Amber
    target: '#6366f1',  // Brand primary
  },
};
