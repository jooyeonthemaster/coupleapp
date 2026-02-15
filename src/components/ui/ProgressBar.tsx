import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { borders } from '@theme/borders';
import { spacing } from '@theme/spacing';
import { animationConfig } from '@theme/animations';
import { Text } from './Text';

interface ProgressBarProps {
  /** Progress value between 0 and 1. */
  progress: number;
  /** Fill color of the progress bar. Defaults to accent.jade. */
  color?: string;
  /** Height of the bar in pixels. Defaults to 8. */
  height?: number;
  /** Animate the progress change. Defaults to true. */
  animated?: boolean;
  /** Show a percentage label beside the bar. */
  showLabel?: boolean;
  /** Custom label text. Overrides percentage display. */
  label?: string;
  /** Additional style on the outer container. */
  style?: ViewStyle;
}

export function ProgressBar({
  progress,
  color = colors.accent.jade,
  height = 8,
  animated = true,
  showLabel = false,
  label,
  style,
}: ProgressBarProps) {
  const clampedProgress = Math.min(1, Math.max(0, progress));
  const widthAnim = useSharedValue(animated ? 0 : clampedProgress);

  useEffect(() => {
    if (animated) {
      widthAnim.value = withTiming(clampedProgress, {
        duration: animationConfig.duration.slow,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      widthAnim.value = clampedProgress;
    }
  }, [clampedProgress, animated, widthAnim]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthAnim.value * 100}%` as unknown as number,
  }));

  const percentage = Math.round(clampedProgress * 100);
  const displayLabel = label ?? `${percentage}%`;

  return (
    <View style={[styles.wrapper, style]}>
      <View
        style={[
          styles.track,
          { height, borderRadius: height / 2 },
        ]}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: percentage,
        }}
        accessibilityLabel={label ?? `Progress: ${percentage}%`}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              height,
              borderRadius: height / 2,
              backgroundColor: color,
            },
            fillStyle,
          ]}
        />
      </View>

      {showLabel && (
        <Text
          variant="caption"
          color={colors.neutral.gray300}
          style={styles.label}
        >
          {displayLabel}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  track: {
    flex: 1,
    backgroundColor: colors.neutral.gray600,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  label: {
    minWidth: 36,
    textAlign: 'right',
  },
});
