import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';
import { Text } from '@components/ui/Text';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';

interface PetStatusBarProps {
  /** Label for the status (e.g., "Hunger", "Mood", "Energy") */
  label: string;
  /** Icon emoji */
  icon: string;
  /** Current value 0-100 */
  value: number;
  /** Maximum value. Defaults to 100. */
  maxValue?: number;
}

function getBarColor(percent: number): string {
  if (percent >= 60) return colors.accent.jade;
  if (percent >= 30) return colors.semantic.warning;
  return colors.semantic.error;
}

function getBarBgColor(percent: number): string {
  if (percent >= 60) return colors.accent.jade + '30';
  if (percent >= 30) return colors.semantic.warning + '30';
  return colors.semantic.error + '30';
}

export function PetStatusBar({
  label,
  icon,
  value,
  maxValue = 100,
}: PetStatusBarProps) {
  const percent = Math.min(Math.max((value / maxValue) * 100, 0), 100);
  const animatedWidth = useSharedValue(0);
  const animatedColor = useSharedValue(percent);

  useEffect(() => {
    animatedWidth.value = withTiming(percent, {
      duration: animationConfig.duration.slow,
      easing: Easing.out(Easing.cubic),
    });
    animatedColor.value = withTiming(percent, {
      duration: animationConfig.duration.slow,
    });
  }, [percent, animatedWidth, animatedColor]);

  const fillStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      animatedColor.value,
      [0, 30, 60, 100],
      [
        colors.semantic.error,
        colors.semantic.warning,
        colors.accent.jade,
        colors.accent.jade,
      ],
    );

    return {
      width: `${animatedWidth.value}%`,
      backgroundColor,
    };
  });

  const barColor = getBarColor(percent);
  const barBg = getBarBgColor(percent);

  return (
    <View
      style={styles.container}
      accessibilityLabel={`${label}: ${Math.round(percent)} percent`}
      accessibilityRole="progressbar"
    >
      <View style={styles.labelRow}>
        <Text style={styles.icon}>{icon}</Text>
        <Text variant="bodySmall" weight="medium" color={colors.neutral.gray500}>
          {label}
        </Text>
        <Text variant="caption" color={barColor} style={styles.value}>
          {value}/{maxValue}
        </Text>
      </View>
      <View style={[styles.barBg, { backgroundColor: barBg }]}>
        <Animated.View style={[styles.barFill, fillStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    fontSize: 16,
  },
  value: {
    marginLeft: 'auto',
  },
  barBg: {
    height: 8,
    borderRadius: borders.radius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: borders.radius.full,
  },
});
