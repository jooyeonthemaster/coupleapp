import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { Text } from '@components/ui';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import type { TarotCardData } from '../data/cards';

interface TarotCardProps {
  card: TarotCardData;
  isReversed: boolean;
  isRevealed?: boolean;
  onPress?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: { width: 90, height: 140, emoji: 28, title: 10 },
  md: { width: 120, height: 190, emoji: 40, title: 12 },
  lg: { width: 160, height: 250, emoji: 56, title: 14 },
};

export function TarotCardComponent({
  card,
  isReversed,
  isRevealed = false,
  onPress,
  size = 'md',
}: TarotCardProps) {
  const [revealed, setRevealed] = useState(isRevealed);
  const rotation = useSharedValue(isRevealed ? 180 : 0);
  const dim = SIZES[size];

  const handlePress = useCallback(() => {
    if (!revealed) {
      rotation.value = withTiming(180, {
        duration: 700,
        easing: Easing.inOut(Easing.cubic),
      });
      setRevealed(true);
    }
    onPress?.();
  }, [revealed, rotation, onPress]);

  const frontStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [0, 180]);
    return {
      transform: [
        { perspective: 1000 },
        { rotateY: `${rotateY}deg` },
      ],
      backfaceVisibility: 'hidden' as const,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [180, 360]);
    return {
      transform: [
        { perspective: 1000 },
        { rotateY: `${rotateY}deg` },
        ...(isReversed ? [{ rotate: '180deg' }] : []),
      ],
      backfaceVisibility: 'hidden' as const,
    };
  });

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.wrapper, { width: dim.width, height: dim.height }]}
      accessibilityRole="button"
      accessibilityLabel={revealed ? `${card.name}${isReversed ? ' reversed' : ''}` : 'Unrevealed tarot card'}
    >
      {/* Card back (face-down) */}
      <Animated.View
        style={[
          styles.card,
          styles.cardBack,
          { width: dim.width, height: dim.height },
          frontStyle,
        ]}
      >
        <View style={styles.backPattern}>
          <Text style={[styles.backStar, { fontSize: 24 }]}>{'\u2726'}</Text>
          <Text style={[styles.backStar, { fontSize: 16, marginTop: 4 }]}>{'\u2727'}</Text>
          <Text style={[styles.backStar, { fontSize: 24 }]}>{'\u2726'}</Text>
        </View>
      </Animated.View>

      {/* Card front (face-up) */}
      <Animated.View
        style={[
          styles.card,
          styles.cardFront,
          { width: dim.width, height: dim.height },
          backStyle,
        ]}
      >
        {isReversed && (
          <View style={styles.reversedBadge}>
            <Text variant="caption" color={colors.semantic.error} style={{ fontSize: 8 }}>
              REV
            </Text>
          </View>
        )}

        <Text style={{ fontSize: dim.emoji, lineHeight: dim.emoji + 4 }}>
          {card.emoji}
        </Text>

        <Text
          variant="caption"
          weight="semiBold"
          color={colors.accent.gold}
          align="center"
          numberOfLines={2}
          style={{ fontSize: dim.title, lineHeight: dim.title + 4 }}
        >
          {card.name}
        </Text>

        {card.arcana === 'major' && (
          <Text
            variant="caption"
            color={colors.neutral.gray400}
            style={{ fontSize: 9 }}
          >
            {card.number !== undefined ? romanize(card.number) : ''}
          </Text>
        )}

        {card.suit && (
          <Text
            variant="caption"
            color={colors.neutral.gray400}
            style={{ fontSize: 9 }}
          >
            {card.suit}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

function romanize(num: number): string {
  if (num === 0) return '0';
  const lookup: [number, string][] = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let result = '';
  let remaining = num;
  for (const [value, symbol] of lookup) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }
  return result;
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  card: {
    position: 'absolute',
    borderRadius: borders.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    ...shadows.md,
  },
  cardBack: {
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.thick,
    borderColor: colors.accent.goldDark,
  },
  cardFront: {
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderColor: colors.accent.gold,
    paddingHorizontal: spacing.sm,
  },
  backPattern: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  backStar: {
    color: colors.accent.goldDark,
  },
  reversedBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(232,107,107,0.15)',
    borderRadius: borders.radius.sm,
    paddingHorizontal: 4,
    paddingVertical: 1,
    transform: [{ rotate: '180deg' }],
  },
});
