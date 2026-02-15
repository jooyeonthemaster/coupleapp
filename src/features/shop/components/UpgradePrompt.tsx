import React, { useCallback } from 'react';
import { View, StyleSheet, Modal, Pressable } from 'react-native';
import Animated, {
  FadeIn as RNRFadeIn,
  SlideInDown,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';

// ---------------------------------------------------------------------------
// Feature Icons
// ---------------------------------------------------------------------------

const FEATURE_ICONS: Record<string, string> = {
  pet_chat: 'chatbubble-ellipses',
  tarot: 'sparkles',
  face_reading: 'person',
  palm_reading: 'hand-left',
  daily_fortune: 'moon',
  conflict_retrial: 'scale',
  mbti_analysis: 'analytics',
  diary_photos: 'images',
  bucket_list_items: 'list',
  time_capsules: 'time',
};

const FEATURE_LABELS: Record<string, string> = {
  pet_chat: 'Pet Chat',
  tarot: 'Tarot Reading',
  face_reading: 'Face Reading',
  palm_reading: 'Palm Reading',
  daily_fortune: 'Daily Fortune',
  conflict_retrial: 'Conflict Mediation',
  mbti_analysis: 'MBTI Analysis',
  diary_photos: 'Diary Photos',
  bucket_list_items: 'Bucket List',
  time_capsules: 'Time Capsules',
};

// ---------------------------------------------------------------------------
// Premium Benefits
// ---------------------------------------------------------------------------

const PREMIUM_BENEFITS = [
  'Unlimited readings and AI features',
  'Premium pet accessories and items',
  'Detailed daily fortune insights',
  'Ad-free experience',
  'Priority support',
];

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface UpgradePromptProps {
  visible: boolean;
  feature: string;
  onDismiss: () => void;
}

/**
 * Modal displayed when a user reaches their free-tier limit.
 * Shows the feature that was blocked, premium benefits, and a CTA
 * to navigate to the subscription screen.
 */
export function UpgradePrompt({ visible, feature, onDismiss }: UpgradePromptProps) {
  const router = useRouter();

  const handleUpgrade = useCallback(() => {
    onDismiss();
    router.push('/(main)/(tabs)/settings/subscription' as any);
  }, [onDismiss, router]);

  const iconName = FEATURE_ICONS[feature] ?? 'lock-closed';
  const featureLabel = FEATURE_LABELS[feature] ?? feature;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />

        <Animated.View
          entering={SlideInDown.springify().damping(20).stiffness(150)}
          style={styles.sheet}
        >
          {/* Feature icon */}
          <View style={styles.iconCircle}>
            <Ionicons
              name={iconName as any}
              size={32}
              color={colors.accent.gold}
            />
          </View>

          {/* Title */}
          <Text variant="h3" weight="bold" align="center" color={colors.neutral.cream}>
            Daily Limit Reached
          </Text>

          <Text
            variant="body"
            color={colors.neutral.gray300}
            align="center"
            style={styles.description}
          >
            You have reached your daily limit for{' '}
            <Text variant="body" weight="semiBold" color={colors.accent.goldLight}>
              {featureLabel}
            </Text>
            . Upgrade to Premium for unlimited access.
          </Text>

          {/* Benefits */}
          <View style={styles.benefitsList}>
            {PREMIUM_BENEFITS.map((benefit) => (
              <View key={benefit} style={styles.benefitRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={colors.accent.jade}
                />
                <Text variant="bodySmall" color={colors.neutral.gray200}>
                  {benefit}
                </Text>
              </View>
            ))}
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Button
              onPress={handleUpgrade}
              variant="primary"
              size="lg"
              fullWidth
              icon={
                <Ionicons name="diamond" size={18} color={colors.neutral.white} />
              }
            >
              Upgrade to Premium
            </Button>

            <Pressable
              onPress={onDismiss}
              style={styles.dismissBtn}
              accessibilityLabel="Maybe later"
              accessibilityRole="button"
            >
              <Text variant="body" color={colors.neutral.gray400}>
                Maybe Later
              </Text>
            </Pressable>
          </View>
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
    ...shadows.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: `${colors.accent.gold}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  description: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  benefitsList: {
    width: '100%',
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actions: {
    width: '100%',
    gap: spacing.base,
    alignItems: 'center',
  },
  dismissBtn: {
    paddingVertical: spacing.sm,
  },
});
