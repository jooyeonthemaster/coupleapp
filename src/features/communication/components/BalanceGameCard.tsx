import React, { useCallback, useEffect } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  interpolate,
  Extrapolation,
  FadeIn as RFadeIn,
  FadeInUp,
  ZoomIn,
} from 'react-native-reanimated';
import { Text } from '@components/ui/Text';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { animationConfig } from '@theme/animations';

type Choice = 'a' | 'b';

interface BalanceGameCardProps {
  optionA: string;
  optionB: string;
  myChoice: Choice | null;
  partnerChoice: Choice | null;
  onSelect: (choice: Choice) => void;
  disabled?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function BalanceGameCard({
  optionA,
  optionB,
  myChoice,
  partnerChoice,
  onSelect,
  disabled = false,
}: BalanceGameCardProps) {
  const bothChosen = myChoice !== null && partnerChoice !== null;
  const isMatched = bothChosen && myChoice === partnerChoice;

  const selectA = useSharedValue(0);
  const selectB = useSharedValue(0);
  const revealProgress = useSharedValue(0);
  const sparkle = useSharedValue(0);

  // Animate selection states
  useEffect(() => {
    if (myChoice === 'a') {
      selectA.value = withSpring(1, animationConfig.spring.bouncy);
      selectB.value = withSpring(0, animationConfig.spring.gentle);
    } else if (myChoice === 'b') {
      selectB.value = withSpring(1, animationConfig.spring.bouncy);
      selectA.value = withSpring(0, animationConfig.spring.gentle);
    }
  }, [myChoice, selectA, selectB]);

  // Reveal animation
  useEffect(() => {
    if (bothChosen) {
      revealProgress.value = withDelay(
        400,
        withSpring(1, { damping: 16, stiffness: 100 }),
      );
      if (isMatched) {
        sparkle.value = withDelay(
          800,
          withSequence(
            withTiming(1, { duration: 400 }),
            withTiming(0.7, { duration: 300 }),
            withTiming(1, { duration: 300 }),
          ),
        );
      }
    }
  }, [bothChosen, isMatched, revealProgress, sparkle]);

  const optionAStyle = useAnimatedStyle(() => {
    const scale = interpolate(selectA.value, [0, 1], [1, 1.02], Extrapolation.CLAMP);
    const borderWidth = interpolate(selectA.value, [0, 1], [1, 2.5], Extrapolation.CLAMP);
    return {
      transform: [{ scale }],
      borderWidth,
      borderColor: selectA.value > 0.5 ? colors.accent.gold : `${colors.neutral.gray600}80`,
    };
  });

  const optionBStyle = useAnimatedStyle(() => {
    const scale = interpolate(selectB.value, [0, 1], [1, 1.02], Extrapolation.CLAMP);
    const borderWidth = interpolate(selectB.value, [0, 1], [1, 2.5], Extrapolation.CLAMP);
    return {
      transform: [{ scale }],
      borderWidth,
      borderColor: selectB.value > 0.5 ? colors.accent.rose : `${colors.neutral.gray600}80`,
    };
  });

  const revealStyle = useAnimatedStyle(() => ({
    opacity: revealProgress.value,
    transform: [{ scale: 0.9 + revealProgress.value * 0.1 }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkle.value,
    transform: [{ scale: sparkle.value }],
  }));

  const handleSelectA = useCallback(() => {
    if (!disabled && !myChoice) onSelect('a');
  }, [disabled, myChoice, onSelect]);

  const handleSelectB = useCallback(() => {
    if (!disabled && !myChoice) onSelect('b');
  }, [disabled, myChoice, onSelect]);

  return (
    <View style={styles.container}>
      {/* Option A */}
      <AnimatedPressable
        onPress={handleSelectA}
        disabled={disabled || !!myChoice}
        style={[styles.optionCard, styles.optionA, optionAStyle]}
        accessibilityRole="button"
        accessibilityLabel={`Option A: ${optionA}`}
        accessibilityState={{ selected: myChoice === 'a' }}
      >
        <View style={styles.optionLabel}>
          <Text variant="label" color={colors.accent.gold}>
            A
          </Text>
        </View>
        <Text
          variant="body"
          weight="semiBold"
          color={colors.neutral.cream}
          align="center"
          style={styles.optionText}
        >
          {optionA}
        </Text>
        {myChoice === 'a' && (
          <Animated.View
            entering={ZoomIn.duration(300)}
            style={styles.selectedBadge}
          >
            <Text variant="caption" color={colors.neutral.white} weight="bold">
              YOUR PICK
            </Text>
          </Animated.View>
        )}
      </AnimatedPressable>

      {/* VS divider */}
      <View style={styles.vsDivider}>
        <View style={styles.vsCircle}>
          <Text variant="label" color={colors.neutral.cream}>
            VS
          </Text>
        </View>
      </View>

      {/* Option B */}
      <AnimatedPressable
        onPress={handleSelectB}
        disabled={disabled || !!myChoice}
        style={[styles.optionCard, styles.optionB, optionBStyle]}
        accessibilityRole="button"
        accessibilityLabel={`Option B: ${optionB}`}
        accessibilityState={{ selected: myChoice === 'b' }}
      >
        <View style={styles.optionLabel}>
          <Text variant="label" color={colors.accent.rose}>
            B
          </Text>
        </View>
        <Text
          variant="body"
          weight="semiBold"
          color={colors.neutral.cream}
          align="center"
          style={styles.optionText}
        >
          {optionB}
        </Text>
        {myChoice === 'b' && (
          <Animated.View
            entering={ZoomIn.duration(300)}
            style={[styles.selectedBadge, styles.selectedBadgeRose]}
          >
            <Text variant="caption" color={colors.neutral.white} weight="bold">
              YOUR PICK
            </Text>
          </Animated.View>
        )}
      </AnimatedPressable>

      {/* Result overlay */}
      {bothChosen && (
        <Animated.View style={[styles.resultOverlay, revealStyle]}>
          <View style={styles.resultCard}>
            {isMatched ? (
              <>
                <Animated.View style={[styles.sparkleContainer, sparkleStyle]}>
                  <Text variant="h2" align="center">
                    {'\u2728'}
                  </Text>
                </Animated.View>
                <Text
                  variant="h3"
                  color={colors.accent.gold}
                  align="center"
                  style={styles.resultTitle}
                >
                  Perfect Match!
                </Text>
                <Text
                  variant="body"
                  color={colors.neutral.gray300}
                  align="center"
                >
                  You both chose {myChoice === 'a' ? 'A' : 'B'} -- great minds think alike!
                </Text>
              </>
            ) : (
              <>
                <Text variant="h3" align="center" style={styles.resultEmoji}>
                  {'\uD83E\uDD14'}
                </Text>
                <Text
                  variant="h3"
                  color={colors.accent.jade}
                  align="center"
                  style={styles.resultTitle}
                >
                  Different Perspectives!
                </Text>
                <Text
                  variant="body"
                  color={colors.neutral.gray300}
                  align="center"
                >
                  You see the world differently, and that is beautiful.
                </Text>
              </>
            )}

            <View style={styles.resultChoices}>
              <View style={styles.resultChoiceItem}>
                <Text variant="caption" color={colors.accent.rose}>
                  YOU
                </Text>
                <View
                  style={[
                    styles.resultChoiceBubble,
                    myChoice === 'a' ? styles.choiceBubbleGold : styles.choiceBubbleRose,
                  ]}
                >
                  <Text
                    variant="bodySmall"
                    color={colors.neutral.white}
                    weight="semiBold"
                  >
                    {myChoice === 'a' ? 'A' : 'B'}
                  </Text>
                </View>
              </View>
              <View style={styles.resultChoiceItem}>
                <Text variant="caption" color={colors.accent.jade}>
                  PARTNER
                </Text>
                <View
                  style={[
                    styles.resultChoiceBubble,
                    partnerChoice === 'a' ? styles.choiceBubbleGold : styles.choiceBubbleRose,
                  ]}
                >
                  <Text
                    variant="bodySmall"
                    color={colors.neutral.white}
                    weight="semiBold"
                  >
                    {partnerChoice === 'a' ? 'A' : 'B'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    position: 'relative',
  },
  optionCard: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.xl,
    padding: spacing.xl,
    paddingVertical: spacing['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    ...shadows.md,
    position: 'relative',
  },
  optionA: {
    borderColor: `${colors.neutral.gray600}80`,
  },
  optionB: {
    borderColor: `${colors.neutral.gray600}80`,
  },
  optionLabel: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.primary.navyMedium}`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borders.width.base,
    borderColor: `${colors.neutral.gray600}60`,
  },
  optionText: {
    lineHeight: typography.size.base * typography.lineHeight.relaxed,
    paddingHorizontal: spacing.lg,
  },
  selectedBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: colors.accent.gold,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
  },
  selectedBadgeRose: {
    backgroundColor: colors.accent.rose,
  },

  // VS divider
  vsDivider: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -spacing.md,
    zIndex: 10,
  },
  vsCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.thick,
    borderColor: colors.neutral.gray600,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Result overlay
  resultOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: borders.radius.xl,
    padding: spacing.xl,
  },
  resultCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  sparkleContainer: {
    marginBottom: spacing.sm,
  },
  resultTitle: {
    marginBottom: spacing.xs,
  },
  resultEmoji: {
    fontSize: 40,
  },
  resultChoices: {
    flexDirection: 'row',
    gap: spacing['2xl'],
    marginTop: spacing.lg,
  },
  resultChoiceItem: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  resultChoiceBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  choiceBubbleGold: {
    backgroundColor: colors.accent.gold,
  },
  choiceBubbleRose: {
    backgroundColor: colors.accent.rose,
  },
});
