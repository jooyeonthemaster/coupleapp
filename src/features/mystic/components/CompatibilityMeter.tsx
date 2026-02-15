import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '@components/ui';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CompatibilityMeterProps {
  score: number;
  label?: string;
  size?: number;
}

export function CompatibilityMeter({
  score,
  label = 'Compatibility',
  size = 160,
}: CompatibilityMeterProps) {
  const progress = useSharedValue(0);
  const textOpacity = useSharedValue(0);

  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    progress.value = withDelay(
      300,
      withTiming(score / 100, {
        duration: 1500,
        easing: Easing.out(Easing.cubic),
      }),
    );
    textOpacity.value = withDelay(
      800,
      withTiming(1, { duration: 600 }),
    );
  }, [score, progress, textOpacity]);

  const animatedCircleProps = useAnimatedStyle(() => {
    const strokeDashoffset = circumference * (1 - progress.value);
    return {
      strokeDashoffset,
    } as any;
  });

  const scoreTextStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  // Determine color based on score
  const getScoreColor = (s: number): string => {
    if (s >= 80) return colors.accent.jade;
    if (s >= 60) return colors.accent.gold;
    if (s >= 40) return colors.accent.rose;
    return colors.semantic.error;
  };

  const scoreColor = getScoreColor(score);

  const getScoreLabel = (s: number): string => {
    if (s >= 90) return 'Soulmates';
    if (s >= 80) return 'Deeply Connected';
    if (s >= 70) return 'Strong Bond';
    if (s >= 60) return 'Good Match';
    if (s >= 50) return 'Growing Together';
    if (s >= 40) return 'Room to Grow';
    return 'Challenging';
  };

  return (
    <View style={styles.container}>
      <Text
        variant="label"
        color={colors.accent.gold}
        align="center"
        style={styles.label}
      >
        {label}
      </Text>

      <View style={[styles.gaugeWrapper, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          {/* Background track */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.primary.navyMedium}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Animated progress arc */}
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={scoreColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - score / 100)}
            strokeLinecap="round"
            rotation={-90}
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>

        {/* Center text */}
        <Animated.View style={[styles.centerText, scoreTextStyle]}>
          <Text
            variant="h1"
            color={scoreColor}
            align="center"
            style={styles.scoreNumber}
          >
            {score}
          </Text>
          <Text variant="caption" color={colors.neutral.gray300} align="center">
            {getScoreLabel(score)}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.base,
  },
  label: {
    marginBottom: spacing.md,
  },
  gaugeWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 42,
    lineHeight: 48,
  },
});
