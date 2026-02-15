import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthStore } from '@stores/authStore';

// ---------------------------------------------------------------------------
// Subscription Plan Types
// ---------------------------------------------------------------------------

export type SubscriptionPlan = 'free' | 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled' | 'none';

export interface SubscriptionInfo {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  isPremium: boolean;
  expiresAt: string | null;
  willRenew: boolean;
}

// ---------------------------------------------------------------------------
// Mock / Placeholder for RevenueCat integration
// ---------------------------------------------------------------------------

const PLAN_PRICES = {
  monthly: { price: '$6.99', period: 'month', priceValue: 6.99 },
  yearly: { price: '$49.99', period: 'year', priceValue: 49.99, monthlyEquivalent: '$4.17' },
} as const;

/**
 * Hook for subscription management.
 *
 * Currently uses mock data derived from the user profile's `is_premium`
 * and `premium_expires_at` fields. When RevenueCat is integrated, the
 * internal implementation will switch to their SDK while the public API
 * remains the same.
 */
export function useSubscription() {
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(false);

  const subscription = useMemo<SubscriptionInfo>(() => {
    if (!user) {
      return {
        plan: 'free',
        status: 'none',
        isPremium: false,
        expiresAt: null,
        willRenew: false,
      };
    }

    const isPremium = user.is_premium ?? false;
    const expiresAt = user.premium_expires_at ?? null;

    if (!isPremium) {
      return {
        plan: 'free',
        status: 'none',
        isPremium: false,
        expiresAt: null,
        willRenew: false,
      };
    }

    // Determine if expired
    const isExpired = expiresAt ? new Date(expiresAt) < new Date() : false;

    return {
      plan: 'yearly', // Mock: assume yearly for existing premium users
      status: isExpired ? 'expired' : 'active',
      isPremium: !isExpired,
      expiresAt,
      willRenew: !isExpired,
    };
  }, [user]);

  /**
   * Purchase a subscription plan.
   * TODO: Replace with RevenueCat purchasePackage()
   */
  const purchase = useCallback(
    async (plan: 'monthly' | 'yearly'): Promise<boolean> => {
      setLoading(true);
      try {
        // Placeholder: In production, this would call RevenueCat
        // const offerings = await Purchases.getOfferings();
        // const pkg = offerings.current?.availablePackages.find(...)
        // const { customerInfo } = await Purchases.purchasePackage(pkg);
        console.log(`[Subscription] Purchase requested: ${plan}`);
        // Simulate network delay
        await new Promise((r) => setTimeout(r, 1500));
        return false; // Purchase not yet implemented
      } catch {
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  /**
   * Restore previous purchases.
   * TODO: Replace with RevenueCat restorePurchases()
   */
  const restore = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    try {
      // const customerInfo = await Purchases.restorePurchases();
      // return customerInfo.entitlements.active['premium'] !== undefined;
      console.log('[Subscription] Restore requested');
      await new Promise((r) => setTimeout(r, 1000));
      return false;
    } catch {
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    ...subscription,
    loading,
    purchase,
    restore,
    prices: PLAN_PRICES,
  };
}
