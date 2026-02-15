import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, FlatList, Dimensions, Pressable } from 'react-native';
import Animated, {
  FadeIn as RNRFadeIn,
} from 'react-native-reanimated';
import { Text } from '@components/ui/Text';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { ShopItemCard, type ShopItem } from './ShopItemCard';

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

type ShopCategory = 'hats' | 'clothes' | 'accessories' | 'backgrounds';

const CATEGORIES: { key: ShopCategory; label: string; icon: string }[] = [
  { key: 'hats', label: 'Hats', icon: '🎩' },
  { key: 'clothes', label: 'Clothes', icon: '👔' },
  { key: 'accessories', label: 'Accessories', icon: '🎀' },
  { key: 'backgrounds', label: 'Backgrounds', icon: '🌅' },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLUMN_GAP = spacing.md;
const HORIZONTAL_PADDING = spacing.base;
const CARD_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - COLUMN_GAP) / 2;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ShopGridProps {
  items: ShopItem[];
  ownedItemIds: Set<string>;
  isPremiumUser: boolean;
  onItemPress: (item: ShopItem) => void;
  ListHeaderComponent?: React.ReactElement;
}

/**
 * Shop grid with category tabs and a 2-column FlatList of item cards.
 */
export function ShopGrid({
  items,
  ownedItemIds,
  isPremiumUser,
  onItemPress,
  ListHeaderComponent,
}: ShopGridProps) {
  const [activeCategory, setActiveCategory] = useState<ShopCategory>('hats');

  const filteredItems = useMemo(
    () => items.filter((item) => item.category === activeCategory),
    [items, activeCategory],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: ShopItem; index: number }) => (
      <Animated.View
        entering={RNRFadeIn.delay(index * 50).duration(200)}
        style={{ width: CARD_WIDTH }}
      >
        <ShopItemCard
          item={item}
          isOwned={ownedItemIds.has(item.id)}
          isPremiumUser={isPremiumUser}
          onPress={onItemPress}
        />
      </Animated.View>
    ),
    [ownedItemIds, isPremiumUser, onItemPress],
  );

  const keyExtractor = useCallback((item: ShopItem) => item.id, []);

  return (
    <View style={styles.container}>
      {/* Category Tabs */}
      <View style={styles.tabsRow}>
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.key;
          return (
            <Pressable
              key={cat.key}
              onPress={() => setActiveCategory(cat.key)}
              style={[styles.tab, isActive && styles.tabActive]}
              accessibilityLabel={cat.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <Text style={styles.tabIcon}>{cat.icon}</Text>
              <Text
                variant="caption"
                weight={isActive ? 'bold' : 'regular'}
                color={isActive ? colors.accent.gold : colors.neutral.gray400}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Items Grid */}
      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.gridContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text variant="body" color={colors.neutral.gray500} align="center">
              No items in this category yet.
            </Text>
          </View>
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navyLight,
  },
  tabActive: {
    backgroundColor: `${colors.accent.gold}18`,
    borderWidth: borders.width.thin,
    borderColor: colors.accent.gold,
  },
  tabIcon: {
    fontSize: 14,
  },
  gridContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: spacing['3xl'],
  },
  row: {
    gap: COLUMN_GAP,
    marginBottom: COLUMN_GAP,
  },
  emptyContainer: {
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
});
