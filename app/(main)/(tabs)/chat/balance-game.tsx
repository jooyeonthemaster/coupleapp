import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, {
  FadeInDown,
  FadeInUp,
  ZoomIn,
} from 'react-native-reanimated';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { Badge } from '@components/ui/Badge';
import { Avatar } from '@components/ui/Avatar';
import { Skeleton } from '@components/ui/Skeleton';
import { FadeIn } from '@components/animated/FadeIn';
import { BalanceGameCard } from '@features/communication/components/BalanceGameCard';
import { getBalanceGame, submitBalanceChoice } from '@services/api/communicationApi';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { fetchMany } from '@services/supabase/database';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import type { BalanceGame, BalanceGameChoice } from '@lib/types/communication';

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}

// Pseudo pet comments for game results
const matchComments = [
  'You two are seriously in sync today!',
  'A perfect match! Your hearts beat as one.',
  'Same wavelength detected. This is beautiful!',
  'Great minds think alike, and so do loving hearts.',
];

const diffComments = [
  'Opposites attract, and you two prove it!',
  'Different choices, same love. That is the magic.',
  'Variety is the spice of love! Embrace your differences.',
  'This just means more interesting conversations ahead.',
];

export default function BalanceGameScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const coupleId = couple?.id ?? '';
  const userId = user?.id ?? '';
  const today = getTodayDate();

  // Fetch today's game
  const {
    data: game,
    isLoading: isLoadingGame,
  } = useQuery({
    queryKey: ['balance-game', today],
    queryFn: async () => {
      const result = await getBalanceGame(today);
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    enabled: !!coupleId,
  });

  // Fetch choices for this game
  const {
    data: choices,
    isLoading: isLoadingChoices,
  } = useQuery({
    queryKey: ['balance-choices', game?.id, coupleId],
    queryFn: async () => {
      if (!game?.id) return [];
      const { data, error } = await fetchMany<BalanceGameChoice>(
        'balance_game_choices',
        {
          filters: [
            { column: 'game_id', operator: 'eq', value: game.id },
            { column: 'couple_id', operator: 'eq', value: coupleId },
          ],
          orderBy: 'created_at',
          ascending: true,
        },
      );
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: !!game?.id && !!coupleId,
  });

  // Derive my choice and partner choice
  const myChoice = useMemo(
    () => choices?.find((c) => c.user_id === userId)?.choice ?? null,
    [choices, userId],
  );

  const partnerChoice = useMemo(
    () => choices?.find((c) => c.user_id !== userId)?.choice ?? null,
    [choices, userId],
  );

  const bothChosen = myChoice !== null && partnerChoice !== null;
  const isMatched = bothChosen && myChoice === partnerChoice;

  // Submit choice mutation
  const submitMutation = useMutation({
    mutationFn: async (choice: 'a' | 'b') => {
      if (!game?.id) throw new Error('No game available');
      const result = await submitBalanceChoice(game.id, userId, coupleId, choice);
      if (result.error) throw new Error(result.error.message);
      return result.data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['balance-choices', game?.id, coupleId],
      });
    },
  });

  const handleSelect = useCallback(
    (choice: 'a' | 'b') => {
      if (!myChoice) {
        submitMutation.mutate(choice);
      }
    },
    [myChoice, submitMutation],
  );

  // Pet comment
  const petComment = useMemo(() => {
    if (!bothChosen || !game) return null;
    const hash = game.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    if (isMatched) {
      return matchComments[hash % matchComments.length];
    }
    return diffComments[hash % diffComments.length];
  }, [bothChosen, isMatched, game]);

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
              Balance Game
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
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

          {/* Loading state */}
          {(isLoadingGame || isLoadingChoices) ? (
            <View style={styles.skeletonContainer}>
              <Skeleton width="100%" height={140} borderRadius={borders.radius.xl} />
              <View style={styles.skeletonVs}>
                <Skeleton variant="circular" width={40} height={40} />
              </View>
              <Skeleton width="100%" height={140} borderRadius={borders.radius.xl} />
            </View>
          ) : game ? (
            <>
              {/* Game question */}
              <FadeIn delay={100}>
                <View style={styles.questionSection}>
                  <Text
                    variant="label"
                    color={colors.neutral.gray300}
                    align="center"
                    style={styles.wouldYouRather}
                  >
                    WOULD YOU RATHER...
                  </Text>
                  <Text
                    variant="h3"
                    color={colors.neutral.cream}
                    align="center"
                    style={styles.questionText}
                  >
                    {game.question}
                  </Text>
                  <Badge variant="default">{game.category}</Badge>
                </View>
              </FadeIn>

              {/* Game options */}
              <FadeIn delay={200}>
                <BalanceGameCard
                  optionA={game.option_a}
                  optionB={game.option_b}
                  myChoice={myChoice}
                  partnerChoice={partnerChoice}
                  onSelect={handleSelect}
                  disabled={submitMutation.isPending}
                />
              </FadeIn>

              {/* Waiting state */}
              {myChoice && !partnerChoice && (
                <Animated.View
                  entering={FadeInUp.delay(300).duration(400)}
                  style={styles.waitingSection}
                >
                  <View style={styles.waitingCard}>
                    <Text
                      variant="body"
                      color={colors.neutral.cream}
                      align="center"
                      weight="semiBold"
                    >
                      Choice locked in!
                    </Text>
                    <Text
                      variant="bodySmall"
                      color={colors.neutral.gray400}
                      align="center"
                    >
                      Waiting for your partner to make their pick...
                    </Text>
                  </View>
                </Animated.View>
              )}

              {/* Pet Comment */}
              {bothChosen && petComment && (
                <Animated.View
                  entering={FadeInUp.delay(1200).duration(500)}
                  style={styles.petSection}
                >
                  <View style={styles.petCommentCard}>
                    <Avatar
                      name="Mochi"
                      size="sm"
                      borderColor={colors.accent.jade}
                      showBorder
                    />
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

              {/* Daily counter */}
              <FadeIn delay={400}>
                <View style={styles.counterSection}>
                  <View style={styles.counterCard}>
                    <Text variant="caption" color={colors.neutral.gray400}>
                      Today&apos;s Game
                    </Text>
                    <View style={styles.counterRow}>
                      <View style={styles.counterItem}>
                        <Text
                          variant="h2"
                          color={colors.accent.gold}
                          align="center"
                        >
                          1
                        </Text>
                        <Text variant="caption" color={colors.neutral.gray400}>
                          played
                        </Text>
                      </View>
                      <View style={styles.counterDivider} />
                      <View style={styles.counterItem}>
                        <Text
                          variant="h2"
                          color={bothChosen ? colors.accent.jade : colors.neutral.gray500}
                          align="center"
                        >
                          {bothChosen ? (isMatched ? '100%' : '0%') : '--'}
                        </Text>
                        <Text variant="caption" color={colors.neutral.gray400}>
                          match rate
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              </FadeIn>
            </>
          ) : (
            <FadeIn>
              <View style={styles.noGameCard}>
                <Text variant="h3" color={colors.neutral.gray300} align="center">
                  No Game Today
                </Text>
                <Text
                  variant="body"
                  color={colors.neutral.gray400}
                  align="center"
                  style={styles.noGameSub}
                >
                  Check back tomorrow for a new balance game!
                </Text>
              </View>
            </FadeIn>
          )}

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </View>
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
    marginBottom: spacing.lg,
    letterSpacing: typography.letterSpacing.wide,
  },

  // Question section
  questionSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  wouldYouRather: {
    letterSpacing: typography.letterSpacing.wider,
  },
  questionText: {
    lineHeight: typography.size.xl * typography.lineHeight.normal,
    paddingHorizontal: spacing.md,
  },

  // No game state
  noGameCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    padding: spacing['2xl'],
    alignItems: 'center',
    marginTop: spacing['2xl'],
  },
  noGameSub: {
    marginTop: spacing.sm,
  },

  // Skeleton
  skeletonContainer: {
    gap: spacing.md,
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  skeletonVs: {
    marginVertical: -spacing.sm,
    zIndex: 10,
  },

  // Waiting
  waitingSection: {
    marginTop: spacing.xl,
  },
  waitingCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: borders.width.thin,
    borderColor: `${colors.accent.gold}25`,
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

  // Counter
  counterSection: {
    marginTop: spacing['2xl'],
  },
  counterCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.lg,
    borderWidth: borders.width.thin,
    borderColor: `${colors.neutral.gray600}30`,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  counterItem: {
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 80,
  },
  counterDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.neutral.gray600,
  },

  bottomSpacer: {
    height: spacing['4xl'],
  },
});
