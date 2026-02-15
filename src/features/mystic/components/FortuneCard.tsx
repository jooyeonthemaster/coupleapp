import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { Text } from '@components/ui';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';

interface FortuneCardProps {
  overallScore: number;
  luckyColor: string;
  luckyNumber: number;
  luckyEmoji?: string;
  date: string;
  onFlip?: () => void;
}

function StarRating({ score, maxStars = 5 }: { score: number; maxStars?: number }) {
  const starsToShow = Math.round((score / 100) * maxStars);
  return (
    <View style={starStyles.container}>
      {Array.from({ length: maxStars }).map((_, i) => (
        <Text
          key={i}
          style={[
            starStyles.star,
            { opacity: i < starsToShow ? 1 : 0.25 },
          ]}
        >
          {i < starsToShow ? '\u2605' : '\u2606'}
        </Text>
      ))}
    </View>
  );
}

const starStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
  },
  star: {
    fontSize: 28,
    color: colors.accent.gold,
  },
});

export function FortuneCard({
  overallScore,
  luckyColor,
  luckyNumber,
  luckyEmoji = '🍀',
  date,
  onFlip,
}: FortuneCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const rotation = useSharedValue(0);
  const cardScale = useSharedValue(0.9);

  useEffect(() => {
    cardScale.value = withDelay(
      200,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.back(1.2)) }),
    );
  }, [cardScale]);

  const handleFlip = () => {
    const target = isFlipped ? 0 : 180;
    rotation.value = withTiming(target, {
      duration: 600,
      easing: Easing.inOut(Easing.cubic),
    });
    setIsFlipped(!isFlipped);
    onFlip?.();
  };

  const frontStyle = useAnimatedStyle(() => {
    const rotate = interpolate(rotation.value, [0, 180], [0, 180]);
    return {
      transform: [
        { perspective: 1200 },
        { rotateY: `${rotate}deg` },
        { scale: cardScale.value },
      ],
      backfaceVisibility: 'hidden' as const,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotate = interpolate(rotation.value, [0, 180], [180, 360]);
    return {
      transform: [
        { perspective: 1200 },
        { rotateY: `${rotate}deg` },
        { scale: cardScale.value },
      ],
      backfaceVisibility: 'hidden' as const,
    };
  });

  return (
    <Pressable onPress={handleFlip} style={styles.wrapper}>
      {/* Front side: mystical card back */}
      <Animated.View style={[styles.card, styles.cardFront, frontStyle]}>
        <View style={styles.cardPattern}>
          <Text style={styles.bigEmoji}>{luckyEmoji}</Text>
          <Text variant="h3" color={colors.accent.gold} align="center">
            Daily Fortune
          </Text>
          <Text variant="bodySmall" color={colors.neutral.gray300} align="center">
            {date}
          </Text>
          <Text
            variant="caption"
            color={colors.accent.goldLight}
            align="center"
            style={styles.tapHint}
          >
            Tap to reveal
          </Text>
        </View>
      </Animated.View>

      {/* Back side: fortune details */}
      <Animated.View style={[styles.card, styles.cardBack, backStyle]}>
        <Text variant="bodySmall" color={colors.neutral.gray400} align="center">
          {date}
        </Text>

        <StarRating score={overallScore} />

        <Text variant="h2" color={colors.accent.gold} align="center">
          {overallScore}
        </Text>
        <Text variant="caption" color={colors.neutral.gray300} align="center">
          out of 100
        </Text>

        <View style={styles.luckyRow}>
          <View style={styles.luckyItem}>
            <View
              style={[
                styles.colorSwatch,
                { backgroundColor: luckyColor },
              ]}
            />
            <Text variant="caption" color={colors.neutral.gray300}>
              Lucky Color
            </Text>
          </View>

          <View style={styles.luckyItem}>
            <Text variant="h3" color={colors.accent.rose}>
              {luckyNumber}
            </Text>
            <Text variant="caption" color={colors.neutral.gray300}>
              Lucky Number
            </Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: 280,
    borderRadius: borders.radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    ...shadows.lg,
  },
  cardFront: {
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.base,
    borderColor: colors.accent.goldDark,
  },
  cardBack: {
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderColor: colors.accent.gold,
  },
  cardPattern: {
    alignItems: 'center',
    gap: spacing.md,
  },
  bigEmoji: {
    fontSize: 48,
  },
  tapHint: {
    marginTop: spacing.md,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: spacing['2xl'],
    marginTop: spacing.sm,
  },
  luckyItem: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: borders.radius.full,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
  },
});
