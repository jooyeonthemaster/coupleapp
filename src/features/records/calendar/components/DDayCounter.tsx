import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { differenceInDays, isPast } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { Text } from '@components/ui';
import { PressableScale } from '@components/animated';

interface DDayCounterProps {
  title: string;
  date: string;
  color?: string;
  onPress?: () => void;
}

export function DDayCounter({
  title,
  date,
  color = colors.accent.rose,
  onPress,
}: DDayCounterProps) {
  const targetDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diff = differenceInDays(targetDate, today);
  const isUpcoming = diff >= 0;
  const displayDays = Math.abs(diff);
  const prefix = isUpcoming ? 'D-' : 'D+';

  const Wrapper = onPress ? PressableScale : View;
  const wrapperProps = onPress ? { onPress } : {};

  return (
    <Wrapper
      {...wrapperProps}
      style={styles.container}
      accessibilityLabel={`${title}: ${prefix}${displayDays}`}
    >
      <View style={[styles.accent, { backgroundColor: color }]} />
      <View style={styles.content}>
        <Text variant="bodySmall" color={colors.neutral.gray300} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.countRow}>
          <Text variant="h2" color={color} weight="bold">
            {prefix}{displayDays}
          </Text>
        </View>
        <Text variant="caption" color={colors.neutral.gray500}>
          {targetDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </Text>
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    overflow: 'hidden',
    minWidth: 150,
    ...shadows.sm,
  },
  accent: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: spacing.md,
    gap: 2,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
});
