import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { Text } from '@components/ui';
import { Screen } from '@components/layout';
import { PressableScale, FadeIn } from '@components/animated';
import { EmptyState } from '@components/feedback';
import { DiaryCard } from '@features/records/diary/components/DiaryCard';
import { MOOD_OPTIONS } from '@features/records/diary/components/MoodPicker';
import { useCoupleStore } from '@stores/coupleStore';
import { getDiaries } from '@services/api/recordsApi';
import type { Diary } from '@lib/types/records';

export default function DiaryListScreen() {
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMood, setFilterMood] = useState<string | null>(null);

  const loadDiaries = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const { data } = await getDiaries(couple.id);
      if (data) setDiaries(data.data);
    } catch {
      // Error handled by API layer
    } finally {
      setLoading(false);
    }
  }, [couple?.id]);

  React.useEffect(() => {
    loadDiaries();
  }, [loadDiaries]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDiaries();
    setRefreshing(false);
  }, [loadDiaries]);

  const filteredDiaries = React.useMemo(() => {
    let result = diaries;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (d) =>
          d.title?.toLowerCase().includes(q) ||
          d.content.toLowerCase().includes(q),
      );
    }
    if (filterMood) {
      result = result.filter((d) => d.mood === filterMood);
    }
    return result;
  }, [diaries, searchQuery, filterMood]);

  const navigateToDetail = useCallback(
    (id: string) => {
      router.push(`/records/diary/${id}` as any);
    },
    [router],
  );

  const navigateToCreate = useCallback(() => {
    router.push('/records/diary/create' as any);
  }, [router]);

  const renderItem = useCallback(
    ({ item }: { item: Diary }) => (
      <DiaryCard diary={item} onPress={() => navigateToDetail(item.id)} />
    ),
    [navigateToDetail],
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <PressableScale
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.neutral.cream} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>
          Diary
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.neutral.gray400} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search entries..."
            placeholderTextColor={colors.neutral.gray500}
            style={styles.searchInput}
            accessibilityLabel="Search diary entries"
          />
          {searchQuery.length > 0 && (
            <PressableScale onPress={() => setSearchQuery('')} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={colors.neutral.gray400} />
            </PressableScale>
          )}
        </View>
      </View>

      <View style={styles.filterRow}>
        <PressableScale
          onPress={() => setFilterMood(null)}
          style={StyleSheet.flatten([styles.filterChip, !filterMood && styles.filterChipActive])}
        >
          <Text
            variant="caption"
            weight="semiBold"
            color={!filterMood ? colors.neutral.white : colors.neutral.gray300}
          >
            All
          </Text>
        </PressableScale>
        {MOOD_OPTIONS.slice(0, 6).map((mood) => (
          <PressableScale
            key={mood.key}
            onPress={() => setFilterMood(filterMood === mood.key ? null : mood.key)}
            style={StyleSheet.flatten([styles.filterChip, filterMood === mood.key && styles.filterChipActive])}
          >
            <Text style={styles.filterEmoji}>{mood.emoji}</Text>
          </PressableScale>
        ))}
      </View>

      <FlatList
        data={filteredDiaries}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.gold}
            colors={[colors.accent.gold]}
          />
        }
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon={<Ionicons name="book-outline" size={48} color={colors.neutral.gray500} />}
              title="No diary entries yet"
              description="Start capturing your daily moments together"
              actionLabel="Write First Entry"
              onAction={navigateToCreate}
            />
          ) : null
        }
      />

      <PressableScale
        onPress={navigateToCreate}
        style={styles.fab}
        accessibilityLabel="Create new diary entry"
      >
        <Ionicons name="add" size={28} color={colors.neutral.white} />
      </PressableScale>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    paddingHorizontal: spacing.base,
    marginBottom: spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
  },
  searchInput: {
    flex: 1,
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    height: '100%',
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navyLight,
  },
  filterChipActive: {
    backgroundColor: colors.accent.gold,
  },
  filterEmoji: {
    fontSize: 16,
  },
  listContent: {
    paddingBottom: spacing['5xl'],
    flexGrow: 1,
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
