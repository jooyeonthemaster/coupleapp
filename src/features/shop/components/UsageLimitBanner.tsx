import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  FadeIn as RNRFadeIn,
  FadeOut,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@components/ui/Text';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';
import type { LimitedFeature, UsageLimitInfo } from '../hooks/useUsageLimit';

// ---------------------------------------------------------------------------
// Feature Display Names
// ---------------------------------------------------------------------------

const FEATURE_LABELS: Record<string, string> = {
  pet_chat: 'pet chats',
  tarot: 'tarot readings',
  face_reading: 'face readings',
  palm_reading: 'palm readings',
  daily_fortune: 'daily fortunes',
  mbti_analysis: 'MBTI analyses',
  diary_photos: 'diary photos',
  bucket_list_items: 'bucket list items',
  time_capsules: 'time capsules',
  conflict_retrial: 'conflict retrials',
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface UsageLimitBannerProps {
  feature: LimitedFeature;
  usage: UsageLimitInfo;
  /** Show even if the user still has remaining usage. Defaults to true when usage > 60%. */
  alwaysShow?: boolean;
}

/**
 * Banner displayed when a user is approaching or has reached their free-tier
 * usage limit for a feature. Shows a progress bar and an upgrade CTA.
 */
export function UsageLimitBanner({ feature, usage, alwaysShow }: UsageLimitBannerProps) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);

  // Determine visibility
  const ratio = usage.limit === 0 ? 1 : usage.used / usage.limit;
  const shouldShow = alwaysShow ?? ratio >= 0.6;

  const handleUpgrade = useCallback(() => {
    router.push('/(main)/(tabs)/settings/subscription' as any);
  }, [router]);

  const handleDismiss = useCallback(() => {
    setDismissed(true);
  }, []);

  // Premium users and dismissed banners don't render
  if (usage.isPremium || dismissed || !shouldShow) return null;

  const featureLabel = FEATURE_LABELS[feature] ?? feature;
  const isAtLimit = usage.remaining <= 0;
  const progressWidth = `${Math.min(ratio * 100, 100)}%`;

  return (
    <Animated.View
      entering={RNRFadeIn.duration(300)}
      exiting={FadeOut.duration(200)}
      style={[
        styles.container,
        isAtLimit && styles.containerAtLimit,
      ]}
      accessibilityRole="alert"
    >
      {/* Dismiss */}
      <Pressable
        onPress={handleDismiss}
        style={styles.dismissBtn}
        hitSlop={8}
        accessibilityLabel="Dismiss usage banner"
      >
        <Ionicons name="close" size={16} color={colors.neutral.gray400} />
      </Pressable>

      {/* Usage text */}
      <View style={styles.textRow}>
        <Ionicons
          name={isAtLimit ? 'warning' : 'time-outline'}
          size={16}
          color={isAtLimit ? colors.semantic.warning : colors.accent.goldLight}
        />
        <Text
          variant="bodySmall"
          weight="semiBold"
          color={isAtLimit ? colors.semantic.warning : colors.neutral.cream}
        >
          {isAtLimit
            ? `Daily limit reached for ${featureLabel}`
            : `You've used ${usage.used}/${usage.limit} ${featureLabel} today`}
        </Text>
      </View>

      {/* Progress bar */}
      {!isAtLimit && (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: progressWidth as any },
              ratio >= 0.8 && styles.progressFillWarning,
            ]}
          />
        </View>
      )}

      {/* Upgrade CTA */}
      <Pressable
        onPress={handleUpgrade}
        style={styles.upgradeBtn}
        accessibilityLabel="Upgrade to Premium"
        accessibilityRole="button"
      >
        <Ionicons name="diamond" size={14} color={colors.neutral.white} />
        <Text variant="caption" weight="bold" color={colors.neutral.white}>
          Upgrade to Premium
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: borders.width.thin,
    borderColor: colors.accent.goldDark,
    marginHorizontal: spacing.base,
    marginVertical: spacing.sm,
  },
  containerAtLimit: {
    borderColor: colors.semantic.warning,
    backgroundColor: 'rgba(232,184,76,0.08)',
  },
  dismissBtn: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    zIndex: 1,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.xl,
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.neutral.gray600,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.gold,
    borderRadius: 2,
  },
  progressFillWarning: {
    backgroundColor: colors.semantic.warning,
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent.gold,
    borderRadius: borders.radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    alignSelf: 'flex-start',
  },
});
