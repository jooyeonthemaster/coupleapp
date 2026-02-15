export const animationConfig = {
  duration: {
    fast: 150,
    normal: 300,
    slow: 500,
    xSlow: 800,
  },
  spring: {
    gentle: { damping: 20, stiffness: 150 },
    bouncy: { damping: 12, stiffness: 200 },
    stiff: { damping: 25, stiffness: 300 },
  },
} as const;

export type AnimationToken = typeof animationConfig;
