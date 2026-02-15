import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text, Button, Card } from '@components/ui';
import { PressableScale, FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { useCoupleStore } from '@stores/coupleStore';
import { getTimeCapsules } from '@services/api/recordsApi';
import type { TimeCapsule } from '@lib/types/records';

// ---------------------------------------------------------------------------
// Time Capsule Card
// ---------------------------------------------------------------------------

function CapsuleCard({
  capsule,
  onPress,
  index,
}: {
  capsule: TimeCapsule;
  onPress: () => void;
  index: number;
}) {
  const now = new Date();
  const openDate = new Date(capsule.open_date);
  const isUnlockable = now >= openDate;
  const isOpened = capsule.is_opened;

  const daysLeft = Math.max(
    0,
    Math.ceil((openDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
  );

  const statusColor = isOpened
    ? colors.accent.jade
    : isUnlockable
    ? colors.accent.gold
    : colors.neutral.gray400;

  const statusText = isOpened
    ? 'Opened'
    : isUnlockable
    ? 'Ready to open!'
    : `${daysLeft} day${daysLeft !== 1 ? 's' : ''} left`;

  const statusIcon = isOpened
    ? 'gift'
    : isUnlockable
    ? 'lock-open'
    : ('lock-closed' as const);

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).duration(300)}>
      <PressableScale onPress={onPress} style={styles.capsuleCard}>
        <View
          style={[
            styles.capsuleIconCircle,
            {
              backgroundColor: isOpened
                ? `${colors.accent.jade}15`
                : isUnlockable
                ? `${colors.accent.gold}15`
                : colors.primary.navyLight,
            },
          ]}
        >
          <Ionicons
            name={statusIcon}
            size={24}
            color={statusColor}
          />
        </View>

        <View style={styles.capsuleInfo}>
          <Text
            variant="body"
            weight="semiBold"
            color={colors.neutral.cream}
            numberOfLines={1}
          >
            {capsule.title}
          </Text>
          <Text variant="caption" color={colors.neutral.gray400} numberOfLines={1}>
            {capsule.content.slice(0, 60)}
            {capsule.content.length > 60 ? '...' : ''}
          </Text>
          <View style={styles.capsuleMeta}>
            <Ionicons name="calendar-outline" size={12} color={statusColor} />
            <Text variant="caption" weight="semiBold" color={statusColor}>
              {statusText}
            </Text>
          </View>
        </View>

        <Ionicons name="chevron-forward" size={18} color={colors.neutral.gray500} />
      </PressableScale>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function TimeCapsuleListScreen() {
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);

  const [capsules, setCapsules] = useState<TimeCapsule[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'locked' | 'ready' | 'opened'>('all');

  const loadCapsules = useCallback(async () => {
    if (!couple?.id) return;
    try {
      setLoading(true);
      const { data } = await getTimeCapsules(couple.id);
      setCapsules(data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadCapsules();
  }, [loadCapsules]);

  const now = new Date();

  const filteredCapsules = capsules.filter((c) => {
    if (filter === 'locked') {
      return !c.is_opened && new Date(c.open_date) > now;
    }
    if (filter === 'ready') {
      return !c.is_opened && new Date(c.open_date) <= now;
    }
    if (filter === 'opened') {
      return c.is_opened;
    }
    return true;
  });

  const lockedCount = capsules.filter(
    (c) => !c.is_opened && new Date(c.open_date) > now,
  ).length;
  const readyCount = capsules.filter(
    (c) => !c.is_opened && new Date(c.open_date) <= now,
  ).length;
  const openedCount = capsules.filter((c) => c.is_opened).length;

  const renderCapsule = useCallback(
    ({ item, index }: { item: TimeCapsule; index: number }) => (
      <CapsuleCard
        capsule={item}
        onPress={() => router.push(`/records/time-capsule/${item.id}` as any)}
        index={index}
      />
    ),
    [router],
  );

  const keyExtractor = useCallback((item: TimeCapsule) => item.id, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>
          Time Capsules
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent.gold} />
        </View>
      ) : (
        <FlatList
          data={filteredCapsules}
          renderItem={renderCapsule}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {/* Stats Row */}
              <FadeIn style={styles.statsRow}>
                <View style={styles.statPill}>
                  <Ionicons name="lock-closed" size={14} color={colors.neutral.gray400} />
                  <Text variant="caption" weight="bold" color={colors.neutral.gray300}>
                    {lockedCount}
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray500}>
                    locked
                  </Text>
                </View>
                {readyCount > 0 && (
                  <View style={[styles.statPill, styles.statPillReady]}>
                    <Ionicons name="lock-open" size={14} color={colors.accent.gold} />
                    <Text variant="caption" weight="bold" color={colors.accent.gold}>
                      {readyCount}
                    </Text>
                    <Text variant="caption" color={colors.accent.goldDark}>
                      ready
                    </Text>
                  </View>
                )}
                <View style={styles.statPill}>
                  <Ionicons name="gift" size={14} color={colors.accent.jade} />
                  <Text variant="caption" weight="bold" color={colors.accent.jade}>
                    {openedCount}
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray500}>
                    opened
                  </Text>
                </View>
              </FadeIn>

              {/* Filter Tabs */}
              <FadeIn delay={100}>
                <View style={styles.filterRow}>
                  {(['all', 'locked', 'ready', 'opened'] as const).map((key) => (
                    <PressableScale
                      key={key}
                      onPress={() => setFilter(key)}
                      style={StyleSheet.flatten([styles.filterChip, filter === key && styles.filterChipActive])}
                    >
                      <Text
                        variant="caption"
                        weight={filter === key ? 'bold' : 'regular'}
                        color={
                          filter === key
                            ? colors.accent.gold
                            : colors.neutral.gray400
                        }
                      >
                        {key === 'all'
                          ? `All (${capsules.length})`
                          : key === 'locked'
                          ? `Locked (${lockedCount})`
                          : key === 'ready'
                          ? `Ready (${readyCount})`
                          : `Opened (${openedCount})`}
                      </Text>
                    </PressableScale>
                  ))}
                </View>
              </FadeIn>
            </>
          }
          ListEmptyComponent={
            <FadeIn style={styles.emptyState}>
              <Ionicons name="time-outline" size={48} color={colors.neutral.gray500} />
              <Text variant="body" color={colors.neutral.gray400} align="center">
                {filter !== 'all'
                  ? 'No capsules match this filter'
                  : 'No time capsules yet.\nCapture a moment for the future!'}
              </Text>
            </FadeIn>
          }
        />
      )}

      {/* FAB */}
      <PressableScale
        onPress={() => router.push('/records/time-capsule/create' as any)}
        style={styles.fab}
        accessibilityLabel="Create time capsule"
      >
        <Ionicons name="add" size={28} color={colors.neutral.white} />
      </PressableScale>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['5xl'],
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.navyLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
  },
  statPillReady: {
    backgroundColor: `${colors.accent.gold}12`,
    borderWidth: borders.width.thin,
    borderColor: colors.accent.goldDark,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navyLight,
  },
  filterChipActive: {
    backgroundColor: `${colors.accent.gold}12`,
    borderWidth: borders.width.thin,
    borderColor: colors.accent.gold,
  },
  capsuleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  capsuleIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capsuleInfo: {
    flex: 1,
    gap: 2,
  },
  capsuleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: spacing['3xl'],
    gap: spacing.md,
  },
  fab: {
    position: 'absolute',
    bottom: spacing['2xl'],
    right: spacing.base,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glow,
  },
});
