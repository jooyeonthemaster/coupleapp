import React, { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';
import { Text, Badge } from '@components/ui';
import { PressableScale } from '@components/animated';
import type { BucketListItem as BucketListItemType } from '@lib/types/records';

const CATEGORY_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  travel: { icon: 'airplane', color: colors.accent.jade, label: 'Travel' },
  food: { icon: 'restaurant', color: colors.accent.gold, label: 'Food' },
  experience: { icon: 'sparkles', color: colors.accent.rose, label: 'Experience' },
  milestone: { icon: 'flag', color: colors.semantic.info, label: 'Milestone' },
  challenge: { icon: 'trophy', color: colors.semantic.warning, label: 'Challenge' },
  other: { icon: 'ellipsis-horizontal', color: colors.neutral.gray400, label: 'Other' },
};

interface BucketListItemProps {
  item: BucketListItemType;
  onPress: () => void;
  onToggleComplete: () => void;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export function BucketListItem({
  item,
  onPress,
  onToggleComplete,
}: BucketListItemProps) {
  const checkScale = useSharedValue(1);
  const category = CATEGORY_CONFIG[item.category || 'other'] || CATEGORY_CONFIG.other;

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const handleToggle = useCallback(() => {
    checkScale.value = withSequence(
      withSpring(0.8, animationConfig.spring.stiff),
      withSpring(1.2, animationConfig.spring.bouncy),
      withSpring(1, animationConfig.spring.gentle),
    );
    onToggleComplete();
  }, [checkScale, onToggleComplete]);

  return (
    <PressableScale
      onPress={onPress}
      style={StyleSheet.flatten([styles.container, item.is_completed && styles.containerCompleted])}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: item.is_completed }}
      accessibilityLabel={`${item.title}${item.is_completed ? ', completed' : ''}`}
    >
      <PressableScale
        onPress={handleToggle}
        style={styles.checkArea}
        accessibilityLabel={item.is_completed ? 'Mark as incomplete' : 'Mark as complete'}
      >
        <AnimatedView
          style={[
            styles.checkbox,
            item.is_completed && [styles.checkboxDone, { backgroundColor: category.color }],
            checkAnimStyle,
          ]}
        >
          {item.is_completed && (
            <Ionicons name="checkmark" size={16} color={colors.neutral.white} />
          )}
        </AnimatedView>
      </PressableScale>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            variant="body"
            weight="semiBold"
            color={item.is_completed ? colors.neutral.gray400 : colors.neutral.cream}
            numberOfLines={1}
            style={item.is_completed ? styles.strikethrough : undefined}
          >
            {item.title}
          </Text>
          <Badge
            variant="default"
            size="sm"
            style={{ backgroundColor: `${category.color}20` }}
          >
            {category.label}
          </Badge>
        </View>

        {item.description && (
          <Text
            variant="bodySmall"
            color={colors.neutral.gray400}
            numberOfLines={1}
          >
            {item.description}
          </Text>
        )}

        {item.is_completed && item.completed_at && (
          <Text variant="caption" color={colors.neutral.gray500}>
            Completed {format(new Date(item.completed_at), 'MMM d, yyyy')}
          </Text>
        )}
      </View>

      <Ionicons name="chevron-forward" size={16} color={colors.neutral.gray500} />
    </PressableScale>
  );
}

export { CATEGORY_CONFIG };

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.md,
    ...shadows.sm,
  },
  containerCompleted: {
    opacity: 0.7,
  },
  checkArea: {
    padding: spacing.xs,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.neutral.gray500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    borderColor: 'transparent',
  },
  content: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
});
