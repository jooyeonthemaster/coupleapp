import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Alert,
  FlatList,
  Pressable,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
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
import { useAuthStore } from '@stores/authStore';
import {
  getBucketList,
  createBucketItem,
  updateBucketItem,
} from '@services/api/recordsApi';
import type { BucketListItem } from '@lib/types/records';

// ---------------------------------------------------------------------------
// Category definitions
// ---------------------------------------------------------------------------

const CATEGORIES = [
  { key: 'all', label: 'All', icon: 'list' as const },
  { key: 'travel', label: 'Travel', icon: 'airplane' as const },
  { key: 'food', label: 'Food', icon: 'restaurant' as const },
  { key: 'adventure', label: 'Adventure', icon: 'compass' as const },
  { key: 'milestone', label: 'Milestone', icon: 'trophy' as const },
  { key: 'creative', label: 'Creative', icon: 'color-palette' as const },
  { key: 'other', label: 'Other', icon: 'ellipsis-horizontal' as const },
];

const CATEGORY_COLORS: Record<string, string> = {
  travel: colors.semantic.info,
  food: colors.accent.rose,
  adventure: colors.accent.jade,
  milestone: colors.accent.gold,
  creative: colors.accent.roseLight,
  other: colors.neutral.gray400,
};

// ---------------------------------------------------------------------------
// Bucket Item Row
// ---------------------------------------------------------------------------

function BucketItemRow({
  item,
  onToggle,
  index,
}: {
  item: BucketListItem;
  onToggle: (item: BucketListItem) => void;
  index: number;
}) {
  const catColor = CATEGORY_COLORS[item.category ?? 'other'] ?? colors.neutral.gray400;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = useCallback(() => {
    scale.value = withSpring(0.95, { damping: 15 }, () => {
      scale.value = withSpring(1);
    });
    onToggle(item);
  }, [item, onToggle, scale]);

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60).duration(300)}
      exiting={FadeOut.duration(200)}
      layout={Layout.springify()}
    >
      <Animated.View style={animatedStyle}>
        <Pressable
          onPress={handlePress}
          style={[styles.itemRow, item.is_completed && styles.itemRowCompleted]}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.is_completed }}
          accessibilityLabel={`${item.title}${item.is_completed ? ', completed' : ''}`}
        >
          <View style={[styles.checkCircle, item.is_completed && styles.checkCircleDone]}>
            {item.is_completed && (
              <Ionicons name="checkmark" size={14} color={colors.neutral.white} />
            )}
          </View>

          <View style={styles.itemInfo}>
            <Text
              variant="body"
              weight="semiBold"
              color={item.is_completed ? colors.neutral.gray500 : colors.neutral.cream}
              style={item.is_completed ? styles.strikethrough : undefined}
              numberOfLines={2}
            >
              {item.title}
            </Text>
            {item.description ? (
              <Text
                variant="caption"
                color={colors.neutral.gray400}
                numberOfLines={1}
                style={item.is_completed ? styles.strikethrough : undefined}
              >
                {item.description}
              </Text>
            ) : null}
            {item.target_date ? (
              <View style={styles.datePill}>
                <Ionicons name="calendar-outline" size={10} color={colors.neutral.gray400} />
                <Text variant="caption" color={colors.neutral.gray400}>
                  {new Date(item.target_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            ) : null}
          </View>

          {item.category ? (
            <View style={[styles.categoryBadge, { backgroundColor: `${catColor}20` }]}>
              <Text variant="caption" color={catColor}>
                {item.category}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Add Item Sheet
// ---------------------------------------------------------------------------

function AddItemForm({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (title: string, description: string, category: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('travel');

  const handleSubmit = useCallback(() => {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a title for your bucket list item.');
      return;
    }
    onSubmit(title.trim(), description.trim(), category);
    setTitle('');
    setDescription('');
    setCategory('travel');
  }, [title, description, category, onSubmit]);

  if (!visible) return null;

  return (
    <FadeIn>
      <Card variant="filled" padding="lg" style={styles.addForm}>
        <View style={styles.addFormHeader}>
          <Text variant="body" weight="bold" color={colors.neutral.cream}>
            New Bucket List Item
          </Text>
          <PressableScale onPress={onClose} accessibilityLabel="Close form">
            <Ionicons name="close" size={22} color={colors.neutral.gray400} />
          </PressableScale>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="What do you want to do together?"
          placeholderTextColor={colors.neutral.gray500}
          style={styles.input}
          maxLength={100}
          accessibilityLabel="Bucket list item title"
        />

        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Add a note (optional)"
          placeholderTextColor={colors.neutral.gray500}
          style={[styles.input, styles.inputMultiline]}
          maxLength={300}
          multiline
          accessibilityLabel="Description"
        />

        <Text variant="caption" color={colors.neutral.gray400} style={styles.categoryLabel}>
          CATEGORY
        </Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.filter((c) => c.key !== 'all').map((cat) => (
            <PressableScale
              key={cat.key}
              onPress={() => setCategory(cat.key)}
              style={StyleSheet.flatten([styles.categoryChip, category === cat.key && styles.categoryChipActive])}
            >
              <Ionicons
                name={cat.icon}
                size={14}
                color={
                  category === cat.key
                    ? colors.accent.gold
                    : colors.neutral.gray500
                }
              />
              <Text
                variant="caption"
                weight={category === cat.key ? 'semiBold' : 'regular'}
                color={
                  category === cat.key
                    ? colors.accent.gold
                    : colors.neutral.gray500
                }
              >
                {cat.label}
              </Text>
            </PressableScale>
          ))}
        </View>

        <Button onPress={handleSubmit} variant="primary" size="md" fullWidth>
          Add to List
        </Button>
      </Card>
    </FadeIn>
  );
}

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function BucketListScreen() {
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);
  const user = useAuthStore((s) => s.user);

  const [items, setItems] = useState<BucketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [showCompleted, setShowCompleted] = useState(true);

  const loadItems = useCallback(async () => {
    if (!couple?.id) return;
    try {
      setLoading(true);
      const { data } = await getBucketList(couple.id);
      setItems(data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleToggleItem = useCallback(
    async (item: BucketListItem) => {
      const newCompleted = !item.is_completed;
      // Optimistic update
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                is_completed: newCompleted,
                completed_at: newCompleted ? new Date().toISOString() : null,
              }
            : i,
        ),
      );

      try {
        await updateBucketItem(item.id, {
          is_completed: newCompleted,
          completed_at: newCompleted ? new Date().toISOString() : undefined,
        });
      } catch {
        // Revert on failure
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? { ...i, is_completed: item.is_completed, completed_at: item.completed_at }
              : i,
          ),
        );
        Alert.alert('Error', 'Could not update the item.');
      }
    },
    [],
  );

  const handleAddItem = useCallback(
    async (title: string, description: string, category: string) => {
      if (!couple?.id || !user?.id) return;
      try {
        const { data, error } = await createBucketItem(couple.id, user.id, {
          title,
          description: description || null,
          category,
        });
        if (data) {
          setItems((prev) => [data, ...prev]);
        }
        if (error) throw error;
        setShowAdd(false);
      } catch {
        Alert.alert('Error', 'Failed to add item.');
      }
    },
    [couple?.id, user?.id],
  );

  // Filtered items
  const filteredItems = items.filter((item) => {
    if (activeFilter !== 'all' && item.category !== activeFilter) return false;
    if (!showCompleted && item.is_completed) return false;
    return true;
  });

  const completedCount = items.filter((i) => i.is_completed).length;
  const totalCount = items.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  const renderItem = useCallback(
    ({ item, index }: { item: BucketListItem; index: number }) => (
      <BucketItemRow item={item} onToggle={handleToggleItem} index={index} />
    ),
    [handleToggleItem],
  );

  const keyExtractor = useCallback((item: BucketListItem) => item.id, []);

  const listHeader = (
    <>
      {/* Progress Card */}
      <FadeIn>
        <Card variant="filled" padding="base" style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text variant="bodySmall" color={colors.neutral.gray300}>
              {completedCount} of {totalCount} completed
            </Text>
            <Text variant="bodySmall" weight="bold" color={colors.accent.gold}>
              {totalCount > 0 ? Math.round(progress * 100) : 0}%
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(progress * 100)}%` },
              ]}
            />
          </View>
        </Card>
      </FadeIn>

      {/* Category Filters */}
      <FadeIn delay={100}>
        <FlatList
          data={CATEGORIES}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item: cat }) => (
            <PressableScale
              onPress={() => setActiveFilter(cat.key)}
              style={StyleSheet.flatten([styles.filterChip, activeFilter === cat.key && styles.filterChipActive])}
            >
              <Ionicons
                name={cat.icon}
                size={14}
                color={
                  activeFilter === cat.key
                    ? colors.accent.gold
                    : colors.neutral.gray500
                }
              />
              <Text
                variant="caption"
                weight={activeFilter === cat.key ? 'bold' : 'regular'}
                color={
                  activeFilter === cat.key
                    ? colors.accent.gold
                    : colors.neutral.gray400
                }
              >
                {cat.label}
              </Text>
            </PressableScale>
          )}
        />
      </FadeIn>

      {/* Toggle completed */}
      <FadeIn delay={200}>
        <Pressable
          onPress={() => setShowCompleted((v) => !v)}
          style={styles.toggleRow}
          accessibilityRole="switch"
          accessibilityState={{ checked: showCompleted }}
        >
          <Ionicons
            name={showCompleted ? 'eye' : 'eye-off'}
            size={16}
            color={colors.neutral.gray400}
          />
          <Text variant="caption" color={colors.neutral.gray400}>
            {showCompleted ? 'Hide completed' : 'Show completed'}
          </Text>
        </Pressable>
      </FadeIn>

      {/* Add Form */}
      <AddItemForm
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onSubmit={handleAddItem}
      />
    </>
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>
          Bucket List
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <FadeIn style={styles.emptyState}>
            <Ionicons name="rocket-outline" size={48} color={colors.neutral.gray500} />
            <Text variant="body" color={colors.neutral.gray400} align="center">
              {activeFilter !== 'all'
                ? 'No items in this category'
                : 'Start dreaming together!\nAdd your first bucket list item.'}
            </Text>
          </FadeIn>
        }
      />

      {/* FAB */}
      {!showAdd && (
        <PressableScale
          onPress={() => setShowAdd(true)}
          style={styles.fab}
          accessibilityLabel="Add bucket list item"
        >
          <Ionicons name="add" size={28} color={colors.neutral.white} />
        </PressableScale>
      )}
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
  listContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['5xl'],
  },
  progressCard: {
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.primary.navyLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.gold,
    borderRadius: 3,
  },
  filterRow: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
  },
  filterChipActive: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}12`,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  itemRowCompleted: {
    opacity: 0.6,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: borders.width.thick,
    borderColor: colors.neutral.gray500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: {
    backgroundColor: colors.accent.jade,
    borderColor: colors.accent.jade,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  categoryBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borders.radius.full,
  },
  addForm: {
    marginBottom: spacing.lg,
  },
  addFormHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: colors.primary.navy,
    borderRadius: borders.radius.md,
    padding: spacing.md,
    color: colors.neutral.cream,
    fontSize: 15,
    marginBottom: spacing.sm,
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
  },
  inputMultiline: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  categoryLabel: {
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navy,
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
  },
  categoryChipActive: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}12`,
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
