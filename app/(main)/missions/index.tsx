import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Skeleton } from '@components/ui/Skeleton';
import { FadeIn } from '@components/animated/FadeIn';
import { EmptyState } from '@components/feedback/EmptyState';
import { MissionCard } from '@features/missions/components/MissionCard';
import { MissionComplete } from '@features/missions/components/MissionComplete';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useMissionsQuery, useCompleteMissionMutation } from '@queries/reports/useMissionsQuery';
import type { DailyMission } from '@lib/types/communication';

export default function MissionsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);

  const {
    data: missions,
    isLoading: loading,
    refetch,
  } = useMissionsQuery(couple?.id, user?.id);

  const completeMutation = useCompleteMissionMutation(couple?.id, user?.id);

  const [refreshing, setRefreshing] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{
    xp: number;
    title: string;
  } | null>(null);

  const missionList = missions ?? [];

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleComplete = useCallback(
    async (missionId: string) => {
      setCompletingId(missionId);
      const mission = missionList.find((m) => m.id === missionId);

      try {
        await completeMutation.mutateAsync(missionId);
        setCelebration({
          xp: mission?.points ?? 10,
          title: mission?.title ?? 'Mission',
        });
      } catch {
        // Error handled by mutation
      }
      setCompletingId(null);
    },
    [missionList, completeMutation],
  );

  const completedCount = missionList.filter((m) => m.is_completed).length;
  const totalCount = missionList.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const streak = couple?.streak_days ?? 0;

  const pendingMissions = useMemo(
    () => missionList.filter((m) => !m.is_completed),
    [missionList],
  );
  const completedMissions = useMemo(
    () => missionList.filter((m) => m.is_completed),
    [missionList],
  );

  if (loading) {
    return (
      <Screen scrollable edges={['top']}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="chevron-back"
                size={24}
                color={colors.neutral.cream}
              />
            </Pressable>
            <Text variant="h2" weight="bold">
              Daily Missions
            </Text>
            <View style={{ width: 24 }} />
          </View>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton
              key={i}
              width="100%"
              height={90}
              style={{ marginBottom: spacing.md, borderRadius: borders.radius.lg }}
            />
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top']}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color={colors.neutral.cream}
            />
          </Pressable>
          <Text variant="h2" weight="bold">
            Daily Missions
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <FlatList
          data={pendingMissions}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent.gold}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {/* Streak and Progress */}
              <FadeIn delay={100}>
                <Card variant="filled" padding="lg">
                  <View style={styles.statsRow}>
                    {/* Streak */}
                    <View style={styles.streakSection}>
                      <View style={styles.streakIcon}>
                        <Ionicons
                          name="flame"
                          size={28}
                          color={colors.semantic.warning}
                        />
                      </View>
                      <Text
                        variant="h2"
                        weight="bold"
                        color={colors.semantic.warning}
                      >
                        {streak}
                      </Text>
                      <Text
                        variant="caption"
                        color={colors.neutral.gray400}
                      >
                        Day Streak
                      </Text>
                    </View>

                    <View style={styles.divider} />

                    {/* Progress */}
                    <View style={styles.progressSection}>
                      <Text
                        variant="bodySmall"
                        weight="semiBold"
                        color={colors.neutral.gray300}
                      >
                        Today's Progress
                      </Text>
                      <View style={styles.progressBarContainer}>
                        <View
                          style={[
                            styles.progressBarFill,
                            { width: `${progressPercent}%` },
                          ]}
                        />
                      </View>
                      <Text
                        variant="caption"
                        color={colors.neutral.gray400}
                      >
                        {completedCount}/{totalCount} missions
                      </Text>
                    </View>
                  </View>
                </Card>
              </FadeIn>

              {/* Weekly progress */}
              <FadeIn delay={200}>
                <View style={styles.weeklyRow}>
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => {
                    const isToday = i === new Date().getDay() - 1;
                    const isPast = i < new Date().getDay() - 1;
                    return (
                      <View
                        key={`${day}-${i}`}
                        style={[
                          styles.weekDay,
                          isToday && styles.weekDayToday,
                          isPast && styles.weekDayPast,
                        ]}
                      >
                        <Text
                          variant="caption"
                          weight={isToday ? 'bold' : 'regular'}
                          color={
                            isToday
                              ? colors.accent.gold
                              : isPast
                                ? colors.accent.jade
                                : colors.neutral.gray500
                          }
                        >
                          {day}
                        </Text>
                        {isPast && (
                          <Ionicons
                            name="checkmark"
                            size={12}
                            color={colors.accent.jade}
                          />
                        )}
                        {isToday && (
                          <View style={styles.todayDot} />
                        )}
                      </View>
                    );
                  })}
                </View>
              </FadeIn>

              {/* Active missions header */}
              {pendingMissions.length > 0 && (
                <FadeIn delay={300}>
                  <Text
                    variant="label"
                    color={colors.neutral.gray300}
                    style={styles.sectionLabel}
                  >
                    ACTIVE MISSIONS
                  </Text>
                </FadeIn>
              )}
            </View>
          }
          renderItem={({ item, index }) => (
            <FadeIn delay={350 + index * 80}>
              <View style={styles.missionWrapper}>
                <MissionCard
                  mission={item}
                  onComplete={handleComplete}
                  completing={completingId === item.id}
                />
              </View>
            </FadeIn>
          )}
          ListFooterComponent={
            completedMissions.length > 0 ? (
              <View style={styles.completedSection}>
                <Text
                  variant="label"
                  color={colors.neutral.gray400}
                  style={styles.sectionLabel}
                >
                  COMPLETED
                </Text>
                {completedMissions.map((mission, index) => (
                  <FadeIn key={mission.id} delay={index * 60}>
                    <View style={styles.missionWrapper}>
                      <MissionCard
                        mission={mission}
                        onComplete={handleComplete}
                      />
                    </View>
                  </FadeIn>
                ))}
              </View>
            ) : null
          }
          ListEmptyComponent={
            completedMissions.length === totalCount && totalCount > 0 ? (
              <FadeIn>
                <View style={styles.allDoneContainer}>
                  <Ionicons
                    name="trophy"
                    size={48}
                    color={colors.accent.gold}
                  />
                  <Text
                    variant="h3"
                    weight="bold"
                    color={colors.accent.gold}
                    align="center"
                  >
                    All Done!
                  </Text>
                  <Text
                    variant="body"
                    color={colors.neutral.gray300}
                    align="center"
                  >
                    You've completed all missions for today. Come back tomorrow for new ones!
                  </Text>
                </View>
              </FadeIn>
            ) : (
              <EmptyState
                icon={
                  <Ionicons
                    name="rocket-outline"
                    size={48}
                    color={colors.neutral.gray500}
                  />
                }
                title="No Missions Yet"
                description="Your daily missions will appear here. Check back soon!"
              />
            )
          }
          contentContainerStyle={styles.listContent}
        />
      </View>

      {/* Celebration overlay */}
      {celebration && (
        <MissionComplete
          xpEarned={celebration.xp}
          missionTitle={celebration.title}
          onDismiss={() => setCelebration(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.base,
  },
  listHeader: {
    gap: spacing.base,
    paddingBottom: spacing.sm,
  },
  listContent: {
    paddingBottom: spacing['4xl'],
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakSection: {
    alignItems: 'center',
    gap: 2,
    paddingRight: spacing.lg,
  },
  streakIcon: {
    marginBottom: 2,
  },
  divider: {
    width: 1,
    height: 60,
    backgroundColor: colors.neutral.gray600,
    marginHorizontal: spacing.lg,
  },
  progressSection: {
    flex: 1,
    gap: spacing.sm,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: colors.neutral.gray600,
    borderRadius: borders.radius.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.accent.jade,
    borderRadius: borders.radius.full,
  },
  weeklyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  weekDay: {
    width: 36,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borders.radius.md,
    gap: 2,
  },
  weekDayToday: {
    backgroundColor: `${colors.accent.gold}15`,
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.gold}40`,
  },
  weekDayPast: {
    backgroundColor: `${colors.accent.jade}10`,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent.gold,
  },
  sectionLabel: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  missionWrapper: {
    marginBottom: spacing.md,
  },
  completedSection: {
    marginTop: spacing.lg,
  },
  allDoneContainer: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing['3xl'],
  },
});
