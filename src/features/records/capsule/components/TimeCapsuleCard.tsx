import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import {
  differenceInDays,
  differenceInHours,
  differenceInMinutes,
  isPast,
  format,
} from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text } from '@components/ui';
import { PressableScale } from '@components/animated';
import type { TimeCapsule } from '@lib/types/records';

interface TimeCapsuleCardProps {
  capsule: TimeCapsule;
  onPress: () => void;
}

function CountdownDisplay({ openDate }: { openDate: string }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const update = () => {
      const target = new Date(openDate);
      const now = new Date();
      if (isPast(target)) {
        setTimeLeft('Ready to open!');
        return;
      }
      const days = differenceInDays(target, now);
      const hours = differenceInHours(target, now) % 24;
      const minutes = differenceInMinutes(target, now) % 60;

      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m`);
      } else {
        setTimeLeft(`${minutes}m`);
      }
    };

    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [openDate]);

  return (
    <Text variant="bodySmall" color={colors.accent.gold} weight="semiBold">
      {timeLeft}
    </Text>
  );
}

export function TimeCapsuleCard({ capsule, onPress }: TimeCapsuleCardProps) {
  const isLocked = !capsule.is_opened && !isPast(new Date(capsule.open_date));
  const isReady = !capsule.is_opened && isPast(new Date(capsule.open_date));
  const isOpened = capsule.is_opened;

  const glow = useSharedValue(0);

  useEffect(() => {
    if (isReady) {
      glow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    }
  }, [isReady, glow]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0, 0.4]),
  }));

  return (
    <PressableScale
      onPress={onPress}
      style={StyleSheet.flatten([
        styles.container,
        isOpened && styles.containerOpened,
        isReady && styles.containerReady,
      ])}
      accessibilityLabel={`Time capsule: ${capsule.title}. ${isLocked ? 'Locked' : isReady ? 'Ready to open' : 'Opened'}`}
    >
      {isReady && (
        <Animated.View style={[styles.glowOverlay, glowStyle]} pointerEvents="none" />
      )}

      <View style={styles.iconSection}>
        <View style={[
          styles.iconCircle,
          isLocked && styles.iconLocked,
          isReady && styles.iconReady,
          isOpened && styles.iconOpened,
        ]}>
          <Ionicons
            name={isLocked ? 'lock-closed' : isReady ? 'gift' : 'mail-open'}
            size={24}
            color={
              isLocked
                ? colors.neutral.gray400
                : isReady
                  ? colors.accent.gold
                  : colors.accent.jade
            }
          />
        </View>
      </View>

      <View style={styles.content}>
        <Text variant="body" weight="semiBold" color={colors.neutral.cream} numberOfLines={1}>
          {capsule.title}
        </Text>

        {isLocked && (
          <View style={styles.countdownRow}>
            <Ionicons name="time-outline" size={14} color={colors.neutral.gray400} />
            <CountdownDisplay openDate={capsule.open_date} />
          </View>
        )}

        {isReady && (
          <Text variant="bodySmall" color={colors.accent.gold}>
            Tap to open your time capsule
          </Text>
        )}

        {isOpened && (
          <Text variant="bodySmall" color={colors.neutral.gray400} numberOfLines={2}>
            {capsule.content}
          </Text>
        )}

        <View style={styles.metaRow}>
          <Text variant="caption" color={colors.neutral.gray500}>
            Created {format(new Date(capsule.created_at), 'MMM d, yyyy')}
          </Text>
          {capsule.photos.length > 0 && (
            <View style={styles.photoCount}>
              <Ionicons name="image-outline" size={12} color={colors.neutral.gray500} />
              <Text variant="caption" color={colors.neutral.gray500}>
                {capsule.photos.length}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.chevron}>
        <Ionicons name="chevron-forward" size={18} color={colors.neutral.gray500} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  containerOpened: {
    borderWidth: borders.width.thin,
    borderColor: `${colors.accent.jade}30`,
  },
  containerReady: {
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.gold}50`,
  },
  glowOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.accent.gold,
    borderRadius: borders.radius.lg,
  },
  iconSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLocked: {
    backgroundColor: `${colors.neutral.gray600}50`,
  },
  iconReady: {
    backgroundColor: `${colors.accent.gold}20`,
  },
  iconOpened: {
    backgroundColor: `${colors.accent.jade}15`,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  photoCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  chevron: {
    paddingLeft: spacing.xs,
  },
});
