import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@components/ui/Text';
import { PressableScale } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  category: 'hats' | 'clothes' | 'accessories' | 'backgrounds';
  rarity: ItemRarity;
  priceCoins: number | null;
  priceGems: number | null;
  isPremiumOnly: boolean;
  description?: string;
}

const RARITY_COLORS: Record<ItemRarity, string> = {
  common: colors.neutral.gray400,
  rare: colors.semantic.info,
  epic: '#8B5CF6',
  legendary: colors.accent.gold,
};

const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ShopItemCardProps {
  item: ShopItem;
  isOwned: boolean;
  isPremiumUser: boolean;
  onPress: (item: ShopItem) => void;
}

/**
 * Card for an individual shop item in the 2-column grid.
 * Shows the item emoji, name, price, rarity border, and ownership/premium state.
 */
export function ShopItemCard({ item, isOwned, isPremiumUser, onPress }: ShopItemCardProps) {
  const rarityColor = RARITY_COLORS[item.rarity];
  const isLocked = item.isPremiumOnly && !isPremiumUser;

  return (
    <PressableScale
      onPress={() => onPress(item)}
      disabled={isOwned}
      style={StyleSheet.flatten([styles.card, { borderColor: rarityColor }, isOwned && styles.cardOwned, isLocked && styles.cardLocked])}
      accessibilityLabel={`${item.name}, ${RARITY_LABELS[item.rarity]}, ${
        isOwned ? 'owned' : item.priceCoins ? `${item.priceCoins} coins` : `${item.priceGems} gems`
      }`}
      accessibilityRole="button"
    >
      {/* Rarity indicator strip */}
      <View style={[styles.rarityStrip, { backgroundColor: rarityColor }]} />

      {/* Premium badge */}
      {item.isPremiumOnly && !isOwned && (
        <View style={styles.premiumBadge}>
          <Ionicons name="diamond" size={10} color={colors.accent.gold} />
          <Text variant="caption" color={colors.accent.gold} style={styles.premiumText}>
            PRO
          </Text>
        </View>
      )}

      {/* Owned overlay */}
      {isOwned && (
        <View style={styles.ownedOverlay}>
          <Ionicons name="checkmark-circle" size={28} color={colors.accent.jade} />
        </View>
      )}

      {/* Item Image / Emoji */}
      <View style={styles.emojiContainer}>
        <Text style={styles.emoji}>{item.emoji}</Text>
      </View>

      {/* Name */}
      <Text
        variant="bodySmall"
        weight="semiBold"
        numberOfLines={1}
        color={isLocked ? colors.neutral.gray500 : colors.neutral.cream}
      >
        {item.name}
      </Text>

      {/* Price */}
      {isOwned ? (
        <Text variant="caption" weight="semiBold" color={colors.accent.jade}>
          Owned
        </Text>
      ) : (
        <View style={styles.priceRow}>
          {item.priceCoins !== null && (
            <View style={styles.pricePill}>
              <Text style={styles.coinIcon}>{'🪙'}</Text>
              <Text variant="caption" weight="bold" color={colors.semantic.warning}>
                {item.priceCoins}
              </Text>
            </View>
          )}
          {item.priceGems !== null && (
            <View style={styles.pricePill}>
              <Text style={styles.coinIcon}>{'💎'}</Text>
              <Text variant="caption" weight="bold" color={colors.semantic.info}>
                {item.priceGems}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Rarity label */}
      <Text variant="caption" color={rarityColor} style={styles.rarityLabel}>
        {RARITY_LABELS[item.rarity]}
      </Text>
    </PressableScale>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    padding: spacing.md,
    gap: spacing.xs,
    alignItems: 'center',
    overflow: 'hidden',
    minHeight: 170,
    ...shadows.sm,
  },
  cardOwned: {
    opacity: 0.75,
  },
  cardLocked: {
    opacity: 0.55,
  },
  rarityStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  premiumBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(212,165,116,0.12)',
    borderRadius: borders.radius.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  premiumText: {
    fontSize: 9,
  },
  ownedOverlay: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    zIndex: 2,
  },
  emojiContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.xs,
  },
  emoji: {
    fontSize: 32,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  pricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  coinIcon: {
    fontSize: 12,
  },
  rarityLabel: {
    fontSize: 10,
    marginTop: 2,
  },
});
