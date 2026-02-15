export const borders = {
  radius: {
    sm: 6,
    md: 10,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  width: {
    thin: 0.5,
    base: 1,
    thick: 2,
  },
} as const;

export type BorderToken = typeof borders;
