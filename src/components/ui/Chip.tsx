import React, { useCallback } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';
import { Text } from './Text';

type ChipVariant = 'filled' | 'outlined';

interface ChipProps {
  /** Label text displayed in the chip. */
  label: string;
  /** Whether the chip is in a selected state. */
  selected?: boolean;
  /** Called when the chip is pressed. */
  onPress?: () => void;
  /** Accent color for selected state. Defaults to accent.gold. */
  color?: string;
  /** Visual variant of the chip. */
  variant?: ChipVariant;
  /** Additional style on the chip container. */
  style?: ViewStyle;
}

interface ChipGroupProps {
  /** Chip elements to render in a horizontal scroll. */
  children: React.ReactNode;
  /** Additional style on the scroll container. */
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Chip({
  label,
  selected = false,
  onPress,
  color = colors.accent.gold,
  variant = 'outlined',
  style,
}: ChipProps) {
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.94, animationConfig.spring.stiff);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, animationConfig.spring.gentle);
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isFilledSelected = selected && variant === 'filled';
  const isOutlinedSelected = selected && variant === 'outlined';

  const containerStyle: ViewStyle[] = [
    styles.chip,
    variant === 'outlined' && styles.chipOutlined,
    isFilledSelected && { backgroundColor: color },
    isOutlinedSelected && { borderColor: color },
    !selected && variant === 'outlined' && styles.chipUnselected,
    style,
  ].filter(Boolean) as ViewStyle[];

  const textColor = isFilledSelected
    ? colors.neutral.white
    : selected
      ? color
      : colors.neutral.gray300;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
      style={[containerStyle, animatedStyle]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
    >
      <Text variant="bodySmall" weight="medium" color={textColor}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

export function ChipGroup({ children, style }: ChipGroupProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.groupContent, style]}
      accessibilityRole="toolbar"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    alignSelf: 'flex-start',
  },
  chipOutlined: {
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    backgroundColor: 'transparent',
  },
  chipUnselected: {
    borderColor: colors.neutral.gray600,
  },
  groupContent: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xs,
  },
});
