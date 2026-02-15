import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Pressable, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';

interface FeatureRow {
  feature: string;
  free: string;
  premium: string;
}

const FEATURE_COMPARISON: FeatureRow[] = [
  { feature: 'Pet Chat', free: '5/day', premium: 'Unlimited' },
  { feature: 'Daily Fortune', free: 'Basic', premium: 'Detailed' },
  { feature: 'Tarot Reading', free: '1/day', premium: 'Unlimited' },
  { feature: 'Face Reading', free: '1/day', premium: 'Unlimited' },
  { feature: 'Palm Reading', free: '1/day', premium: 'Unlimited' },
  { feature: 'Conflict Mediation', free: '3/month', premium: 'Unlimited' },
  { feature: 'Diary AI Analysis', free: '3/day', premium: 'Unlimited' },
  { feature: 'Destiny Reading', free: '1/year', premium: 'Unlimited' },
  { feature: 'Ad-free Experience', free: '--', premium: 'Yes' },
  { feature: 'Premium Pet Items', free: '--', premium: 'Yes' },
  { feature: 'Priority Support', free: '--', premium: 'Yes' },
];

interface SubscriptionData {
  isPremium: boolean;
  expiresAt: string | null;
}

export default function SubscriptionScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const session = useAuthStore((s) => s.session);
  const storeUser = useAuthStore((s) => s.user);
  const [subscription, setSubscription] = useState<SubscriptionData>({
    isPremium: storeUser?.is_premium ?? false,
    expiresAt: storeUser?.premium_expires_at ?? null,
  });

  // Fetch fresh subscription data on mount
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('profiles')
      .select('is_premium, premium_expires_at')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setSubscription({
            isPremium: data.is_premium ?? false,
            expiresAt: data.premium_expires_at ?? null,
          });
        }
      });
  }, [session?.user?.id]);

  const handleSubscribe = useCallback(
    async (plan: 'monthly' | 'yearly') => {
      setLoading(true);
      try {
        // TODO: Initiate in-app purchase
        // await purchaseSubscription(plan);
        Alert.alert(
          'Coming Soon',
          `${plan === 'monthly' ? 'Monthly' : 'Yearly'} subscription will be available when the app launches.`,
        );
      } catch {
        Alert.alert('Error', 'Purchase failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const handleRestorePurchases = useCallback(async () => {
    setLoading(true);
    try {
      // TODO: Restore in-app purchases
      // await restorePurchases();
      Alert.alert(
        'Restore',
        'Purchase restoration will be available when the app launches.',
      );
    } catch {
      Alert.alert('Error', 'Failed to restore purchases.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCancelSubscription = useCallback(() => {
    Alert.alert(
      'Cancel Subscription',
      'You will continue to have Premium access until the end of your billing period. Manage your subscription in your device settings.',
      [
        { text: 'OK', style: 'default' },
      ],
    );
  }, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.neutral.cream}
          />
        </Pressable>
        <Text variant="h3" weight="semiBold">
          Subscription
        </Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Current Plan Banner */}
        <Card
          variant={subscription.isPremium ? 'elevated' : 'filled'}
          padding="lg"
          style={StyleSheet.flatten([
            styles.planBanner,
            subscription.isPremium && styles.planBannerPremium,
          ])}
        >
          <View style={styles.planBannerContent}>
            <Ionicons
              name={subscription.isPremium ? 'diamond' : 'diamond-outline'}
              size={32}
              color={
                subscription.isPremium
                  ? colors.accent.gold
                  : colors.neutral.gray400
              }
            />
            <View style={styles.planBannerText}>
              <Text
                variant="h3"
                weight="bold"
                color={
                  subscription.isPremium
                    ? colors.accent.gold
                    : colors.neutral.cream
                }
              >
                {subscription.isPremium ? 'Premium' : 'Free Plan'}
              </Text>
              <Text variant="bodySmall" color={colors.neutral.gray300}>
                {subscription.isPremium
                  ? `Active until ${subscription.expiresAt ?? 'N/A'}`
                  : 'Upgrade to unlock all features'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Feature Comparison */}
        <Text variant="label" color={colors.neutral.gray300} style={styles.tableTitle}>
          FEATURE COMPARISON
        </Text>

        <View style={styles.table}>
          {/* Table Header */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <View style={styles.featureCell}>
              <Text variant="bodySmall" weight="semiBold" color={colors.neutral.gray300}>
                Feature
              </Text>
            </View>
            <View style={styles.planCell}>
              <Text variant="bodySmall" weight="semiBold" color={colors.neutral.gray300}>
                Free
              </Text>
            </View>
            <View style={styles.planCell}>
              <Text variant="bodySmall" weight="semiBold" color={colors.accent.gold}>
                Premium
              </Text>
            </View>
          </View>

          {/* Table Rows */}
          {FEATURE_COMPARISON.map((row, index) => {
            const isLast = index === FEATURE_COMPARISON.length - 1;
            const isEven = index % 2 === 0;

            return (
              <View
                key={row.feature}
                style={[
                  styles.tableRow,
                  isEven && styles.tableRowEven,
                  isLast && styles.tableRowLast,
                ]}
              >
                <View style={styles.featureCell}>
                  <Text variant="bodySmall">{row.feature}</Text>
                </View>
                <View style={styles.planCell}>
                  <Text
                    variant="bodySmall"
                    color={
                      row.free === '--'
                        ? colors.neutral.gray500
                        : colors.neutral.gray300
                    }
                  >
                    {row.free}
                  </Text>
                </View>
                <View style={styles.planCell}>
                  <Text
                    variant="bodySmall"
                    weight="semiBold"
                    color={colors.accent.goldLight}
                  >
                    {row.premium}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Pricing & Actions */}
        {!subscription.isPremium ? (
          <View style={styles.pricingSection}>
            {/* Monthly Plan */}
            <Card
              variant="outlined"
              padding="base"
              onPress={() => handleSubscribe('monthly')}
              style={styles.pricingCard}
            >
              <View style={styles.pricingRow}>
                <View>
                  <Text variant="body" weight="semiBold">
                    Monthly
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray300}>
                    Billed monthly
                  </Text>
                </View>
                <View style={styles.priceTag}>
                  <Text variant="h3" weight="bold" color={colors.accent.gold}>
                    $4.99
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray400}>
                    /month
                  </Text>
                </View>
              </View>
            </Card>

            {/* Yearly Plan */}
            <Card
              variant="elevated"
              padding="base"
              onPress={() => handleSubscribe('yearly')}
              style={styles.pricingCardBest}
            >
              <View style={styles.bestValueBadge}>
                <Text
                  variant="caption"
                  weight="bold"
                  color={colors.neutral.white}
                >
                  BEST VALUE
                </Text>
              </View>
              <View style={styles.pricingRow}>
                <View>
                  <Text variant="body" weight="semiBold">
                    Yearly
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray300}>
                    Billed annually
                  </Text>
                </View>
                <View style={styles.priceTag}>
                  <Text variant="h3" weight="bold" color={colors.accent.gold}>
                    $39.99
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray400}>
                    /year (~$3.33/mo)
                  </Text>
                </View>
              </View>
            </Card>

            <Button
              onPress={() => handleSubscribe('yearly')}
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              style={styles.upgradeButton}
            >
              Upgrade to Premium
            </Button>
          </View>
        ) : null}

        {/* Restore / Cancel */}
        <View style={styles.actionsSection}>
          <Pressable
            onPress={handleRestorePurchases}
            disabled={loading}
            style={styles.linkButton}
            accessibilityLabel="Restore purchases"
          >
            <Text variant="bodySmall" color={colors.accent.gold} weight="semiBold">
              Restore Purchases
            </Text>
          </Pressable>

          {subscription.isPremium ? (
            <Pressable
              onPress={handleCancelSubscription}
              style={styles.linkButton}
              accessibilityLabel="Cancel subscription"
            >
              <Text
                variant="bodySmall"
                color={colors.neutral.gray400}
              >
                Cancel Subscription
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  topBarSpacer: {
    width: 24,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['5xl'],
  },
  planBanner: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  planBannerPremium: {
    borderWidth: 1,
    borderColor: colors.accent.goldDark,
  },
  planBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  planBannerText: {
    flex: 1,
  },
  tableTitle: {
    marginBottom: spacing.sm,
  },
  table: {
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
  tableRowEven: {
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
  featureCell: {
    flex: 2,
  },
  planCell: {
    flex: 1,
    alignItems: 'center',
  },
  pricingSection: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  pricingCard: {
    borderColor: colors.neutral.gray600,
  },
  pricingCardBest: {
    borderWidth: 1,
    borderColor: colors.accent.gold,
    position: 'relative',
    overflow: 'visible',
  },
  bestValueBadge: {
    position: 'absolute',
    top: -12,
    right: spacing.base,
    backgroundColor: colors.accent.gold,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.sm,
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceTag: {
    alignItems: 'flex-end',
  },
  upgradeButton: {
    marginTop: spacing.sm,
  },
  actionsSection: {
    alignItems: 'center',
    gap: spacing.md,
  },
  linkButton: {
    paddingVertical: spacing.sm,
  },
  bottomSpacer: {
    height: spacing['3xl'],
  },
});
