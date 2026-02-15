import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { Badge } from '@components/ui/Badge';
import { PressableScale } from '@components/animated/PressableScale';
import { FadeIn } from '@components/animated/FadeIn';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { lightImpact, notificationSuccess } from '@lib/utils/haptics';

type ShopCategory = 'hats' | 'clothes' | 'accessories' | 'backgrounds';
type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  currency: 'coin' | 'gem';
  rarity: ItemRarity;
  category: ShopCategory;
  owned: boolean;
}

const RARITY_CONFIG: Record<
  ItemRarity,
  { color: string; label: string; borderColor: string }
> = {
  common: {
    color: colors.neutral.gray500,
    label: 'Common',
    borderColor: colors.neutral.gray400,
  },
  rare: {
    color: colors.semantic.info,
    label: 'Rare',
    borderColor: colors.semantic.info,
  },
  epic: {
    color: '#8B5CF6',
    label: 'Epic',
    borderColor: '#8B5CF6',
  },
  legendary: {
    color: colors.accent.gold,
    label: 'Legendary',
    borderColor: colors.accent.gold,
  },
};

const CATEGORY_CONFIG: Record<ShopCategory, { icon: string; label: string }> = {
  hats: { icon: '\uD83C\uDFA9', label: 'Hats' },
  clothes: { icon: '\uD83D\uDC55', label: 'Clothes' },
  accessories: { icon: '\uD83D\uDC8D', label: 'Accessories' },
  backgrounds: { icon: '\uD83C\uDF05', label: 'Backgrounds' },
};

const SHOP_ITEMS: ShopItem[] = [
  // Hats
  { id: 'h1', name: 'Party Hat', emoji: '\uD83C\uDF89', price: 50, currency: 'coin', rarity: 'common', category: 'hats', owned: false },
  { id: 'h2', name: 'Crown', emoji: '\uD83D\uDC51', price: 200, currency: 'coin', rarity: 'rare', category: 'hats', owned: false },
  { id: 'h3', name: 'Wizard Hat', emoji: '\uD83E\uDDD9', price: 500, currency: 'coin', rarity: 'epic', category: 'hats', owned: true },
  { id: 'h4', name: 'Halo', emoji: '\uD83D\uDE07', price: 50, currency: 'gem', rarity: 'legendary', category: 'hats', owned: false },

  // Clothes
  { id: 'c1', name: 'Red Scarf', emoji: '\uD83E\uDDE3', price: 30, currency: 'coin', rarity: 'common', category: 'clothes', owned: true },
  { id: 'c2', name: 'Tuxedo', emoji: '\uD83E\uDD35', price: 300, currency: 'coin', rarity: 'rare', category: 'clothes', owned: false },
  { id: 'c3', name: 'Royal Robe', emoji: '\uD83D\uDC58', price: 600, currency: 'coin', rarity: 'epic', category: 'clothes', owned: false },
  { id: 'c4', name: 'Wings', emoji: '\uD83E\uDEB6', price: 100, currency: 'gem', rarity: 'legendary', category: 'clothes', owned: false },

  // Accessories
  { id: 'a1', name: 'Bow Tie', emoji: '\uD83C\uDF80', price: 40, currency: 'coin', rarity: 'common', category: 'accessories', owned: false },
  { id: 'a2', name: 'Glasses', emoji: '\uD83D\uDC53', price: 100, currency: 'coin', rarity: 'common', category: 'accessories', owned: true },
  { id: 'a3', name: 'Magic Wand', emoji: '\uD83E\uDE84', price: 400, currency: 'coin', rarity: 'epic', category: 'accessories', owned: false },
  { id: 'a4', name: 'Love Aura', emoji: '\uD83D\uDC97', price: 80, currency: 'gem', rarity: 'legendary', category: 'accessories', owned: false },

  // Backgrounds
  { id: 'b1', name: 'Starry Night', emoji: '\uD83C\uDF03', price: 80, currency: 'coin', rarity: 'common', category: 'backgrounds', owned: true },
  { id: 'b2', name: 'Cherry Blossom', emoji: '\uD83C\uDF38', price: 250, currency: 'coin', rarity: 'rare', category: 'backgrounds', owned: false },
  { id: 'b3', name: 'Aurora', emoji: '\uD83C\uDF0C', price: 700, currency: 'coin', rarity: 'epic', category: 'backgrounds', owned: false },
  { id: 'b4', name: 'Celestial Palace', emoji: '\uD83C\uDFEF', price: 150, currency: 'gem', rarity: 'legendary', category: 'backgrounds', owned: false },
];

function CategoryTab({
  category,
  isActive,
  onPress,
}: {
  category: ShopCategory;
  isActive: boolean;
  onPress: () => void;
}) {
  const config = CATEGORY_CONFIG[category];

  return (
    <PressableScale
      onPress={onPress}
      style={StyleSheet.flatten([
        tabStyles.tab,
        isActive && tabStyles.tabActive,
      ]) as ViewStyle}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
    >
      <Text style={tabStyles.icon}>{config.icon}</Text>
      <Text
        variant="caption"
        weight={isActive ? 'semiBold' : 'regular'}
        color={isActive ? colors.accent.gold : colors.neutral.gray400}
      >
        {config.label}
      </Text>
    </PressableScale>
  );
}

const tabStyles = StyleSheet.create({
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xs,
    borderRadius: borders.radius.md,
  },
  tabActive: {
    backgroundColor: colors.accent.gold + '15',
    borderWidth: 1,
    borderColor: colors.accent.gold + '30',
  },
  icon: {
    fontSize: 20,
  },
});

function ItemCard({
  item,
  onPress,
}: {
  item: ShopItem;
  onPress: () => void;
}) {
  const rarity = RARITY_CONFIG[item.rarity];

  return (
    <PressableScale
      onPress={onPress}
      style={StyleSheet.flatten([
        itemStyles.card,
        { borderColor: rarity.borderColor + '40' },
      ]) as ViewStyle}
      activeScale={0.94}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${rarity.label}, ${item.price} ${item.currency}s${item.owned ? ', already owned' : ''}`}
    >
      {/* Rarity glow for legendary/epic */}
      {(item.rarity === 'legendary' || item.rarity === 'epic') && (
        <View
          style={[
            itemStyles.rarityGlow,
            { backgroundColor: rarity.borderColor + '10' },
          ]}
        />
      )}

      <View style={[itemStyles.emojiContainer, { backgroundColor: rarity.borderColor + '15' }]}>
        <Text style={itemStyles.emoji}>{item.emoji}</Text>
        {item.owned && (
          <View style={itemStyles.ownedOverlay}>
            <Text style={itemStyles.checkmark}>{'\u2713'}</Text>
          </View>
        )}
      </View>

      <Text
        variant="bodySmall"
        weight="medium"
        color={colors.neutral.cream}
        numberOfLines={1}
      >
        {item.name}
      </Text>

      <View style={itemStyles.priceRow}>
        <Text style={itemStyles.currencyIcon}>
          {item.currency === 'coin' ? '\uD83E\uDE99' : '\uD83D\uDC8E'}
        </Text>
        <Text variant="bodySmall" weight="semiBold" color={rarity.color}>
          {item.price}
        </Text>
      </View>

      <View style={[itemStyles.rarityBadge, { backgroundColor: rarity.borderColor + '20' }]}>
        <Text
          variant="caption"
          weight="semiBold"
          color={rarity.color}
          style={itemStyles.rarityText}
        >
          {rarity.label}
        </Text>
      </View>
    </PressableScale>
  );
}

const itemStyles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '44%',
    maxWidth: '48%',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  rarityGlow: {
    ...StyleSheet.absoluteFillObject,
  },
  emojiContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  emoji: {
    fontSize: 30,
  },
  ownedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    fontSize: 24,
    color: colors.accent.jade,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  currencyIcon: {
    fontSize: 14,
  },
  rarityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borders.radius.full,
  },
  rarityText: {
    fontSize: 9,
    textTransform: 'uppercase',
  },
});

function PurchaseModal({
  item,
  visible,
  onClose,
  onConfirm,
}: {
  item: ShopItem | null;
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!item) return null;
  const rarity = RARITY_CONFIG[item.rarity];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={modalStyles.overlay}>
        <View style={modalStyles.content}>
          <View style={[modalStyles.emojiCircle, { backgroundColor: rarity.borderColor + '20' }]}>
            <Text style={modalStyles.emoji}>{item.emoji}</Text>
          </View>

          <Text variant="h3" color={colors.neutral.cream} align="center">
            {item.name}
          </Text>

          <View style={[modalStyles.rarityTag, { backgroundColor: rarity.borderColor + '20' }]}>
            <Text variant="caption" weight="semiBold" color={rarity.color}>
              {rarity.label}
            </Text>
          </View>

          <View style={modalStyles.priceRow}>
            <Text style={modalStyles.currencyIcon}>
              {item.currency === 'coin' ? '\uD83E\uDE99' : '\uD83D\uDC8E'}
            </Text>
            <Text variant="h2" color={colors.accent.gold}>
              {item.price}
            </Text>
          </View>

          <Text variant="bodySmall" color={colors.neutral.gray500} align="center">
            Purchase this item for your pet?
          </Text>

          <View style={modalStyles.actions}>
            <Button variant="ghost" onPress={onClose} style={modalStyles.cancelBtn}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onPress={onConfirm}
              style={modalStyles.confirmBtn}
            >
              Purchase
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  content: {
    width: '100%',
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    padding: spacing['2xl'],
    alignItems: 'center',
    gap: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
    ...shadows.lg,
  },
  emojiCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 40,
  },
  rarityTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  currencyIcon: {
    fontSize: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 1,
  },
});

export default function PetShopScreen() {
  const [activeCategory, setActiveCategory] = useState<ShopCategory>('hats');
  const [selectedItem, setSelectedItem] = useState<ShopItem | null>(null);
  const [showModal, setShowModal] = useState(false);

  const coins = 1250;
  const gems = 15;

  const filteredItems = SHOP_ITEMS.filter(
    (item) => item.category === activeCategory,
  );

  const handleItemPress = useCallback((item: ShopItem) => {
    lightImpact();
    if (item.owned) return;
    setSelectedItem(item);
    setShowModal(true);
  }, []);

  const handlePurchase = useCallback(() => {
    notificationSuccess();
    setShowModal(false);
    setSelectedItem(null);
  }, []);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/(tabs)');
    }
  }, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backArrow}>{'\u2190'}</Text>
          </Pressable>

          <Text variant="h3" color={colors.neutral.cream} style={styles.title}>
            Pet Shop
          </Text>

          {/* Currency display */}
          <View style={styles.currencyRow}>
            <View style={styles.currencyChip}>
              <Text style={styles.currencyIcon}>{'\uD83E\uDE99'}</Text>
              <Text variant="bodySmall" weight="semiBold" color={colors.accent.gold}>
                {coins.toLocaleString()}
              </Text>
            </View>
            <View style={styles.currencyChip}>
              <Text style={styles.currencyIcon}>{'\uD83D\uDC8E'}</Text>
              <Text variant="bodySmall" weight="semiBold" color={colors.semantic.info}>
                {gems}
              </Text>
            </View>
          </View>
        </View>

        {/* Category tabs */}
        <FadeIn delay={100}>
          <View style={styles.tabs}>
            {(Object.keys(CATEGORY_CONFIG) as ShopCategory[]).map((cat) => (
              <CategoryTab
                key={cat}
                category={cat}
                isActive={activeCategory === cat}
                onPress={() => setActiveCategory(cat)}
              />
            ))}
          </View>
        </FadeIn>

        {/* Items grid */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContent}
        >
          <FadeIn delay={200}>
            <View style={styles.grid}>
              {filteredItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onPress={() => handleItemPress(item)}
                />
              ))}
            </View>
          </FadeIn>
        </ScrollView>

        {/* Purchase modal */}
        <PurchaseModal
          item={selectedItem}
          visible={showModal}
          onClose={() => setShowModal(false)}
          onConfirm={handlePurchase}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.base,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '60',
  },
  backArrow: {
    fontSize: 20,
    color: colors.neutral.gray500,
  },
  title: {
    flex: 1,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  currencyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.navyMedium,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
  },
  currencyIcon: {
    fontSize: 14,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
  },
  gridContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['4xl'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
