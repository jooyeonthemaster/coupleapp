import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { Text } from '@components/ui/Text';
import { Skeleton } from '@components/ui/Skeleton';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { useTranslation } from 'react-i18next';

interface FortuneCardProps {
  fortune?: {
    emoji: string;
    score: number;
    summary: string;
    category: string;
  } | null;
  isLoading?: boolean;
}

const defaultFortune = {
  emoji: '\u2728',
  score: 4,
  summary: 'A day full of warm connections and unexpected joy awaits you both.',
  category: 'Love',
};

function StarRating({ score, max = 5 }: { score: number; max?: number }) {
  return (
    <View style={starStyles.container} accessibilityLabel={`${score} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => (
        <Text
          key={i}
          style={starStyles.star}
          color={i < score ? colors.accent.gold : colors.neutral.gray500}
        >
          {i < score ? '\u2605' : '\u2606'}
        </Text>
      ))}
    </View>
  );
}

const starStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 2,
  },
  star: {
    fontSize: 14,
  },
});

export function FortuneCard({ fortune, isLoading = false }: FortuneCardProps) {
  const { t } = useTranslation();
  const shimmer = useSharedValue(0);
  const data = fortune ?? defaultFortune;

  useEffect(() => {
    shimmer.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [shimmer]);

  const glowStyle = useAnimatedStyle(() => {
    const opacity = interpolate(shimmer.value, [0, 1], [0.3, 0.7]);
    return { opacity };
  });

  const handlePress = () => {
    router.push('/(main)/(tabs)/mystic');
  };

  if (isLoading) {
    return (
      <View style={styles.wrapper}>
        <View style={[styles.card, { margin: 0 }]}>
          <View style={styles.header}>
            <Skeleton variant="circular" width={44} height={44} />
            <View style={[styles.headerText, { gap: spacing.sm }]}>
              <Skeleton width="50%" height={12} />
              <Skeleton width="40%" height={14} />
            </View>
          </View>
          <Skeleton width="100%" height={18} />
          <Skeleton width="70%" height={18} />
        </View>
      </View>
    );
  }

  return (
    <PressableScale
      onPress={handlePress}
      style={styles.wrapper}
      accessibilityRole="button"
      accessibilityLabel="Daily fortune card. Tap to see full fortune."
    >
      <Animated.View style={[styles.glowBorder, glowStyle]} />
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.emojiContainer}>
            <Text style={styles.emoji}>{data.emoji}</Text>
          </View>
          <View style={styles.headerText}>
            <Text variant="overline" color={colors.accent.goldLight}>
              {t('home.todaysFortune')}
            </Text>
            <StarRating score={data.score} />
          </View>
          <View style={styles.categoryBadge}>
            <Text variant="caption" color={colors.accent.gold} weight="semiBold">
              {data.category}
            </Text>
          </View>
        </View>

        <Text
          variant="body"
          color={colors.neutral.cream}
          style={styles.summary}
          numberOfLines={2}
        >
          {data.summary}
        </Text>

        <View style={styles.footer}>
          <Text variant="caption" color={colors.accent.goldDark}>
            Tap to see full reading {'\u2192'}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    borderRadius: borders.radius.xl,
    overflow: 'hidden',
  },
  glowBorder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.accent.gold,
    borderRadius: borders.radius.xl,
  },
  card: {
    margin: 1.5,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.xl - 1,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  emojiContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent.gold + '18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 22,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  categoryBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    backgroundColor: colors.accent.gold + '15',
    borderWidth: 1,
    borderColor: colors.accent.gold + '30',
  },
  summary: {
    lineHeight: 22,
  },
  footer: {
    alignItems: 'flex-end',
  },
});
