import React, { useEffect } from 'react';
import { ViewStyle, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { borders } from '@theme/borders';

type SkeletonVariant = 'text' | 'circular' | 'rectangular';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  variant?: SkeletonVariant;
  borderRadius?: number;
  style?: ViewStyle;
}

const defaultDimensions: Record<SkeletonVariant, { width: number | `${number}%`; height: number }> = {
  text: { width: '100%', height: 16 },
  circular: { width: 48, height: 48 },
  rectangular: { width: '100%', height: 120 },
};

export function Skeleton({
  width,
  height,
  variant = 'text',
  borderRadius,
  style,
}: SkeletonProps) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(
      withTiming(1, {
        duration: 1200,
        easing: Easing.bezier(0.4, 0, 0.6, 1),
      }),
      -1,
      true,
    );
  }, [shimmer]);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(shimmer.value, [0, 1], [0.3, 0.7]);
    return { opacity };
  });

  const defaults = defaultDimensions[variant];
  const resolvedWidth = width ?? defaults.width;
  const resolvedHeight = height ?? defaults.height;

  const resolvedRadius = (() => {
    if (borderRadius !== undefined) return borderRadius;
    if (variant === 'circular') {
      return typeof resolvedWidth === 'number' ? resolvedWidth / 2 : borders.radius.full;
    }
    if (variant === 'text') return borders.radius.sm;
    return borders.radius.md;
  })();

  return (
    <Animated.View
      style={[
        styles.base,
        {
          width: resolvedWidth,
          height: resolvedHeight,
          borderRadius: resolvedRadius,
        },
        animatedStyle,
        style,
      ]}
      accessibilityRole="none"
      accessibilityLabel="Loading"
    />
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.neutral.gray600,
  },
});
