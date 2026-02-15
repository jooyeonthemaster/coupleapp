import { useState, useCallback, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FREE_LIMITS } from '@lib/constants/app';
import { useAuthStore } from '@stores/authStore';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LimitedFeature = keyof typeof FREE_LIMITS;

export interface UsageLimitInfo {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  isPremium: boolean;
}

const STORAGE_KEY_PREFIX = 'usage_limit_';

/**
 * Returns today's date in YYYY-MM-DD format for daily key grouping.
 */
function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Returns this month in YYYY-MM format for monthly key grouping.
 */
function getMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Features that are tracked per-month instead of per-day. */
const MONTHLY_FEATURES = new Set<string>(['conflict_retrial']);

function getStorageKey(feature: string): string {
  const period = MONTHLY_FEATURES.has(feature) ? getMonthKey() : getTodayKey();
  return `${STORAGE_KEY_PREFIX}${feature}_${period}`;
}

/**
 * Hook for checking and enforcing usage limits.
 *
 * Uses local AsyncStorage for tracking. In production, this would be
 * backed by the server-side `daily_usage` / `monthly_usage` tables.
 */
export function useUsageLimit() {
  const user = useAuthStore((s) => s.user);
  const isPremium = user?.is_premium ?? false;

  // Cache of current counts to avoid async reads on every check
  const countsRef = useRef<Record<string, number>>({});
  const [, forceUpdate] = useState(0);

  // Load counts on mount
  useEffect(() => {
    const loadCounts = async () => {
      const features = Object.keys(FREE_LIMITS) as LimitedFeature[];
      for (const feature of features) {
        const key = getStorageKey(feature);
        const stored = await AsyncStorage.getItem(key);
        countsRef.current[feature] = stored ? parseInt(stored, 10) : 0;
      }
      forceUpdate((n) => n + 1);
    };
    loadCounts();
  }, []);

  /**
   * Check whether a feature can be used.
   */
  const checkLimit = useCallback(
    (feature: LimitedFeature): UsageLimitInfo => {
      if (isPremium) {
        return {
          allowed: true,
          used: countsRef.current[feature] ?? 0,
          limit: Infinity,
          remaining: Infinity,
          isPremium: true,
        };
      }

      const limit = FREE_LIMITS[feature];
      const used = countsRef.current[feature] ?? 0;
      const remaining = Math.max(0, limit - used);

      return {
        allowed: remaining > 0,
        used,
        limit,
        remaining,
        isPremium: false,
      };
    },
    [isPremium],
  );

  /**
   * Increment the usage count for a feature.
   * Should be called after a successful API call.
   */
  const incrementUsage = useCallback(
    async (feature: LimitedFeature): Promise<void> => {
      const current = countsRef.current[feature] ?? 0;
      const newCount = current + 1;
      countsRef.current[feature] = newCount;

      const key = getStorageKey(feature);
      await AsyncStorage.setItem(key, String(newCount));
      forceUpdate((n) => n + 1);
    },
    [],
  );

  /**
   * Reset usage for a specific feature (useful for testing).
   */
  const resetUsage = useCallback(async (feature: LimitedFeature): Promise<void> => {
    countsRef.current[feature] = 0;
    const key = getStorageKey(feature);
    await AsyncStorage.removeItem(key);
    forceUpdate((n) => n + 1);
  }, []);

  return {
    checkLimit,
    incrementUsage,
    resetUsage,
    isPremium,
  };
}
