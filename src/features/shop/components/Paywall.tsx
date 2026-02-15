import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert, Linking } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { useSubscription } from '../hooks/useSubscription';

// ---------------------------------------------------------------------------
// Feature Comparison Data
// ---------------------------------------------------------------------------

interface FeatureRow {
  feature: string;
  free: string;
  premium: string;
  icon: string;
}

const FEATURE_ROWS: FeatureRow[] = [
  { feature: 'Pet Chat', free: '5 / day', premium: 'Unlimited', icon: 'chatbubble-ellipses' },
  { feature: 'Tarot Reading', free: '1 / day', premium: 'Unlimited', icon: 'sparkles' },
  { feature: 'Face Reading', free: '1 trial', premium: 'Unlimited', icon: 'person' },
  { feature: 'Palm Reading', free: '1 trial', premium: 'Unlimited', icon: 'hand-left' },
  { feature: 'Conflict Judge', free: '3 / month', premium: 'Unlimited', icon: 'scale' },
  { feature: 'Daily Fortune', free: 'Basic', premium: 'Detailed', icon: 'moon' },
  { feature: 'Ad-free', free: '--', premium: 'Included', icon: 'ban' },
  { feature: 'Premium Pet Items', free: '--', premium: 'Included', icon: 'shirt' },
  { feature: 'Priority Support', free: '--', premium: 'Included', icon: 'headset' },
];

// ---------------------------------------------------------------------------
// Decorative Shimmer
// ---------------------------------------------------------------------------

function GoldShimmer() {
  const translateX = useSharedValue(-200);

  React.useEffect(() => {
    translateX.value = withRepeat(
      withTiming(400, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      -1,
      false,
    );
  }, [translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <Animated.View style={[styles.shimmer, animatedStyle]} pointerEvents="none" />
  );
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface PaywallProps {
  onDismiss?: () => void;
  /** If true, show the compact inline version (no dismiss). */
  inline?: boolean;
}

/**
 * Premium paywall with feature comparison, plan cards, and subscribe CTAs.
 */
export function Paywall({ onDismiss, inline = false }: PaywallProps) {
  const { purchase, restore, loading, prices, isPremium } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');

  const handlePurchase = useCallback(async () => {
    const success = await purchase(selectedPlan);
    if (success) {
      Alert.alert('Welcome to Premium!', 'You now have full access to all features.');
      onDismiss?.();
    } else {
      Alert.alert(
        'Coming Soon',
        'In-app purchases will be available when the app launches.',
      );
    }
  }, [purchase, selectedPlan, onDismiss]);

  const handleRestore = useCallback(async () => {
    const success = await restore();
    if (success) {
      Alert.alert('Restored!', 'Your premium access has been restored.');
      onDismiss?.();
    } else {
      Alert.alert(
        'Restore',
        'Purchase restoration will be available when the app launches.',
      );
    }
  }, [restore, onDismiss]);

  if (isPremium) return null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Close button */}
      {!inline && onDismiss && (
        <Pressable
          onPress={onDismiss}
          style={styles.closeBtn}
          hitSlop={12}
          accessibilityLabel="Close paywall"
          accessibilityRole="button"
        >
          <Ionicons name="close" size={24} color={colors.neutral.gray300} />
        </Pressable>
      )}

      {/* Hero */}
      <FadeIn style={styles.heroSection}>
        <View style={styles.diamondBg}>
          <Ionicons name="diamond" size={48} color={colors.accent.gold} />
        </View>
        <Text variant="h1" weight="bold" color={colors.accent.gold} align="center">
          Go Premium
        </Text>
        <Text
          variant="body"
          color={colors.neutral.gray300}
          align="center"
          style={styles.heroSubtitle}
        >
          Unlock unlimited readings, premium pet items, and an ad-free experience
          for you and your partner.
        </Text>
      </FadeIn>

      {/* Feature Comparison Table */}
      <FadeIn delay={150} style={styles.tableContainer}>
        {/* Header */}
        <View style={[styles.tableRow, styles.tableHeader]}>
          <View style={styles.featureCol}>
            <Text variant="caption" weight="semiBold" color={colors.neutral.gray400}>
              Feature
            </Text>
          </View>
          <View style={styles.planCol}>
            <Text variant="caption" weight="semiBold" color={colors.neutral.gray400}>
              Free
            </Text>
          </View>
          <View style={styles.planCol}>
            <Text variant="caption" weight="bold" color={colors.accent.gold}>
              Premium
            </Text>
          </View>
        </View>

        {/* Rows */}
        {FEATURE_ROWS.map((row, idx) => {
          const isEven = idx % 2 === 0;
          return (
            <View
              key={row.feature}
              style={[
                styles.tableRow,
                isEven && styles.tableRowAlt,
                idx === FEATURE_ROWS.length - 1 && styles.tableRowLast,
              ]}
            >
              <View style={styles.featureCol}>
                <View style={styles.featureLabel}>
                  <Ionicons
                    name={row.icon as any}
                    size={14}
                    color={colors.neutral.gray400}
                  />
                  <Text variant="bodySmall" numberOfLines={1}>{row.feature}</Text>
                </View>
              </View>
              <View style={styles.planCol}>
                <Text
                  variant="caption"
                  color={row.free === '--' ? colors.neutral.gray600 : colors.neutral.gray300}
                >
                  {row.free}
                </Text>
              </View>
              <View style={styles.planCol}>
                <Text variant="caption" weight="semiBold" color={colors.accent.goldLight}>
                  {row.premium}
                </Text>
              </View>
            </View>
          );
        })}
      </FadeIn>

      {/* Plan Cards */}
      <FadeIn delay={300} style={styles.plansSection}>
        {/* Monthly */}
        <Pressable
          onPress={() => setSelectedPlan('monthly')}
          accessibilityLabel="Select monthly plan"
          accessibilityRole="radio"
          accessibilityState={{ selected: selectedPlan === 'monthly' }}
        >
          <Card
            variant={selectedPlan === 'monthly' ? 'elevated' : 'outlined'}
            padding="base"
            style={StyleSheet.flatten([styles.planCard, selectedPlan === 'monthly' && styles.planCardSelected])}
          >
            <View style={styles.planRow}>
              <View style={styles.planRadio}>
                <View
                  style={[
                    styles.radioOuter,
                    selectedPlan === 'monthly' && styles.radioOuterActive,
                  ]}
                >
                  {selectedPlan === 'monthly' && <View style={styles.radioInner} />}
                </View>
              </View>
              <View style={styles.planInfo}>
                <Text variant="body" weight="semiBold">Monthly</Text>
                <Text variant="caption" color={colors.neutral.gray400}>
                  Billed monthly
                </Text>
              </View>
              <View style={styles.planPrice}>
                <Text variant="h3" weight="bold" color={colors.accent.gold}>
                  {prices.monthly.price}
                </Text>
                <Text variant="caption" color={colors.neutral.gray500}>
                  /mo
                </Text>
              </View>
            </View>
          </Card>
        </Pressable>

        {/* Yearly */}
        <Pressable
          onPress={() => setSelectedPlan('yearly')}
          accessibilityLabel="Select yearly plan"
          accessibilityRole="radio"
          accessibilityState={{ selected: selectedPlan === 'yearly' }}
        >
          <Card
            variant={selectedPlan === 'yearly' ? 'elevated' : 'outlined'}
            padding="base"
            style={StyleSheet.flatten([styles.planCard, selectedPlan === 'yearly' && styles.planCardSelected])}
          >
            {/* Savings badge */}
            <View style={styles.savingsBadge}>
              <Text variant="caption" weight="bold" color={colors.neutral.white}>
                Save 40%
              </Text>
            </View>

            <View style={styles.planRow}>
              <View style={styles.planRadio}>
                <View
                  style={[
                    styles.radioOuter,
                    selectedPlan === 'yearly' && styles.radioOuterActive,
                  ]}
                >
                  {selectedPlan === 'yearly' && <View style={styles.radioInner} />}
                </View>
              </View>
              <View style={styles.planInfo}>
                <Text variant="body" weight="semiBold">Annual</Text>
                <Text variant="caption" color={colors.neutral.gray400}>
                  {prices.yearly.monthlyEquivalent}/mo, billed annually
                </Text>
              </View>
              <View style={styles.planPrice}>
                <Text variant="h3" weight="bold" color={colors.accent.gold}>
                  {prices.yearly.price}
                </Text>
                <Text variant="caption" color={colors.neutral.gray500}>
                  /yr
                </Text>
              </View>
            </View>
            <GoldShimmer />
          </Card>
        </Pressable>
      </FadeIn>

      {/* Subscribe CTA */}
      <FadeIn delay={450} style={styles.ctaSection}>
        <Button
          onPress={handlePurchase}
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
        >
          {selectedPlan === 'yearly'
            ? `Subscribe for ${prices.yearly.price}/year`
            : `Subscribe for ${prices.monthly.price}/month`}
        </Button>

        <View style={styles.linksRow}>
          <Pressable
            onPress={handleRestore}
            style={styles.linkBtn}
            accessibilityLabel="Restore purchases"
          >
            <Text variant="caption" color={colors.accent.gold} weight="semiBold">
              Restore Purchases
            </Text>
          </Pressable>

          <Text variant="caption" color={colors.neutral.gray600}>|</Text>

          <Pressable
            onPress={() => Linking.openURL('https://example.com/terms')}
            style={styles.linkBtn}
            accessibilityLabel="Terms of service"
          >
            <Text variant="caption" color={colors.neutral.gray400}>
              Terms
            </Text>
          </Pressable>

          <Text variant="caption" color={colors.neutral.gray600}>|</Text>

          <Pressable
            onPress={() => Linking.openURL('https://example.com/privacy')}
            style={styles.linkBtn}
            accessibilityLabel="Privacy policy"
          >
            <Text variant="caption" color={colors.neutral.gray400}>
              Privacy
            </Text>
          </Pressable>
        </View>

        <Text
          variant="caption"
          color={colors.neutral.gray500}
          align="center"
          style={styles.legalText}
        >
          Subscription auto-renews unless cancelled 24 hours before the end of
          the current period. Manage subscriptions in your device settings.
        </Text>
      </FadeIn>
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary.navy,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing['5xl'],
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  diamondBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.accent.gold}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    paddingHorizontal: spacing.lg,
  },

  // Table
  tableContainer: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.xl,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  tableRowAlt: {
    backgroundColor: colors.primary.navyMedium,
  },
  tableRowLast: {
    borderBottomLeftRadius: borders.radius.lg,
    borderBottomRightRadius: borders.radius.lg,
  },
  tableHeader: {
    backgroundColor: colors.primary.navy,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray600,
  },
  featureCol: {
    flex: 2,
  },
  featureLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  planCol: {
    flex: 1,
    alignItems: 'center',
  },

  // Plans
  plansSection: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  planCard: {
    borderColor: colors.neutral.gray600,
    overflow: 'hidden',
  },
  planCardSelected: {
    borderWidth: borders.width.thick,
    borderColor: colors.accent.gold,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  planRadio: {
    marginRight: spacing.md,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.neutral.gray500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: colors.accent.gold,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accent.gold,
  },
  planInfo: {
    flex: 1,
    gap: 2,
  },
  planPrice: {
    alignItems: 'flex-end',
  },
  savingsBadge: {
    position: 'absolute',
    top: -1,
    right: spacing.base,
    backgroundColor: colors.accent.gold,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderBottomLeftRadius: borders.radius.sm,
    borderBottomRightRadius: borders.radius.sm,
    zIndex: 2,
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 60,
    backgroundColor: 'rgba(212,165,116,0.06)',
    transform: [{ skewX: '-15deg' }],
  },

  // CTA
  ctaSection: {
    gap: spacing.base,
    alignItems: 'center',
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  linkBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  legalText: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
});
