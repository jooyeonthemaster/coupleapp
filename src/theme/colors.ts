export const colors = {
  // Primary palette - white & teal surfaces
  primary: {
    navy: '#FFFFFF',
    navyLight: '#F7FAFA',
    navyMedium: '#EEF5F5',
  },
  accent: {
    gold: '#0D9488',
    goldLight: '#5EEAD4',
    goldDark: '#0F766E',
    rose: '#F0736E',
    roseLight: '#FCA5A1',
    roseDark: '#DC5550',
    jade: '#14B8A6',
    jadeLight: '#99F6E4',
    jadeDark: '#0D7366',
  },
  neutral: {
    cream: '#1A2E35',
    creamDark: '#2D4A53',
    white: '#FFFFFF',
    gray100: '#F0F7F7',
    gray200: '#D1E5E5',
    gray300: '#94B0B0',
    gray400: '#6B8A8A',
    gray500: '#4A6B6B',
    gray600: '#D6E4E4',
    gray700: '#1A2E35',
    black: '#0A1A1F',
  },
  semantic: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  // Background gradients (use with LinearGradient)
  gradient: {
    celestial: ['#F0FDFA', '#CCFBF1', '#F0FDFA'] as const,
    warmGold: ['#0D9488', '#14B8A6'] as const,
    roseDusk: ['#F0736E', '#FCA5A1'] as const,
    mystic: ['#134E4A', '#0F766E', '#134E4A'] as const,
  },
} as const;

export type ColorToken = typeof colors;
