import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { Screen } from '@components/layout/Screen';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Avatar } from '@components/ui/Avatar';
import { Skeleton } from '@components/ui/Skeleton';
import { FadeIn } from '@components/animated/FadeIn';
import { DailyQuestionCard } from '@features/communication/components/DailyQuestionCard';
import { useDailyQuestion } from '@features/communication/hooks/useDailyQuestion';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';

export default function DailyQuestionScreen() {
  const router = useRouter();
  const [answerText, setAnswerText] = useState('');

  const {
    question,
    myAnswer,
    partnerAnswer,
    bothAnswered,
    submitAnswer,
    isSubmitting,
    petComment,
    history,
    isLoading,
    isLoadingHistory,
    today,
  } = useDailyQuestion();

  const handleSubmit = useCallback(() => {
    if (answerText.trim()) {
      submitAnswer(answerText.trim());
      setAnswerText('');
    }
  }, [answerText, submitAnswer]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const formattedDate = new Date(today).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Screen edges={['top', 'left', 'right']}>
      <KeyboardAvoid>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={handleBack}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={12}
            >
              <Text variant="h3" color={colors.neutral.cream}>
                {'\u2039'}
              </Text>
            </Pressable>
            <View style={styles.headerTitleArea}>
              <Text variant="h3" color={colors.neutral.cream}>
                Daily Question
              </Text>
            </View>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Date */}
            <FadeIn>
              <Text
                variant="bodySmall"
                color={colors.accent.gold}
                align="center"
                style={styles.dateText}
              >
                {formattedDate}
              </Text>
            </FadeIn>

            {/* Question Card */}
            {isLoading ? (
              <View style={styles.skeletonContainer}>
                <Skeleton width="100%" height={200} borderRadius={borders.radius.xl} />
              </View>
            ) : question ? (
              <FadeIn delay={100}>
                <DailyQuestionCard
                  question={question}
                  myAnswer={myAnswer}
                  partnerAnswer={partnerAnswer}
                  bothAnswered={bothAnswered}
                />
              </FadeIn>
            ) : (
              <FadeIn>
                <View style={styles.noQuestionCard}>
                  <Text variant="h3" color={colors.neutral.gray300} align="center">
                    No Question Today
                  </Text>
                  <Text
                    variant="body"
                    color={colors.neutral.gray400}
                    align="center"
                    style={styles.noQuestionSub}
                  >
                    Check back tomorrow for a new question!
                  </Text>
                </View>
              </FadeIn>
            )}

            {/* Answer Input Area */}
            {question && !myAnswer && (
              <Animated.View
                entering={FadeInDown.delay(300).duration(400)}
                style={styles.answerSection}
              >
                <Text
                  variant="label"
                  color={colors.neutral.gray300}
                  style={styles.answerLabel}
                >
                  YOUR ANSWER
                </Text>
                <View style={styles.answerInputContainer}>
                  <TextInput
                    style={styles.answerInput}
                    value={answerText}
                    onChangeText={setAnswerText}
                    placeholder="Share your thoughts..."
                    placeholderTextColor={colors.neutral.gray400}
                    selectionColor={colors.accent.gold}
                    cursorColor={colors.accent.gold}
                    multiline
                    maxLength={500}
                    textAlignVertical="top"
                    accessibilityLabel="Your answer"
                    accessibilityHint="Type your answer to the daily question"
                  />
                  <Text
                    variant="caption"
                    color={colors.neutral.gray500}
                    style={styles.charCount}
                  >
                    {answerText.length}/500
                  </Text>
                </View>
                <Button
                  onPress={handleSubmit}
                  disabled={!answerText.trim()}
                  loading={isSubmitting}
                  fullWidth
                >
                  Submit Answer
                </Button>
              </Animated.View>
            )}

            {/* Waiting for partner */}
            {myAnswer && !partnerAnswer && (
              <Animated.View
                entering={FadeInUp.delay(200).duration(400)}
                style={styles.waitingSection}
              >
                <View style={styles.waitingCard}>
                  <Text
                    variant="body"
                    color={colors.neutral.gray300}
                    align="center"
                  >
                    Your answer has been submitted!
                  </Text>
                  <View style={styles.waitingDots}>
                    <View style={[styles.waitDot, styles.waitDotActive]} />
                    <View style={styles.waitDotConnector} />
                    <View style={styles.waitDot} />
                  </View>
                  <Text
                    variant="bodySmall"
                    color={colors.neutral.gray400}
                    align="center"
                  >
                    Waiting for your partner to answer...
                  </Text>
                </View>
              </Animated.View>
            )}

            {/* Pet Comment */}
            {bothAnswered && petComment && (
              <Animated.View
                entering={FadeInUp.delay(800).duration(500)}
                style={styles.petSection}
              >
                <View style={styles.petCommentCard}>
                  <Avatar name="Mochi" size="sm" borderColor={colors.accent.jade} showBorder />
                  <View style={styles.petCommentBubble}>
                    <Text
                      variant="bodySmall"
                      color={colors.accent.jade}
                      style={styles.petCommentText}
                    >
                      {petComment}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            )}

            {/* History section */}
            <View style={styles.historySection}>
              <Text
                variant="label"
                color={colors.neutral.gray300}
                style={styles.historyTitle}
              >
                PAST QUESTIONS
              </Text>

              {isLoadingHistory ? (
                <View style={styles.historySkeleton}>
                  {[1, 2, 3].map((i) => (
                    <Skeleton
                      key={i}
                      width="100%"
                      height={60}
                      borderRadius={borders.radius.md}
                    />
                  ))}
                </View>
              ) : history.length > 0 ? (
                <View style={styles.historyList}>
                  {history.map((item, index) => (
                    <FadeIn key={item.id} delay={index * 50}>
                      <View style={styles.historyItem}>
                        <View style={styles.historyDate}>
                          <Text
                            variant="caption"
                            color={colors.accent.gold}
                            weight="semiBold"
                          >
                            {new Date(item.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </Text>
                        </View>
                        <View style={styles.historyContent}>
                          <Text
                            variant="bodySmall"
                            color={colors.neutral.gray200}
                            numberOfLines={2}
                          >
                            {item.question}
                          </Text>
                          <Badge variant="default" size="sm">
                            {item.category}
                          </Badge>
                        </View>
                      </View>
                    </FadeIn>
                  ))}
                </View>
              ) : (
                <Text
                  variant="bodySmall"
                  color={colors.neutral.gray500}
                  align="center"
                  style={styles.emptyHistory}
                >
                  Past questions will appear here
                </Text>
              )}
            </View>

            <View style={styles.bottomSpacer} />
          </ScrollView>
        </View>
      </KeyboardAvoid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: borders.width.thin,
    borderBottomColor: `${colors.neutral.gray600}40`,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleArea: {
    flex: 1,
    alignItems: 'center',
  },
  headerSpacer: {
    width: 36,
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.base,
    paddingTop: spacing.lg,
  },

  dateText: {
    marginBottom: spacing.xl,
    letterSpacing: typography.letterSpacing.wide,
  },

  // No question fallback
  noQuestionCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    padding: spacing['2xl'],
    alignItems: 'center',
  },
  noQuestionSub: {
    marginTop: spacing.sm,
  },

  // Answer section
  answerSection: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  answerLabel: {
    paddingLeft: spacing.xs,
  },
  answerInputContainer: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    borderColor: `${colors.neutral.gray600}80`,
    overflow: 'hidden',
  },
  answerInput: {
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
    paddingBottom: spacing.sm,
    minHeight: 100,
    maxHeight: 180,
    lineHeight: typography.size.base * typography.lineHeight.normal,
  },
  charCount: {
    textAlign: 'right',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
  },

  // Waiting state
  waitingSection: {
    marginTop: spacing.xl,
  },
  waitingCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: borders.width.thin,
    borderColor: `${colors.accent.gold}20`,
  },
  waitingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  waitDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: borders.width.thick,
    borderColor: colors.neutral.gray400,
    backgroundColor: 'transparent',
  },
  waitDotActive: {
    backgroundColor: colors.accent.gold,
    borderColor: colors.accent.gold,
  },
  waitDotConnector: {
    width: 28,
    height: 2,
    backgroundColor: colors.neutral.gray600,
    borderRadius: 1,
  },

  // Pet comment
  petSection: {
    marginTop: spacing.xl,
  },
  petCommentCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.base,
  },
  petCommentBubble: {
    flex: 1,
    backgroundColor: `${colors.accent.jade}12`,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.jade}30`,
    padding: spacing.base,
  },
  petCommentText: {
    fontStyle: 'italic',
    lineHeight: typography.size.sm * typography.lineHeight.relaxed,
  },

  // History
  historySection: {
    marginTop: spacing['2xl'],
  },
  historyTitle: {
    marginBottom: spacing.md,
    paddingLeft: spacing.xs,
  },
  historySkeleton: {
    gap: spacing.sm,
  },
  historyList: {
    gap: spacing.sm,
  },
  historyItem: {
    flexDirection: 'row',
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.md,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: borders.width.thin,
    borderColor: `${colors.neutral.gray600}30`,
  },
  historyDate: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyContent: {
    flex: 1,
    gap: spacing.sm,
  },
  emptyHistory: {
    paddingVertical: spacing.xl,
  },
  skeletonContainer: {
    paddingHorizontal: spacing.sm,
  },
  bottomSpacer: {
    height: spacing['4xl'],
  },
});
