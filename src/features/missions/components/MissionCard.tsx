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
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';
import { Text } from '@components/ui/Text';
import { Badge } from '@components/ui/Badge';
import { PressableScale } from '@components/animated/PressableScale';
import type { DailyMission } from '@lib/types/communication';

interface MissionCardProps {
  mission: DailyMission;
  onComplete: (missionId: string) => void;
  completing?: boolean;
}

const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  photo: 'camera-outline',
  message: 'chatbubble-outline',
  call: 'call-outline',
  activity: 'walk-outline',
  surprise: 'gift-outline',
  reflection: 'journal-outline',
  date: 'heart-outline',
  care: 'hand-left-outline',
  creative: 'color-palette-outline',
  default: 'star-outline',
};

const categoryColors: Record<string, string> = {
  photo: colors.accent.rose,
  message: colors.accent.jade,
  call: colors.semantic.info,
  activity: colors.accent.gold,
  surprise: colors.accent.roseDark,
  reflection: colors.accent.jadeDark,
  date: colors.accent.rose,
  care: colors.accent.jade,
  creative: colors.accent.gold,
  default: colors.accent.gold,
};

export function MissionCard({
  mission,
  onComplete,
  completing = false,
}: MissionCardProps) {
  const checkScale = useSharedValue(1);
  const strikeProgress = useSharedValue(mission.is_completed ? 1 : 0);

  const icon =
    categoryIcons[mission.category] ?? categoryIcons.default;
  const accentColor =
    categoryColors[mission.category] ?? categoryColors.default;

  const handleComplete = useCallback(() => {
    if (mission.is_completed || completing) return;
    // Bounce animation on the checkmark
    checkScale.value = withSequence(
      withSpring(1.3, animationConfig.spring.bouncy),
      withSpring(1, animationConfig.spring.gentle),
    );
    strikeProgress.value = withTiming(1, { duration: 400 });
    onComplete(mission.id);
  }, [
    mission.is_completed,
    mission.id,
    completing,
    checkScale,
    strikeProgress,
    onComplete,
  ]);

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const cardOpacity = mission.is_completed ? 0.6 : 1;

  return (
    <View style={[styles.card, { opacity: cardOpacity }]}>
      <View style={styles.row}>
        {/* Icon */}
        <View
          style={[styles.iconContainer, { backgroundColor: `${accentColor}18` }]}
        >
          <Ionicons name={icon} size={24} color={accentColor} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text
            variant="body"
            weight="semiBold"
            color={
              mission.is_completed
                ? colors.neutral.gray400
                : colors.neutral.cream
            }
          >
            {mission.title}
          </Text>
          <Text
            variant="bodySmall"
            color={colors.neutral.gray400}
            numberOfLines={2}
          >
            {mission.description}
          </Text>
          <View style={styles.rewardRow}>
            <Ionicons
              name="sparkles-outline"
              size={12}
              color={colors.accent.gold}
            />
            <Text variant="caption" weight="semiBold" color={colors.accent.gold}>
              +{mission.points} XP
            </Text>
          </View>
        </View>

        {/* Complete button */}
        <PressableScale
          onPress={handleComplete}
          disabled={mission.is_completed || completing}
          accessibilityRole="button"
          accessibilityLabel={
            mission.is_completed
              ? `Mission completed: ${mission.title}`
              : `Complete mission: ${mission.title}`
          }
          accessibilityState={{ disabled: mission.is_completed }}
        >
          <Animated.View
            style={[
              styles.checkButton,
              mission.is_completed && styles.checkButtonDone,
              checkAnimStyle,
            ]}
          >
            <Ionicons
              name={mission.is_completed ? 'checkmark-circle' : 'ellipse-outline'}
              size={32}
              color={
                mission.is_completed
                  ? colors.accent.jade
                  : colors.neutral.gray500
              }
            />
          </Animated.View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borders.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 2,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  checkButton: {
    padding: spacing.xs,
  },
  checkButtonDone: {
    opacity: 1,
  },
});
