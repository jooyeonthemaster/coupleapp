import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { differenceInDays } from 'date-fns';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { typography } from '@theme/typography';
import { animationConfig } from '@theme/animations';
import { useTranslation } from 'react-i18next';

interface DdayWidgetProps {
  anniversaryDate: string | null;
  partnerName?: string;
}

export function DdayWidget({ anniversaryDate, partnerName }: DdayWidgetProps) {
  const { t } = useTranslation();
  const heartScale = useSharedValue(1);
  const countOpacity = useSharedValue(0);
  const countTranslateY = useSharedValue(20);

  const dayCount = useMemo(() => {
    if (!anniversaryDate) return 0;
    const start = new Date(anniversaryDate);
    const today = new Date();
    return Math.abs(differenceInDays(today, start)) + 1;
  }, [anniversaryDate]);

  useEffect(() => {
    heartScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );

    countOpacity.value = withDelay(
      200,
      withSpring(1, animationConfig.spring.gentle),
    );
    countTranslateY.value = withDelay(
      200,
      withSpring(0, animationConfig.spring.gentle),
    );
  }, [heartScale, countOpacity, countTranslateY]);

  const heartAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const countAnimatedStyle = useAnimatedStyle(() => ({
    opacity: countOpacity.value,
    transform: [{ translateY: countTranslateY.value }],
  }));

  if (!anniversaryDate) {
    return (
      <Card variant="filled" padding="base">
        <View style={styles.emptyContainer}>
          <Text variant="bodySmall" color={colors.neutral.gray300}>
            {t('home.setAnniversary')}
          </Text>
        </View>
      </Card>
    );
  }

  return (
    <Card variant="filled" padding="lg" style={styles.card}>
      <View style={styles.container}>
        <View style={styles.heartRow}>
          <Animated.Text style={[styles.heart, heartAnimatedStyle]}>
            {'\u2764\uFE0F'}
          </Animated.Text>
        </View>

        <Animated.View style={[styles.countContainer, countAnimatedStyle]}>
          <Text variant="overline" color={colors.accent.rose}>
            {t('home.together')}
          </Text>
          <View style={styles.dayRow}>
            <Text
              variant="h1"
              color={colors.accent.gold}
              style={styles.dayNumber}
            >
              {dayCount.toLocaleString()}
            </Text>
            <Text variant="h3" color={colors.accent.goldLight}>
              {t('home.days')}
            </Text>
          </View>
          {partnerName && (
            <Text
              variant="bodySmall"
              color={colors.neutral.gray300}
              style={styles.partnerText}
            >
              {t('home.withPartner', { name: partnerName })}
            </Text>
          )}
        </Animated.View>

        <View style={styles.decorationRow}>
          <View style={[styles.dot, { backgroundColor: colors.accent.rose }]} />
          <View style={[styles.line, { backgroundColor: colors.accent.rose + '40' }]} />
          <Text style={styles.decorEmoji}>{'\u2728'}</Text>
          <View style={[styles.line, { backgroundColor: colors.accent.rose + '40' }]} />
          <View style={[styles.dot, { backgroundColor: colors.accent.rose }]} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.accent.rose + '20',
  },
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  heartRow: {
    marginBottom: spacing.xs,
  },
  heart: {
    fontSize: 28,
  },
  countContainer: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  dayNumber: {
    fontSize: typography.size['4xl'],
    fontWeight: typography.fontWeight.bold,
    letterSpacing: typography.letterSpacing.tight,
  },
  partnerText: {
    marginTop: spacing.xs,
  },
  decorationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  line: {
    width: 32,
    height: 1,
  },
  decorEmoji: {
    fontSize: 14,
  },
});
