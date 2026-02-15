import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text, Card } from '@components/ui';
import { PressableScale, FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { getDailyFortune } from '@services/api/mysticApi';
import { UsageLimitBanner } from '@features/shop/components/UsageLimitBanner';
import { useUsageLimit } from '@features/shop/hooks/useUsageLimit';

function ScoreBar({ label, score, color, delay }: { label: string; score: number; color: string; delay: number }) {
  const width = useSharedValue(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      width.value = withTiming(score, { duration: 800, easing: Easing.out(Easing.cubic) });
    }, delay);
    return () => clearTimeout(timeout);
  }, [width, score, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  return (
    <View style={styles.scoreRow}>
      <Text variant="bodySmall" color={colors.neutral.gray300} style={styles.scoreLabel}>
        {label}
      </Text>
      <View style={styles.scoreTrack}>
        <Animated.View style={[styles.scoreFill, { backgroundColor: color }, animatedStyle]} />
      </View>
      <Text variant="bodySmall" weight="bold" color={color} style={styles.scoreValue}>
        {score}
      </Text>
    </View>
  );
}

export default function FortuneScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const { checkLimit } = useUsageLimit();

  const [fortune, setFortune] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const usageInfo = checkLimit('daily_fortune');

  const loadFortune = useCallback(async () => {
    if (!user?.id) return;
    const today = new Date().toISOString().split('T')[0];

    try {
      setLoading(true);
      setError(null);
      const { data, error: apiError } = await getDailyFortune(user.id, today);
      if (apiError) {
        setError(apiError.message);
      } else if (data) {
        setFortune(data as any);
      }
    } catch {
      setError(t('mystic.fortuneError'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadFortune();
  }, [loadFortune]);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      {/* Nav header */}
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>{t('mystic.dailyFortune')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <UsageLimitBanner feature="daily_fortune" usage={usageInfo} />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent.gold} />
          <Text variant="body" color={colors.neutral.gray400}>
            {t('mystic.readingStars')}
          </Text>
        </View>
      ) : error ? (
        <FadeIn style={styles.errorContainer}>
          <Ionicons name="cloud-offline" size={48} color={colors.neutral.gray500} />
          <Text variant="body" color={colors.neutral.gray400} align="center">
            {error}
          </Text>
          <PressableScale onPress={loadFortune} style={styles.retryBtn}>
            <Text variant="bodySmall" weight="semiBold" color={colors.accent.gold}>
              {t('actions.retry')}
            </Text>
          </PressableScale>
        </FadeIn>
      ) : fortune ? (
        <>
          {/* Main score */}
          <FadeIn style={styles.mainScoreSection}>
            <Text style={styles.fortuneEmoji}>
              {fortune.emoji ?? '✨'}
            </Text>
            <View style={styles.scoreCircle}>
              <Text variant="h1" weight="bold" color={colors.accent.gold}>
                {fortune.overall_score ?? fortune.overallScore ?? '--'}
              </Text>
              <Text variant="caption" color={colors.neutral.gray400}>
                / 100
              </Text>
            </View>
          </FadeIn>

          {/* Summary */}
          <FadeIn delay={200}>
            <Card variant="filled" padding="lg" style={styles.summaryCard}>
              <Text variant="body" color={colors.neutral.cream} style={styles.summaryText}>
                {fortune.summary ?? fortune.advice ?? 'Your stars are aligned today.'}
              </Text>
            </Card>
          </FadeIn>

          {/* Sub-scores */}
          <FadeIn delay={400} style={styles.scoresSection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionTitle}>
              {t('mystic.detailedScores')}
            </Text>
            <ScoreBar
              label={t('mystic.love')}
              score={fortune.love_score ?? fortune.loveScore ?? 75}
              color={colors.accent.rose}
              delay={500}
            />
            <ScoreBar
              label={t('mystic.communication')}
              score={fortune.communication_score ?? fortune.communicationScore ?? 70}
              color={colors.accent.jade}
              delay={600}
            />
            <ScoreBar
              label={t('mystic.activity')}
              score={fortune.activity_score ?? fortune.activityScore ?? 80}
              color={colors.accent.gold}
              delay={700}
            />
          </FadeIn>

          {/* Advice */}
          {fortune.advice && (
            <FadeIn delay={800}>
              <Card variant="outlined" padding="base" style={styles.adviceCard}>
                <View style={styles.adviceHeader}>
                  <Ionicons name="bulb" size={18} color={colors.accent.gold} />
                  <Text variant="bodySmall" weight="semiBold" color={colors.accent.goldLight}>
                    {t('mystic.todaysAdvice')}
                  </Text>
                </View>
                <Text variant="body" color={colors.neutral.gray200}>
                  {fortune.advice}
                </Text>
              </Card>
            </FadeIn>
          )}

          {/* Lucky items */}
          <FadeIn delay={900} style={styles.luckySection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionTitle}>
              {t('mystic.luckyVibes')}
            </Text>
            <View style={styles.luckyRow}>
              {fortune.lucky_color ?? fortune.luckyColor ? (
                <View style={styles.luckyPill}>
                  <Ionicons name="color-palette" size={14} color={colors.accent.roseLight} />
                  <Text variant="caption" color={colors.neutral.gray200}>
                    {fortune.lucky_color ?? fortune.luckyColor}
                  </Text>
                </View>
              ) : null}
              {fortune.lucky_number ?? fortune.luckyNumber ? (
                <View style={styles.luckyPill}>
                  <Ionicons name="dice" size={14} color={colors.accent.jade} />
                  <Text variant="caption" color={colors.neutral.gray200}>
                    {fortune.lucky_number ?? fortune.luckyNumber}
                  </Text>
                </View>
              ) : null}
            </View>
          </FadeIn>

          {/* Warning */}
          {(fortune.warning || fortune.warningText) && (
            <FadeIn delay={1000}>
              <Card variant="outlined" padding="base" style={styles.warningCard}>
                <View style={styles.adviceHeader}>
                  <Ionicons name="alert-circle" size={18} color={colors.semantic.warning} />
                  <Text variant="bodySmall" weight="semiBold" color={colors.semantic.warning}>
                    {t('mystic.headsUp')}
                  </Text>
                </View>
                <Text variant="bodySmall" color={colors.neutral.gray300}>
                  {fortune.warning ?? fortune.warningText}
                </Text>
              </Card>
            </FadeIn>
          )}
        </>
      ) : null}

      {/* Disclaimer */}
      <FadeIn delay={1100} style={styles.footer}>
        <Text variant="caption" color={colors.neutral.gray500} align="center">
          {t('mystic.fortuneDisclaimer')}
        </Text>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing['5xl'],
    gap: spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing['5xl'],
    gap: spacing.md,
  },
  retryBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borders.radius.full,
    backgroundColor: `${colors.accent.gold}15`,
    marginTop: spacing.sm,
  },
  mainScoreSection: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  fortuneEmoji: {
    fontSize: 48,
  },
  scoreCircle: {
    alignItems: 'center',
  },
  summaryCard: {
    marginBottom: spacing.lg,
  },
  summaryText: {
    lineHeight: 24,
  },
  scoresSection: {
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.xs,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  scoreLabel: {
    width: 90,
  },
  scoreTrack: {
    flex: 1,
    height: 8,
    backgroundColor: colors.primary.navyLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  scoreFill: {
    height: '100%',
    borderRadius: 4,
  },
  scoreValue: {
    width: 32,
    textAlign: 'right',
  },
  adviceCard: {
    marginBottom: spacing.lg,
    borderColor: colors.accent.goldDark,
  },
  adviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  warningCard: {
    marginBottom: spacing.lg,
    borderColor: colors.semantic.warning,
    backgroundColor: 'rgba(232,184,76,0.05)',
  },
  luckySection: {
    marginBottom: spacing.lg,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  luckyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.full,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  footer: {
    marginTop: spacing.xl,
  },
});
