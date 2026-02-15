import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen } from '@components/layout/Screen';
import { TabScreenHeader } from '@components/layout/TabScreenHeader';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Avatar } from '@components/ui/Avatar';
import { Skeleton } from '@components/ui/Skeleton';
import { FadeIn } from '@components/animated/FadeIn';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useTranslation } from 'react-i18next';
import { getChatMessages } from '@services/api/communicationApi';
import { getDailyQuestion } from '@services/api/communicationApi';
import { getBalanceGame } from '@services/api/communicationApi';

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}

export default function ChatHubScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const partner = useCoupleStore((s) => s.partner);
  const coupleId = couple?.id ?? '';
  const today = getTodayDate();

  // Fetch latest chat preview
  const { data: chatPreview, isLoading: chatLoading } = useQuery({
    queryKey: ['chat-preview', coupleId],
    queryFn: async () => {
      const result = await getChatMessages(coupleId, { page: 1, pageSize: 1 });
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    enabled: !!coupleId,
  });

  // Fetch daily question preview
  const { data: questionData, isLoading: questionLoading } = useQuery({
    queryKey: ['question-preview', today],
    queryFn: async () => {
      const result = await getDailyQuestion(today);
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    enabled: !!coupleId,
  });

  // Fetch balance game preview
  const { data: gameData, isLoading: gameLoading } = useQuery({
    queryKey: ['game-preview', today],
    queryFn: async () => {
      const result = await getBalanceGame(today);
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    enabled: !!coupleId,
  });

  const unreadCount = useMemo(() => {
    if (!chatPreview?.data.length) return 0;
    return chatPreview.data.filter(
      (m) => !m.is_read && m.sender_id !== user?.id,
    ).length;
  }, [chatPreview, user?.id]);

  const lastMessage = chatPreview?.data?.[0];

  return (
    <Screen
      scrollable
      edges={['top', 'left', 'right']}
      stickyHeader={
        <TabScreenHeader
          title={t('chat.communication')}
          subtitle={t('chat.stayConnected')}
          accentColor={colors.accent.goldLight}
        />
      }
    >
      <View style={styles.container}>

        {/* Couple Chat Card */}
        <FadeIn delay={100}>
          <Card
            variant="elevated"
            onPress={() => router.push('/(main)/(tabs)/chat/couple-chat')}
            padding="lg"
            style={styles.sectionCard}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <View style={styles.iconCircle}>
                  <Text variant="body" color={colors.accent.gold}>
                    {'\uD83D\uDCAC'}
                  </Text>
                </View>
                <Text variant="h3" color={colors.neutral.cream}>
                  {t('chat.coupleChat')}
                </Text>
              </View>
              {unreadCount > 0 && (
                <Badge variant="error">{`${unreadCount} ${t('chat.newBadge')}`}</Badge>
              )}
            </View>

            {chatLoading ? (
              <View style={styles.previewSkeleton}>
                <Skeleton width="80%" height={14} />
                <Skeleton width="50%" height={12} />
              </View>
            ) : lastMessage ? (
              <View style={styles.chatPreview}>
                <View style={styles.previewRow}>
                  <Avatar
                    source={
                      lastMessage.sender_id === user?.id
                        ? user?.avatar_url ?? undefined
                        : partner?.avatar_url ?? undefined
                    }
                    name={
                      lastMessage.sender_id === user?.id
                        ? user?.name
                        : partner?.name ?? 'Partner'
                    }
                    size="sm"
                  />
                  <View style={styles.previewText}>
                    <Text
                      variant="bodySmall"
                      color={colors.neutral.gray200}
                      numberOfLines={1}
                    >
                      {lastMessage.sender_id === user?.id ? t('chat.youPrefix') : ''}
                      {lastMessage.content}
                    </Text>
                    <Text variant="caption" color={colors.neutral.gray400}>
                      {new Date(lastMessage.created_at).toLocaleTimeString(
                        'en-US',
                        { hour: 'numeric', minute: '2-digit' },
                      )}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <Text variant="bodySmall" color={colors.neutral.gray400}>
                {t('chat.startFirstConversation')}
              </Text>
            )}

            <View style={styles.cardArrow}>
              <Text variant="body" color={colors.neutral.gray400}>
                {'\u203A'}
              </Text>
            </View>
          </Card>
        </FadeIn>

        {/* Daily Question Card */}
        <FadeIn delay={200}>
          <Card
            variant="elevated"
            onPress={() => router.push('/(main)/(tabs)/chat/daily-question')}
            padding="lg"
            style={styles.sectionCard}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <View style={[styles.iconCircle, styles.iconCircleRose]}>
                  <Text variant="body" color={colors.accent.rose}>
                    {'\u2753'}
                  </Text>
                </View>
                <Text variant="h3" color={colors.neutral.cream}>
                  {t('chat.dailyQuestion')}
                </Text>
              </View>
              <Badge variant="default">{t('common.today')}</Badge>
            </View>

            {questionLoading ? (
              <View style={styles.previewSkeleton}>
                <Skeleton width="90%" height={14} />
                <Skeleton width="60%" height={12} />
              </View>
            ) : questionData ? (
              <View style={styles.questionPreview}>
                <Text
                  variant="body"
                  color={colors.neutral.gray200}
                  numberOfLines={2}
                  style={styles.questionPreviewText}
                >
                  {questionData.question}
                </Text>
                <Badge variant="default" size="sm">
                  {questionData.category}
                </Badge>
              </View>
            ) : (
              <Text variant="bodySmall" color={colors.neutral.gray400}>
                {t('chat.noQuestionToday')}
              </Text>
            )}

            <View style={styles.cardArrow}>
              <Text variant="body" color={colors.neutral.gray400}>
                {'\u203A'}
              </Text>
            </View>
          </Card>
        </FadeIn>

        {/* Balance Game Card */}
        <FadeIn delay={300}>
          <Card
            variant="elevated"
            onPress={() => router.push('/(main)/(tabs)/chat/balance-game')}
            padding="lg"
            style={styles.sectionCard}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <View style={[styles.iconCircle, styles.iconCircleJade]}>
                  <Text variant="body" color={colors.accent.jade}>
                    {'\u2696\uFE0F'}
                  </Text>
                </View>
                <Text variant="h3" color={colors.neutral.cream}>
                  {t('chat.balanceGame')}
                </Text>
              </View>
              <Badge variant="success">{t('chat.play')}</Badge>
            </View>

            {gameLoading ? (
              <View style={styles.previewSkeleton}>
                <Skeleton width="85%" height={14} />
                <Skeleton width="55%" height={12} />
              </View>
            ) : gameData ? (
              <View style={styles.gamePreview}>
                <Text
                  variant="bodySmall"
                  color={colors.neutral.gray200}
                  numberOfLines={1}
                >
                  {t('chat.wouldYouRather')}
                </Text>
                <View style={styles.gameOptionsPreview}>
                  <View style={styles.gameOptionChip}>
                    <Text variant="caption" color={colors.accent.gold} numberOfLines={1}>
                      A: {gameData.option_a}
                    </Text>
                  </View>
                  <Text variant="caption" color={colors.neutral.gray500}>
                    vs
                  </Text>
                  <View style={styles.gameOptionChip}>
                    <Text variant="caption" color={colors.accent.rose} numberOfLines={1}>
                      B: {gameData.option_b}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <Text variant="bodySmall" color={colors.neutral.gray400}>
                {t('chat.noGameToday')}
              </Text>
            )}

            <View style={styles.cardArrow}>
              <Text variant="body" color={colors.neutral.gray400}>
                {'\u203A'}
              </Text>
            </View>
          </Card>
        </FadeIn>

        {/* Bottom spacer for tab bar */}
        <View style={styles.bottomSpacer} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.base,
  },
  header: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xs,
  },
  headerSubtitle: {
    marginTop: spacing.xs,
  },

  // Section cards
  sectionCard: {
    marginBottom: spacing.base,
    position: 'relative',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.accent.gold}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleRose: {
    backgroundColor: `${colors.accent.rose}15`,
  },
  iconCircleJade: {
    backgroundColor: `${colors.accent.jade}15`,
  },
  cardArrow: {
    position: 'absolute',
    right: spacing.base,
    top: '50%',
    marginTop: -10,
    opacity: 0.5,
  },

  // Chat preview
  chatPreview: {
    marginTop: spacing.xs,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  previewText: {
    flex: 1,
    gap: spacing.xs,
  },
  previewSkeleton: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },

  // Question preview
  questionPreview: {
    gap: spacing.sm,
  },
  questionPreviewText: {
    lineHeight: typography.size.base * typography.lineHeight.normal,
  },

  // Game preview
  gamePreview: {
    gap: spacing.sm,
  },
  gameOptionsPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  gameOptionChip: {
    backgroundColor: `${colors.primary.navyMedium}`,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.sm,
    maxWidth: '40%',
  },

  bottomSpacer: {
    height: spacing['4xl'],
  },
});
