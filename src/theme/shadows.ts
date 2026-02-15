import { Platform, ViewStyle } from 'react-native';

type ShadowStyle = Pick<
  ViewStyle,
  'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius' | 'elevation'
>;

export const shadows: Record<string, ShadowStyle> = {
  sm: Platform.select({
    ios: {
      shadowColor: '#0D9488',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 2,
    },
    android: { elevation: 2 },
    default: {},
  }) as ShadowStyle,

  md: Platform.select({
    ios: {
      shadowColor: '#0D9488',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.10,
      shadowRadius: 4,
    },
    android: { elevation: 4 },
    default: {},
  }) as ShadowStyle,

  lg: Platform.select({
    ios: {
      shadowColor: '#0D9488',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 8,
    },
    android: { elevation: 8 },
    default: {},
  }) as ShadowStyle,

  glow: Platform.select({
    ios: {
      shadowColor: '#0D9488',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.30,
      shadowRadius: 12,
    },
    android: { elevation: 6 },
    default: {},
  }) as ShadowStyle,
};
