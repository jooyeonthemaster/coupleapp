import React, { useCallback } from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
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

type FABPosition = 'bottomRight' | 'bottomCenter';

interface FABProps {
  /** Icon element or string to render inside the button. */
  icon: React.ReactNode;
  /** Called when the FAB is pressed. */
  onPress: () => void;
  /** Background color. Defaults to accent.gold. */
  color?: string;
  /** Screen position of the FAB. */
  position?: FABPosition;
  /** Additional style on the FAB container. */
  style?: ViewStyle;
  /** Accessibility label describing the action. */
  accessibilityLabel?: string;
}

const FAB_SIZE = 56;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const positionStyles: Record<FABPosition, ViewStyle> = {
  bottomRight: {
    position: 'absolute',
    bottom: spacing['2xl'],
    right: spacing.lg,
  },
  bottomCenter: {
    position: 'absolute',
    bottom: spacing['2xl'],
    alignSelf: 'center',
    left: '50%' as unknown as number,
    marginLeft: -(FAB_SIZE / 2),
  },
};

export function FAB({
  icon,
  onPress,
  color = colors.accent.gold,
  position = 'bottomRight',
  style,
  accessibilityLabel = 'Action button',
}: FABProps) {
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.9, animationConfig.spring.bouncy);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, animationConfig.spring.gentle);
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.fab,
        { backgroundColor: color },
        shadows.lg,
        positionStyles[position],
        animatedStyle,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {icon}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: borders.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
});
