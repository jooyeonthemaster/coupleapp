import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  interpolate,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { Text } from '../ui/Text';

interface LoadingOverlayProps {
  /** Whether the overlay is visible. */
  visible: boolean;
  /** Optional loading message. */
  message?: string;
  /** Background opacity. Defaults to 0.85. */
  backdropOpacity?: number;
}

const DOT_SIZE = 10;

const DOT_COLORS = [
  colors.accent.gold,
  colors.accent.rose,
  colors.accent.jade,
];

interface PulsingDotProps {
  color: string;
  delayMs: number;
}

function PulsingDot({ color, delayMs }: PulsingDotProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withSequence(
        withTiming(0, { duration: delayMs }),
        withTiming(1, {
          duration: 400,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
        }),
        withTiming(0, {
          duration: 400,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
        }),
      ),
      -1,
      false,
    );
  }, [progress, delayMs]);

  const animatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(progress.value, [0, 1], [0.6, 1]);
    const opacity = interpolate(progress.value, [0, 1], [0.3, 1]);
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  return (
    <Animated.View
      style={[
        dotStyles.dot,
        { backgroundColor: color },
        animatedStyle,
      ]}
    />
  );
}

function PulsingDots() {
  return (
    <View style={dotStyles.container}>
      <PulsingDot color={DOT_COLORS[0]} delayMs={0} />
      <PulsingDot color={DOT_COLORS[1]} delayMs={200} />
      <PulsingDot color={DOT_COLORS[2]} delayMs={400} />
    </View>
  );
}

const dotStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
});

export function LoadingOverlay({
  visible,
  message,
  backdropOpacity = 0.85,
}: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={[
        styles.overlay,
        { backgroundColor: `rgba(255, 255, 255, ${backdropOpacity})` },
      ]}
      accessibilityRole="progressbar"
      accessibilityLabel={message || 'Loading'}
    >
      <View style={styles.content}>
        <PulsingDots />
        {message && (
          <Text
            variant="bodySmall"
            color={colors.neutral.gray300}
            align="center"
            style={styles.message}
          >
            {message}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9998,
  },
  content: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  message: {
    marginTop: spacing.sm,
  },
});
