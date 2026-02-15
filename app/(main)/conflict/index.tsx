import React, { useState, useCallback, useEffect } from 'react';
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
import { Button } from '@components/ui/Button';
import { Badge } from '@components/ui/Badge';
import { Skeleton } from '@components/ui/Skeleton';
import { FadeIn } from '@components/animated/FadeIn';
import { EmptyState } from '@components/feedback/EmptyState';
import { ConflictCard } from '@features/conflict/components/ConflictCard';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { getConflicts } from '@services/api/conflictApi';
import type { Conflict } from '@lib/types/communication';

const CATEGORIES = [
  'all',
  'chores',
  'communication',
  'time',
  'money',
  'jealousy',
  'family',
  'future',
  'lifestyle',
  'other',
] as const;

export default function ConflictHubScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);

  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const fetchData = useCallback(async () => {
    if (!couple?.id) return;
    const { data } = await getConflicts(couple.id);
    setConflicts(data);
    setLoading(false);
  }, [couple?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const activeConflict = conflicts.find(
    (c) => c.status === 'open' || c.status === 'deliberating',
  );

  const filteredConflicts = conflicts.filter((c) => {
    if (selectedCategory === 'all') return true;
    // Since we don't have a category field on Conflict type,
    // we show all for now - category filtering would extend the type
    return true;
  });

  const pastConflicts = filteredConflicts.filter(
    (c) => c.status === 'resolved',
  );

  const currentUserId = user?.id ?? '';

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
              Conflict Court
            </Text>
            <View style={{ width: 24 }} />
          </View>
          {[1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              width="100%"
              height={80}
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
            Conflict Court
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <FlatList
          data={pastConflicts}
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
              {/* Active Conflict */}
              {activeConflict && (
                <FadeIn delay={100}>
                  <Pressable
                    onPress={() =>
                      router.push(`/(main)/conflict/${activeConflict.id}`)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Active conflict: ${activeConflict.title}`}
                  >
                    <View style={styles.activeCard}>
                      <View style={styles.activePulse} />
                      <View style={styles.activeContent}>
                        <View style={styles.activeHeader}>
                          <Ionicons
                            name="flame-outline"
                            size={20}
                            color={colors.semantic.warning}
                          />
                          <Text
                            variant="label"
                            color={colors.semantic.warning}
                          >
                            ACTIVE CASE
                          </Text>
                          <Badge
                            variant={
                              activeConflict.status === 'deliberating'
                                ? 'default'
                                : 'warning'
                            }
                            size="sm"
                          >
                            {activeConflict.status === 'deliberating'
                              ? 'Judging'
                              : 'In Progress'}
                          </Badge>
                        </View>
                        <Text variant="h3" weight="semiBold">
                          {activeConflict.title}
                        </Text>
                        <Text
                          variant="bodySmall"
                          color={colors.neutral.gray300}
                        >
                          Tap to view details
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                </FadeIn>
              )}

              {/* New Case Button */}
              <FadeIn delay={200}>
                <Button
                  onPress={() => router.push('/(main)/conflict/new')}
                  fullWidth
                  size="lg"
                  icon={
                    <Ionicons
                      name="add-circle-outline"
                      size={20}
                      color={colors.neutral.white}
                    />
                  }
                >
                  File New Case
                </Button>
              </FadeIn>

              {/* Category Filter */}
              <FadeIn delay={300}>
                <FlatList
                  horizontal
                  data={CATEGORIES}
                  keyExtractor={(item) => item}
                  showsHorizontalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => setSelectedCategory(item)}
                      style={[
                        styles.categoryChip,
                        selectedCategory === item &&
                          styles.categoryChipSelected,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: selectedCategory === item }}
                    >
                      <Text
                        variant="caption"
                        weight={
                          selectedCategory === item ? 'semiBold' : 'regular'
                        }
                        color={
                          selectedCategory === item
                            ? colors.accent.gold
                            : colors.neutral.gray400
                        }
                        style={{ textTransform: 'capitalize' }}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  )}
                  style={styles.categoryList}
                />
              </FadeIn>

              {/* Past Conflicts Header */}
              {pastConflicts.length > 0 && (
                <Text
                  variant="label"
                  color={colors.neutral.gray300}
                  style={styles.sectionLabel}
                >
                  PAST CASES
                </Text>
              )}
            </View>
          }
          renderItem={({ item, index }) => (
            <FadeIn delay={400 + index * 80}>
              <View style={styles.cardWrapper}>
                <ConflictCard
                  conflict={item}
                  currentUserId={currentUserId}
                  onPress={() =>
                    router.push(`/(main)/conflict/${item.id}`)
                  }
                />
              </View>
            </FadeIn>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={
                <Ionicons
                  name="scale-outline"
                  size={48}
                  color={colors.neutral.gray500}
                />
              }
              title="No Past Cases"
              description="Your conflict history will appear here after cases are resolved."
            />
          }
          contentContainerStyle={styles.listContent}
        />
      </View>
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
    gap: spacing.lg,
    paddingBottom: spacing.base,
  },
  listContent: {
    paddingBottom: spacing['4xl'],
  },
  activeCard: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.xl,
    borderWidth: borders.width.base,
    borderColor: `${colors.semantic.warning}40`,
    overflow: 'hidden',
    ...shadows.md,
  },
  activePulse: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.semantic.warning,
  },
  activeContent: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  activeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  categoryList: {
    flexGrow: 0,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    marginRight: spacing.sm,
  },
  categoryChipSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}15`,
  },
  sectionLabel: {
    marginTop: spacing.sm,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
});
