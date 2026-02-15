import React, { useEffect, useCallback } from 'react';
import {
  Modal,
  Pressable,
  View,
  StyleSheet,
  Dimensions,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';
import { Text } from './Text';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DEFAULT_SNAP_POINT = 0.5;

interface BottomSheetProps {
  /** Whether the sheet is visible. */
  visible: boolean;
  /** Called when the sheet should close. */
  onClose: () => void;
  /** Content rendered inside the sheet. */
  children: React.ReactNode;
  /** Optional title displayed below the handle. */
  title?: string;
  /** Fraction of screen height the sheet occupies (0-1). */
  snapPoints?: number[];
  /** Show the drag handle bar at top. Defaults to true. */
  showHandle?: boolean;
  /** Additional style on the sheet container. */
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function BottomSheet({
  visible,
  onClose,
  children,
  title,
  snapPoints = [DEFAULT_SNAP_POINT],
  showHandle = true,
  style,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  const sheetHeight = SCREEN_HEIGHT * (snapPoints[0] ?? DEFAULT_SNAP_POINT);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, {
        duration: animationConfig.duration.normal,
        easing: Easing.out(Easing.cubic),
      });
      translateY.value = withSpring(0, animationConfig.spring.gentle);
    } else {
      backdropOpacity.value = withTiming(0, {
        duration: animationConfig.duration.fast,
      });
      translateY.value = withSpring(SCREEN_HEIGHT, animationConfig.spring.stiff);
    }
  }, [visible, backdropOpacity, translateY]);

  const handleBackdropPress = useCallback(() => {
    backdropOpacity.value = withTiming(0, {
      duration: animationConfig.duration.fast,
    });
    translateY.value = withSpring(
      SCREEN_HEIGHT,
      animationConfig.spring.stiff,
      (finished) => {
        if (finished) {
          runOnJS(onClose)();
        }
      },
    );
  }, [onClose, backdropOpacity, translateY]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value * 0.6,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <AnimatedPressable
          onPress={handleBackdropPress}
          style={[styles.backdrop, backdropStyle]}
          accessibilityRole="button"
          accessibilityLabel="Close bottom sheet"
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              paddingBottom: insets.bottom + spacing.base,
            },
            sheetStyle,
            style,
          ]}
          accessible
          accessibilityLabel={title ?? 'Bottom sheet'}
        >
          {showHandle && (
            <View style={styles.handleContainer}>
              <View style={styles.handle} />
            </View>
          )}

          {title && (
            <View style={styles.titleContainer}>
              <Text variant="h3" color={colors.neutral.cream}>
                {title}
              </Text>
            </View>
          )}

          <View style={styles.content}>{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.neutral.black,
  },
  sheet: {
    backgroundColor: colors.primary.navyLight,
    borderTopLeftRadius: borders.radius.xl,
    borderTopRightRadius: borders.radius.xl,
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: borders.radius.full,
    backgroundColor: colors.accent.gold,
    opacity: 0.6,
  },
  titleContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});
