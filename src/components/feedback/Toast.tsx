import React, { useEffect } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  runOnJS,
  Easing,
  SlideInUp,
  SlideOutUp,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';
import { Text } from '../ui/Text';

type ToastVariant = 'default' | 'success' | 'warning' | 'error';

interface ToastProps {
  /** Toast message content. */
  message: string;
  /** Optional title above the message. */
  title?: string;
  /** Visual variant determining color scheme. */
  variant?: ToastVariant;
  /** Auto-dismiss duration in ms. 0 to disable. */
  duration?: number;
  /** Called when toast should be dismissed. */
  onDismiss?: () => void;
  /** Whether the toast is currently visible. */
  visible: boolean;
}

const variantConfig: Record<ToastVariant, { bg: string; accent: string; text: string }> = {
  default: {
    bg: colors.primary.navyLight,
    accent: colors.accent.gold,
    text: colors.neutral.cream,
  },
  success: {
    bg: colors.primary.navyLight,
    accent: colors.semantic.success,
    text: colors.neutral.cream,
  },
  warning: {
    bg: colors.primary.navyLight,
    accent: colors.semantic.warning,
    text: colors.neutral.cream,
  },
  error: {
    bg: colors.primary.navyLight,
    accent: colors.semantic.error,
    text: colors.neutral.cream,
  },
};

export function Toast({
  message,
  title,
  variant = 'default',
  duration = 3000,
  onDismiss,
  visible,
}: ToastProps) {
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const config = variantConfig[variant];

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, {
        duration: animationConfig.duration.normal,
        easing: Easing.out(Easing.cubic),
      });

      if (duration > 0 && onDismiss) {
        opacity.value = withDelay(
          duration,
          withTiming(0, { duration: animationConfig.duration.normal }, (finished) => {
            if (finished) {
              runOnJS(onDismiss)();
            }
          }),
        );
      }
    } else {
      opacity.value = withTiming(0, {
        duration: animationConfig.duration.fast,
      });
    }
  }, [visible, duration, onDismiss, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!visible) return null;

  return (
    <Animated.View
      entering={SlideInUp.duration(animationConfig.duration.normal)}
      exiting={SlideOutUp.duration(animationConfig.duration.fast)}
      style={[
        styles.container,
        {
          top: insets.top + spacing.sm,
          backgroundColor: config.bg,
          borderLeftColor: config.accent,
        },
        shadows.lg,
        animatedStyle,
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Pressable onPress={onDismiss} style={styles.content}>
        <View
          style={[styles.accentBar, { backgroundColor: config.accent }]}
        />
        <View style={styles.textContainer}>
          {title && (
            <Text variant="bodySmall" weight="semiBold" color={config.accent}>
              {title}
            </Text>
          )}
          <Text variant="bodySmall" color={config.text}>
            {message}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.base,
    right: spacing.base,
    borderRadius: borders.radius.md,
    borderLeftWidth: 3,
    overflow: 'hidden',
    zIndex: 9999,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accentBar: {
    width: 0,
    // The left border serves as the accent bar
  },
  textContainer: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    gap: 2,
  },
});
