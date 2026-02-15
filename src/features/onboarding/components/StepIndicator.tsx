import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  interpolate,
  interpolateColor,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '@components/ui';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  /** Show step label text. Defaults to true. */
  showLabel?: boolean;
}

function StepDot({ active, completed }: { active: boolean; completed: boolean }) {
  const animatedStyle = useAnimatedStyle(() => {
    const width = withTiming(active ? 28 : 8, {
      duration: animationConfig.duration.normal,
    });
    const backgroundColor = withTiming(
      completed || active ? colors.accent.gold : colors.neutral.gray600,
      { duration: animationConfig.duration.normal },
    );
    const opacity = withTiming(
      active ? 1 : completed ? 0.8 : 0.4,
      { duration: animationConfig.duration.normal },
    );

    return {
      width,
      backgroundColor,
      opacity,
    };
  });

  return (
    <Animated.View
      style={[styles.dot, animatedStyle]}
      accessibilityRole="progressbar"
    />
  );
}

export function StepIndicator({
  currentStep,
  totalSteps,
  showLabel = true,
}: StepIndicatorProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.dotsRow}>
        {Array.from({ length: totalSteps }, (_, index) => (
          <StepDot
            key={index}
            active={index === currentStep}
            completed={index < currentStep}
          />
        ))}
      </View>
      {showLabel && (
        <Text
          variant="caption"
          color={colors.neutral.gray400}
          style={styles.label}
        >
          {t('onboarding.step', {
            current: currentStep + 1,
            total: totalSteps,
          })}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: borders.radius.full,
  },
  label: {
    marginTop: spacing.xs,
  },
});
