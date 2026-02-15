import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  Easing,
  FadeIn as RFadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import { Text } from '@components/ui/Text';
import { Badge } from '@components/ui/Badge';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import type { DailyQuestion, DailyQuestionAnswer } from '@lib/types/communication';

interface DailyQuestionCardProps {
  question: DailyQuestion;
  myAnswer: DailyQuestionAnswer | null;
  partnerAnswer: DailyQuestionAnswer | null;
  bothAnswered: boolean;
  variant?: 'full' | 'preview';
}

export function DailyQuestionCard({
  question,
  myAnswer,
  partnerAnswer,
  bothAnswered,
  variant = 'full',
}: DailyQuestionCardProps) {
  const revealProgress = useSharedValue(0);
  const glowPulse = useSharedValue(0);

  // Trigger reveal animation when both have answered
  useEffect(() => {
    if (bothAnswered) {
      revealProgress.value = withDelay(
        300,
        withSpring(1, { damping: 18, stiffness: 120 }),
      );
    }
  }, [bothAnswered, revealProgress]);

  // Subtle glow pulse on the card border
  useEffect(() => {
    glowPulse.value = withSequence(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
    );
  }, [glowPulse]);

  const revealStyle = useAnimatedStyle(() => ({
    opacity: revealProgress.value,
    transform: [
      { translateY: (1 - revealProgress.value) * 20 },
      { scale: 0.95 + revealProgress.value * 0.05 },
    ],
  }));

  if (variant === 'preview') {
    return (
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <Badge variant="default">{question.category}</Badge>
          {!myAnswer && (
            <View style={styles.newDot} />
          )}
        </View>
        <Text
          variant="body"
          color={colors.neutral.cream}
          numberOfLines={2}
          style={styles.previewQuestion}
        >
          {question.question}
        </Text>
        <Text variant="caption" color={colors.neutral.gray400}>
          {bothAnswered
            ? 'Both answered -- Tap to see!'
            : myAnswer
              ? 'Waiting for partner...'
              : 'Tap to answer'}
        </Text>
      </View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(500).springify()}
      style={styles.fullCard}
    >
      {/* Decorative corner elements */}
      <View style={styles.cornerTL} />
      <View style={styles.cornerTR} />
      <View style={styles.cornerBL} />
      <View style={styles.cornerBR} />

      {/* Category badge */}
      <View style={styles.categoryRow}>
        <Badge variant="default">{question.category}</Badge>
      </View>

      {/* Question text */}
      <Text
        variant="h3"
        color={colors.neutral.cream}
        align="center"
        style={styles.questionText}
      >
        {question.question}
      </Text>

      {/* Answer status indicator */}
      {!bothAnswered && (
        <View style={styles.statusRow}>
          <View style={styles.statusDots}>
            <View
              style={[
                styles.statusDot,
                myAnswer ? styles.statusDotFilled : styles.statusDotEmpty,
              ]}
            />
            <View style={styles.statusConnector} />
            <View
              style={[
                styles.statusDot,
                partnerAnswer ? styles.statusDotFilled : styles.statusDotEmpty,
              ]}
            />
          </View>
          <Text variant="caption" color={colors.neutral.gray300}>
            {myAnswer
              ? 'Waiting for your partner to answer...'
              : 'Both need to answer to reveal'}
          </Text>
        </View>
      )}

      {/* Reveal section: both answers side by side */}
      {bothAnswered && (
        <Animated.View style={[styles.revealContainer, revealStyle]}>
          <View style={styles.answersRow}>
            <View style={styles.answerColumn}>
              <Text
                variant="label"
                color={colors.accent.rose}
                align="center"
                style={styles.answerLabel}
              >
                YOU
              </Text>
              <View style={styles.answerBubbleMe}>
                <Text
                  variant="body"
                  color={colors.neutral.white}
                  align="center"
                >
                  {myAnswer?.answer}
                </Text>
              </View>
            </View>

            <View style={styles.answerDivider}>
              <View style={styles.heartIcon}>
                <Text
                  variant="body"
                  color={colors.accent.rose}
                  style={styles.heartText}
                >
                  {'\u2665'}
                </Text>
              </View>
            </View>

            <View style={styles.answerColumn}>
              <Text
                variant="label"
                color={colors.accent.jade}
                align="center"
                style={styles.answerLabel}
              >
                PARTNER
              </Text>
              <View style={styles.answerBubblePartner}>
                <Text
                  variant="body"
                  color={colors.neutral.cream}
                  align="center"
                >
                  {partnerAnswer?.answer}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const CORNER_SIZE = 20;
const CORNER_THICKNESS = 2;

const cornerBase: Record<string, number | string> = {
  position: 'absolute' as const,
  width: CORNER_SIZE,
  height: CORNER_SIZE,
};

const styles = StyleSheet.create({
  // Preview variant
  previewCard: {
    gap: spacing.sm,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  previewQuestion: {
    lineHeight: typography.size.base * typography.lineHeight.normal,
  },
  newDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent.rose,
  },

  // Full variant
  fullCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.gold}30`,
    padding: spacing.xl,
    paddingVertical: spacing['2xl'],
    ...shadows.lg,
    position: 'relative',
    overflow: 'visible',
  },
  cornerTL: {
    ...cornerBase,
    top: -1,
    left: -1,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderColor: colors.accent.gold,
    borderTopLeftRadius: borders.radius.xl,
  } as any,
  cornerTR: {
    ...cornerBase,
    top: -1,
    right: -1,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderColor: colors.accent.gold,
    borderTopRightRadius: borders.radius.xl,
  } as any,
  cornerBL: {
    ...cornerBase,
    bottom: -1,
    left: -1,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderColor: colors.accent.gold,
    borderBottomLeftRadius: borders.radius.xl,
  } as any,
  cornerBR: {
    ...cornerBase,
    bottom: -1,
    right: -1,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderColor: colors.accent.gold,
    borderBottomRightRadius: borders.radius.xl,
  } as any,

  categoryRow: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  questionText: {
    lineHeight: typography.size.xl * typography.lineHeight.relaxed,
    paddingHorizontal: spacing.sm,
  },

  // Status indicator
  statusRow: {
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  statusDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusDotFilled: {
    backgroundColor: colors.accent.gold,
  },
  statusDotEmpty: {
    borderWidth: borders.width.thick,
    borderColor: colors.neutral.gray400,
    backgroundColor: 'transparent',
  },
  statusConnector: {
    width: 24,
    height: 2,
    backgroundColor: colors.neutral.gray600,
    borderRadius: 1,
  },

  // Reveal section
  revealContainer: {
    marginTop: spacing.xl,
  },
  answersRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  answerColumn: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  answerLabel: {
    letterSpacing: typography.letterSpacing.wider,
  },
  answerBubbleMe: {
    backgroundColor: colors.accent.gold,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    width: '100%',
    ...shadows.sm,
  },
  answerBubblePartner: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.jade}40`,
    padding: spacing.base,
    width: '100%',
  },
  answerDivider: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.xl,
  },
  heartIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.accent.rose}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartText: {
    fontSize: 14,
  },
});
