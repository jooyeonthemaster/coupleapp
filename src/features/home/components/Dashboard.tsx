import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FadeIn } from '@components/animated/FadeIn';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Skeleton } from '@components/ui/Skeleton';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { usePetQuery } from '@queries/pet/usePetQuery';
import { useDailyMissionsQuery } from '@queries/reports/useDailyMissionsQuery';
import { useDailyFortuneQuery } from '@queries/mystic/useDailyFortuneQuery';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';

import { DdayWidget } from './DdayWidget';
import { PetPreview } from './PetPreview';
import { FortuneCard } from './FortuneCard';
import { QuickActions } from './QuickActions';


interface MissionPreviewProps {
  missions: Array<{ id: string; title: string; is_completed: boolean }> | null | undefined;
  isLoading: boolean;
}

function MissionPreview({ missions, isLoading }: MissionPreviewProps) {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <Card variant="filled" padding="base" style={missionStyles.card}>
        <View style={missionStyles.container}>
          <Skeleton width="40%" height={16} />
          <Skeleton width="100%" height={18} />
          <Skeleton width="100%" height={4} />
        </View>
      </Card>
    );
  }

  const total = missions?.length ?? 0;
  const completed = missions?.filter((m) => m.is_completed).length ?? 0;
  const current = missions?.find((m) => !m.is_completed);
  const progress = total > 0 ? (completed / total) * 100 : 0;

  return (
    <Card variant="filled" padding="base" style={missionStyles.card}>
      <View style={missionStyles.container}>
        <View style={missionStyles.header}>
          <Text style={missionStyles.icon}>{'\uD83C\uDFAF'}</Text>
          <Text variant="label" color={colors.accent.jade}>
            {t('home.todaysMission')}
          </Text>
        </View>
        <Text variant="body" color={colors.neutral.cream}>
          {current?.title ?? (total > 0 ? t('home.allMissionsCompleted') : t('home.noMissionsToday'))}
        </Text>
        <View style={missionStyles.progressRow}>
          <View style={missionStyles.progressBg}>
            <View style={[missionStyles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text variant="caption" color={colors.neutral.gray300}>
            {t('home.missionProgress', { completed, total })}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const missionStyles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.accent.jade + '20',
  },
  container: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    fontSize: 18,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressBg: {
    flex: 1,
    height: 4,
    backgroundColor: colors.neutral.gray600,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.jade,
    borderRadius: 2,
  },
});

function StreakWidget({ streakDays }: { streakDays: number }) {
  const { t } = useTranslation();
  const capped = Math.min(streakDays, 7);
  const dayLabels = [t('home.mon'), t('home.tue'), t('home.wed'), t('home.thu'), t('home.fri'), t('home.sat'), t('home.sun')];

  return (
    <Card variant="filled" padding="base" style={streakStyles.card}>
      <View style={streakStyles.container}>
        <View style={streakStyles.flameRow}>
          <Text style={streakStyles.flame}>{'\uD83D\uDD25'}</Text>
          <View>
            <Text variant="h3" color={colors.accent.gold}>
              {t('home.dayStreak', { count: streakDays })}
            </Text>
            <Text variant="caption" color={colors.neutral.gray300}>
              {t('home.keepFlameAlive')}
            </Text>
          </View>
        </View>
        <View style={streakStyles.dotsRow}>
          {dayLabels.map((day, index) => (
            <View key={`${day}-${index}`} style={streakStyles.dayColumn}>
              <View style={[streakStyles.dot, index < capped ? streakStyles.dotActive : streakStyles.dotInactive]} />
              <Text variant="caption" color={index < capped ? colors.accent.gold : colors.neutral.gray500}>
                {day}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

const streakStyles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.accent.gold + '15',
  },
  container: {
    gap: spacing.base,
  },
  flameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flame: {
    fontSize: 32,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayColumn: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotActive: {
    backgroundColor: colors.accent.gold,
  },
  dotInactive: {
    backgroundColor: colors.neutral.gray600,
  },
});

export function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const partner = useCoupleStore((s) => s.partner);

  const { data: pet, isLoading: petLoading } = usePetQuery(couple?.id);
  const { data: missions, isLoading: missionsLoading } = useDailyMissionsQuery(
    couple?.id,
    user?.id,
  );
  const { data: fortune, isLoading: fortuneLoading } = useDailyFortuneQuery(couple?.id);

  const fortuneCard = fortune
    ? {
        emoji: '\u2728',
        score: Math.max(1, Math.min(5, Math.round(fortune.overall_score / 20))),
        summary: fortune.summary,
        category: fortune.lucky_color ?? '',
      }
    : null;

  return (
    <View style={styles.container}>
      <FadeIn delay={0}>
        <DdayWidget
          anniversaryDate={couple?.anniversary_date ?? null}
          partnerName={partner?.nickname || partner?.name}
        />
      </FadeIn>

      <FadeIn delay={200}>
        <PetPreview
          petName={pet?.name}
          petSpecies={pet?.species}
          petLevel={pet?.level}
          petExp={pet?.exp}
          petExpToNext={pet?.exp_to_next_level}
          petMood={pet?.mood}
          isLoading={petLoading}
        />
      </FadeIn>

      <FadeIn delay={300}>
        <FortuneCard fortune={fortuneCard} isLoading={fortuneLoading} />
      </FadeIn>

      <FadeIn delay={400}>
        <QuickActions />
      </FadeIn>

      <FadeIn delay={500}>
        <MissionPreview missions={missions} isLoading={missionsLoading} />
      </FadeIn>

      <FadeIn delay={600}>
        <StreakWidget streakDays={couple?.streak_days ?? 0} />
      </FadeIn>

      {/* Bottom spacer for tab bar */}
      <View style={styles.bottomSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.base,
    gap: spacing.lg,
  },
  bottomSpacer: {
    height: spacing['2xl'],
  },
});
