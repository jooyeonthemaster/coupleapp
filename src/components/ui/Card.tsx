import React, { useCallback } from 'react';
import {
  Pressable,
  View,
  ViewStyle,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';

type CardVariant = 'elevated' | 'outlined' | 'filled';

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  onPress?: () => void;
  padding?: keyof typeof spacing;
  borderRadius?: keyof typeof borders.radius;
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const variantStyles: Record<CardVariant, ViewStyle> = {
  elevated: {
    backgroundColor: colors.primary.navyLight,
    ...shadows.md,
  },
  outlined: {
    backgroundColor: 'transparent',
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
  },
  filled: {
    backgroundColor: colors.primary.navyMedium,
  },
};

export function Card({
  children,
  variant = 'elevated',
  onPress,
  padding = 'base',
  borderRadius = 'lg',
  style,
}: CardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (onPress) {
      scale.value = withSpring(0.98, animationConfig.spring.stiff);
    }
  }, [onPress, scale]);

  const handlePressOut = useCallback(() => {
    if (onPress) {
      scale.value = withSpring(1, animationConfig.spring.gentle);
    }
  }, [onPress, scale]);

  const cardStyle: ViewStyle[] = [
    styles.base,
    {
      padding: spacing[padding],
      borderRadius: borders.radius[borderRadius],
    },
    variantStyles[variant],
    style,
  ].filter(Boolean) as ViewStyle[];

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[cardStyle, animatedStyle]}
        accessibilityRole="button"
      >
        {children}
      </AnimatedPressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
