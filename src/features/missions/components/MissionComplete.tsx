import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
  withDelay,
  withTiming,
  Easing,
  FadeIn as RFadeIn,
  FadeOut,
  SlideInUp,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface MissionCompleteProps {
  xpEarned: number;
  missionTitle: string;
  onDismiss: () => void;
}

/** Confetti-like sparkle particle */
function Sparkle({ index }: { index: number }) {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);
  const rotate = useSharedValue(0);

  const baseX = (index % 5) * (SCREEN_WIDTH / 5) - SCREEN_WIDTH / 2 + 30;
  const sparkleColors = [
    colors.accent.gold,
    colors.accent.rose,
    colors.accent.jade,
    colors.accent.goldLight,
    colors.accent.roseLight,
  ];

  useEffect(() => {
    const delay = index * 80;
    translateY.value = withDelay(
      delay,
      withTiming(-200 - Math.random() * 150, {
        duration: 1200 + Math.random() * 600,
        easing: Easing.out(Easing.cubic),
      }),
    );
    translateX.value = withDelay(
      delay,
      withTiming(baseX + (Math.random() - 0.5) * 60, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      }),
    );
    rotate.value = withDelay(
      delay,
      withTiming(360 * (Math.random() > 0.5 ? 1 : -1), { duration: 1200 }),
    );
    opacity.value = withDelay(
      delay + 800,
      withTiming(0, { duration: 400 }),
    );
  }, [translateY, translateX, opacity, rotate, baseX, index]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        sparkleStyles.particle,
        {
          backgroundColor: sparkleColors[index % sparkleColors.length],
          width: 6 + Math.random() * 6,
          height: 6 + Math.random() * 6,
          borderRadius: Math.random() > 0.5 ? 10 : 2,
        },
        style,
      ]}
    />
  );
}

export function MissionComplete({
  xpEarned,
  missionTitle,
  onDismiss,
}: MissionCompleteProps) {
  const mainScale = useSharedValue(0);

  useEffect(() => {
    mainScale.value = withSequence(
      withSpring(1.1, { damping: 8, stiffness: 150 }),
      withSpring(1, { damping: 15, stiffness: 200 }),
    );
  }, [mainScale]);

  const mainStyle = useAnimatedStyle(() => ({
    transform: [{ scale: mainScale.value }],
  }));

  return (
    <View style={styles.overlay}>
      {/* Sparkle particles */}
      <View style={sparkleStyles.container}>
        {Array.from({ length: 15 }).map((_, i) => (
          <Sparkle key={i} index={i} />
        ))}
      </View>

      <Animated.View style={[styles.card, mainStyle]}>
        {/* Trophy icon */}
        <Animated.View entering={RFadeIn.delay(300).duration(400)}>
          <View style={styles.trophyCircle}>
            <Ionicons
              name="checkmark-circle"
              size={56}
              color={colors.accent.jade}
            />
          </View>
        </Animated.View>

        {/* Title */}
        <Animated.View entering={SlideInUp.delay(400).duration(500)}>
          <Text variant="h2" weight="bold" color={colors.accent.gold} align="center">
            Mission Complete!
          </Text>
        </Animated.View>

        {/* Mission title */}
        <Animated.View entering={RFadeIn.delay(600).duration(400)}>
          <Text
            variant="body"
            color={colors.neutral.gray300}
            align="center"
          >
            {missionTitle}
          </Text>
        </Animated.View>

        {/* XP reward */}
        <Animated.View
          entering={SlideInUp.delay(700).duration(500)}
          style={styles.rewardBadge}
        >
          <Ionicons
            name="sparkles"
            size={20}
            color={colors.accent.gold}
          />
          <Text variant="h3" weight="bold" color={colors.accent.gold}>
            +{xpEarned} XP
          </Text>
        </Animated.View>

        {/* Pet reaction */}
        <Animated.View entering={RFadeIn.delay(900).duration(400)}>
          <Text
            variant="bodySmall"
            color={colors.neutral.gray400}
            align="center"
            style={styles.petReaction}
          >
            Great job! Keep up the amazing work together!
          </Text>
        </Animated.View>

        {/* Dismiss button */}
        <Animated.View entering={RFadeIn.delay(1100).duration(400)}>
          <Button onPress={onDismiss} fullWidth size="lg">
            Continue
          </Button>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    padding: spacing['2xl'],
  },
  card: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.xl,
    padding: spacing['2xl'],
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: spacing.base,
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.gold}30`,
    ...shadows.lg,
  },
  trophyCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: `${colors.accent.jade}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: `${colors.accent.gold}15`,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borders.radius.full,
  },
  petReaction: {
    fontStyle: 'italic',
  },
});

const sparkleStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    zIndex: 101,
  },
  particle: {
    position: 'absolute',
  },
});
