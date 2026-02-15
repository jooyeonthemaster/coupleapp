import React, { useCallback } from 'react';
import { View, StyleSheet, Modal, Pressable } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import type { ShopItem } from './ShopItemCard';

// ---------------------------------------------------------------------------
// Rarity display
// ---------------------------------------------------------------------------

const RARITY_COLORS: Record<string, string> = {
  common: colors.neutral.gray400,
  rare: colors.semantic.info,
  epic: '#8B5CF6',
  legendary: colors.accent.gold,
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface PurchaseModalProps {
  visible: boolean;
  item: ShopItem | null;
  /** Current coin balance */
  coins: number;
  /** Current gem balance */
  gems: number;
  loading?: boolean;
  onConfirm: (item: ShopItem) => void;
  onCancel: () => void;
}

/**
 * Purchase confirmation modal for shop items.
 * Shows item preview, price, current balance, and insufficient funds warning.
 */
export function PurchaseModal({
  visible,
  item,
  coins,
  gems,
  loading = false,
  onConfirm,
  onCancel,
}: PurchaseModalProps) {
  const handleConfirm = useCallback(() => {
    if (item) onConfirm(item);
  }, [item, onConfirm]);

  if (!item) return null;

  const usingCoins = item.priceCoins !== null;
  const price = usingCoins ? item.priceCoins! : item.priceGems!;
  const balance = usingCoins ? coins : gems;
  const currencyLabel = usingCoins ? 'coins' : 'gems';
  const currencyIcon = usingCoins ? '🪙' : '💎';
  const canAfford = balance >= price;
  const rarityColor = RARITY_COLORS[item.rarity] ?? colors.neutral.gray400;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />

        <Animated.View
          entering={SlideInDown.springify().damping(20).stiffness(150)}
          style={styles.sheet}
        >
          {/* Item Preview */}
          <View style={[styles.previewCircle, { borderColor: rarityColor }]}>
            <Text style={styles.previewEmoji}>{item.emoji}</Text>
          </View>

          <Text variant="h3" weight="bold" color={colors.neutral.cream} align="center">
            {item.name}
          </Text>

          {item.description && (
            <Text variant="bodySmall" color={colors.neutral.gray300} align="center">
              {item.description}
            </Text>
          )}

          {/* Price + Balance */}
          <View style={styles.priceSection}>
            <View style={styles.priceRow}>
              <Text variant="body" color={colors.neutral.gray400}>Price</Text>
              <View style={styles.priceValue}>
                <Text style={styles.currencyEmoji}>{currencyIcon}</Text>
                <Text variant="h3" weight="bold" color={colors.accent.gold}>
                  {price}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.priceRow}>
              <Text variant="body" color={colors.neutral.gray400}>Your balance</Text>
              <View style={styles.priceValue}>
                <Text style={styles.currencyEmoji}>{currencyIcon}</Text>
                <Text
                  variant="h3"
                  weight="bold"
                  color={canAfford ? colors.neutral.cream : colors.semantic.error}
                >
                  {balance}
                </Text>
              </View>
            </View>

            {!canAfford && (
              <View style={styles.warningRow}>
                <Ionicons
                  name="warning"
                  size={16}
                  color={colors.semantic.error}
                />
                <Text variant="bodySmall" color={colors.semantic.error}>
                  Not enough {currencyLabel}! You need{' '}
                  {price - balance} more.
                </Text>
              </View>
            )}
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Button
              onPress={handleConfirm}
              variant="primary"
              size="lg"
              fullWidth
              disabled={!canAfford}
              loading={loading}
              icon={
                <Text style={{ fontSize: 16 }}>{currencyIcon}</Text>
              }
            >
              {canAfford
                ? `Buy for ${price} ${currencyLabel}`
                : `Not enough ${currencyLabel}`}
            </Button>

            <Pressable
              onPress={onCancel}
              style={styles.cancelBtn}
              accessibilityLabel="Cancel purchase"
              accessibilityRole="button"
            >
              <Text variant="body" color={colors.neutral.gray400}>
                Cancel
              </Text>
            </Pressable>
          </View>

          {/* After purchase balance */}
          {canAfford && (
            <Text variant="caption" color={colors.neutral.gray500} align="center">
              Balance after purchase: {currencyIcon} {balance - price}
            </Text>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.primary.navyLight,
    borderTopLeftRadius: borders.radius.xl,
    borderTopRightRadius: borders.radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing['4xl'],
    alignItems: 'center',
    gap: spacing.sm,
    ...shadows.lg,
  },
  previewCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.thick,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  previewEmoji: {
    fontSize: 48,
  },
  priceSection: {
    width: '100%',
    backgroundColor: colors.primary.navy,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.md,
    marginVertical: spacing.md,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  currencyEmoji: {
    fontSize: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.neutral.gray600,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: `${colors.semantic.error}15`,
    borderRadius: borders.radius.md,
    padding: spacing.sm,
  },
  actions: {
    width: '100%',
    gap: spacing.base,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  cancelBtn: {
    paddingVertical: spacing.sm,
  },
});
