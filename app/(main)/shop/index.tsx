import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import Animated, {
  FadeIn as RNRFadeIn,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Skeleton } from '@components/ui/Skeleton';
import { PressableScale, FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useCurrency } from '@features/shop/hooks/useCurrency';
import { ShopGrid } from '@features/shop/components/ShopGrid';
import { PurchaseModal } from '@features/shop/components/PurchaseModal';
import { useShopItemsQuery, useUserItemsQuery } from '@queries/pet/useShopItemsQuery';
import { usePurchaseItemMutation } from '@queries/pet/usePetMutations';
import type { ShopItem } from '@features/shop/components/ShopItemCard';
import type { PetItem } from '@lib/types/pet';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Map a DB PetItem to the ShopItem shape used by ShopItemCard / ShopGrid */
function toShopItem(item: PetItem): ShopItem {
  const categoryMap: Record<string, ShopItem['category']> = {
    food: 'accessories',
    accessory: 'accessories',
    background: 'backgrounds',
    toy: 'accessories',
  };

  const rarityByPrice = (price: number): ShopItem['rarity'] => {
    if (price >= 300) return 'legendary';
    if (price >= 150) return 'epic';
    if (price >= 80) return 'rare';
    return 'common';
  };

  return {
    id: item.id,
    name: item.name,
    emoji: item.category === 'food' ? '\uD83C\uDF56' : item.category === 'toy' ? '\uD83C\uDFBE' : item.category === 'background' ? '\uD83C\uDF05' : '\uD83C\uDF80',
    category: categoryMap[item.category] ?? 'accessories',
    rarity: rarityByPrice(item.price),
    priceCoins: item.currency === 'coin' ? item.price : null,
    priceGems: item.currency === 'gem' ? item.price : null,
    isPremiumOnly: item.is_premium,
    description: item.description,
  };
}

// Mock currency packs (in-app purchases, not from DB)
const CURRENCY_PACKS = [
  { id: 'pack-01', gems: 10, price: '$0.99', label: 'Handful', emoji: '\uD83D\uDC8E' },
  { id: 'pack-02', gems: 50, price: '$3.99', label: 'Pouch', emoji: '\uD83D\uDC5D', popular: true },
  { id: 'pack-03', gems: 120, price: '$7.99', label: 'Chest', emoji: '\uD83E\uDDF3' },
  { id: 'pack-04', gems: 300, price: '$14.99', label: 'Vault', emoji: '\uD83C\uDFE6', best: true },
];

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function ShopLoadingSkeleton() {
  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.base, gap: spacing.md, paddingTop: spacing.lg }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width={80} height={36} style={{ borderRadius: borders.radius.full, flex: 1 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <Skeleton variant="rectangular" height={170} style={{ flex: 1, borderRadius: borders.radius.lg }} />
        <Skeleton variant="rectangular" height={170} style={{ flex: 1, borderRadius: borders.radius.lg }} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <Skeleton variant="rectangular" height={170} style={{ flex: 1, borderRadius: borders.radius.lg }} />
        <Skeleton variant="rectangular" height={170} style={{ flex: 1, borderRadius: borders.radius.lg }} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type ShopTab = 'items' | 'currency';

export default function ShopScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const isPremium = user?.is_premium ?? false;
  const { coins, gems, spendCoins, spendGems } = useCurrency();

  const [activeTab, setActiveTab] = useState<ShopTab>('items');
  const [purchaseItem, setPurchaseItem] = useState<ShopItem | null>(null);
  const [purchaseLoading, setPurchaseLoading] = useState(false);

  // Fetch shop items from API
  const { data: dbItems, isLoading: shopLoading } = useShopItemsQuery();

  // Fetch user's owned items from API
  const { data: userItems } = useUserItemsQuery(user?.id);

  // Purchase mutation
  const purchaseMutation = usePurchaseItemMutation(user?.id);

  // Map DB items to ShopItem format
  const shopItems: ShopItem[] = useMemo(() => {
    if (!dbItems || dbItems.length === 0) return [];
    return dbItems.map(toShopItem);
  }, [dbItems]);

  // Build set of owned item IDs
  const ownedIds = useMemo(() => {
    if (!userItems) return new Set<string>();
    return new Set(userItems.map((ui) => ui.item_id));
  }, [userItems]);

  const handleItemPress = useCallback((item: ShopItem) => {
    if (item.isPremiumOnly && !isPremium) {
      Alert.alert('Premium Only', 'This item is exclusive to Premium subscribers.');
      return;
    }
    setPurchaseItem(item);
  }, [isPremium]);

  const handleConfirmPurchase = useCallback(
    async (item: ShopItem) => {
      setPurchaseLoading(true);
      try {
        // Try server-side purchase first
        await purchaseMutation.mutateAsync({ itemId: item.id });

        // Also update local currency
        let success = true;
        if (item.priceCoins !== null) {
          success = await spendCoins(item.priceCoins, item.id);
        } else if (item.priceGems !== null) {
          success = await spendGems(item.priceGems, item.id);
        }

        setPurchaseItem(null);
        Alert.alert('Purchased!', `${item.name} has been added to your collection.`);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Purchase failed. Please try again.';
        if (message.toLowerCase().includes('insufficient') || message.toLowerCase().includes('enough')) {
          Alert.alert('Insufficient Funds', 'You do not have enough currency for this item.');
        } else {
          Alert.alert('Error', message);
        }
      } finally {
        setPurchaseLoading(false);
      }
    },
    [spendCoins, spendGems, purchaseMutation],
  );

  const handleCancelPurchase = useCallback(() => {
    setPurchaseItem(null);
  }, []);

  const handleBuyPack = useCallback((packId: string) => {
    Alert.alert('Coming Soon', 'In-app purchases will be available when the app launches.');
  }, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <PressableScale
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.neutral.cream} />
        </PressableScale>
        <Text variant="h3" weight="bold" color={colors.neutral.cream}>
          Pet Shop
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Balance Bar */}
      <FadeIn>
        <View style={styles.balanceBar}>
          <View style={styles.balancePill}>
            <Text style={styles.balanceIcon}>{'\uD83E\uDE99'}</Text>
            <Text variant="body" weight="bold" color={colors.semantic.warning}>
              {coins}
            </Text>
          </View>
          <View style={styles.balancePill}>
            <Text style={styles.balanceIcon}>{'\uD83D\uDC8E'}</Text>
            <Text variant="body" weight="bold" color={colors.semantic.info}>
              {gems}
            </Text>
            <Pressable
              onPress={() => setActiveTab('currency')}
              style={styles.addBtn}
              hitSlop={8}
              accessibilityLabel="Buy gems"
            >
              <Ionicons name="add" size={16} color={colors.neutral.white} />
            </Pressable>
          </View>
        </View>
      </FadeIn>

      {/* Tab Switch */}
      <View style={styles.tabRow}>
        <Pressable
          onPress={() => setActiveTab('items')}
          style={[styles.tabBtn, activeTab === 'items' && styles.tabBtnActive]}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'items' }}
        >
          <Ionicons
            name="shirt-outline"
            size={18}
            color={activeTab === 'items' ? colors.accent.gold : colors.neutral.gray400}
          />
          <Text
            variant="body"
            weight={activeTab === 'items' ? 'bold' : 'regular'}
            color={activeTab === 'items' ? colors.accent.gold : colors.neutral.gray400}
          >
            Pet Items
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('currency')}
          style={[styles.tabBtn, activeTab === 'currency' && styles.tabBtnActive]}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'currency' }}
        >
          <Ionicons
            name="diamond-outline"
            size={18}
            color={activeTab === 'currency' ? colors.accent.gold : colors.neutral.gray400}
          />
          <Text
            variant="body"
            weight={activeTab === 'currency' ? 'bold' : 'regular'}
            color={activeTab === 'currency' ? colors.accent.gold : colors.neutral.gray400}
          >
            Gems
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      {activeTab === 'items' ? (
        shopLoading ? (
          <ShopLoadingSkeleton />
        ) : (
          <ShopGrid
            items={shopItems}
            ownedItemIds={ownedIds}
            isPremiumUser={isPremium}
            onItemPress={handleItemPress}
          />
        )
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.currencyContent}
          showsVerticalScrollIndicator={false}
        >
          <FadeIn>
            <Text variant="body" color={colors.neutral.gray300} style={styles.currencyTitle}>
              Purchase gems to unlock exclusive items in the shop.
            </Text>
          </FadeIn>

          {CURRENCY_PACKS.map((pack, idx) => (
            <FadeIn key={pack.id} delay={idx * 80}>
              <PressableScale
                onPress={() => handleBuyPack(pack.id)}
                style={StyleSheet.flatten([styles.packCard, pack.best && styles.packCardBest])}
              >
                {pack.popular && (
                  <View style={styles.popularBadge}>
                    <Text variant="caption" weight="bold" color={colors.neutral.white}>
                      Popular
                    </Text>
                  </View>
                )}
                {pack.best && (
                  <View style={[styles.popularBadge, styles.bestBadge]}>
                    <Text variant="caption" weight="bold" color={colors.neutral.white}>
                      Best Value
                    </Text>
                  </View>
                )}

                <View style={styles.packLeft}>
                  <Text style={styles.packEmoji}>{pack.emoji}</Text>
                  <View>
                    <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                      {pack.label}
                    </Text>
                    <Text variant="bodySmall" color={colors.semantic.info}>
                      {pack.gems} Gems
                    </Text>
                  </View>
                </View>

                <View style={styles.packRight}>
                  <Text variant="h3" weight="bold" color={colors.accent.gold}>
                    {pack.price}
                  </Text>
                </View>
              </PressableScale>
            </FadeIn>
          ))}
        </ScrollView>
      )}

      {/* Purchase Modal */}
      <PurchaseModal
        visible={purchaseItem !== null}
        item={purchaseItem}
        coins={coins}
        gems={gems}
        loading={purchaseLoading}
        onConfirm={handleConfirmPurchase}
        onCancel={handleCancelPurchase}
      />
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  balanceBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.full,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  balanceIcon: {
    fontSize: 18,
  },
  addBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: borders.radius.lg,
    backgroundColor: colors.primary.navyLight,
  },
  tabBtnActive: {
    backgroundColor: `${colors.accent.gold}15`,
    borderWidth: borders.width.thin,
    borderColor: colors.accent.gold,
  },

  // Currency packs
  currencyContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['3xl'],
    gap: spacing.md,
  },
  currencyTitle: {
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  packCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
    overflow: 'visible',
    ...shadows.sm,
  },
  packCardBest: {
    borderColor: colors.accent.gold,
    borderWidth: borders.width.base,
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    right: spacing.base,
    backgroundColor: colors.semantic.info,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borders.radius.sm,
  },
  bestBadge: {
    backgroundColor: colors.accent.gold,
  },
  packLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  packEmoji: {
    fontSize: 32,
  },
  packRight: {
    alignItems: 'flex-end',
  },
});
