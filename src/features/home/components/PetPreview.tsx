import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { Text } from '@components/ui/Text';
import { Badge } from '@components/ui/Badge';
import { Skeleton } from '@components/ui/Skeleton';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { lightImpact } from '@lib/utils/haptics';
import { useTranslation } from 'react-i18next';
import type { PetMood } from '@lib/types/pet';

const MOOD_CONFIG: Record<PetMood, { emoji: string; label: string; color: string }> = {
  happy: { emoji: '\uD83D\uDE0A', label: 'Happy', color: colors.accent.gold },
  neutral: { emoji: '\uD83D\uDE42', label: 'Content', color: colors.neutral.gray300 },
  sad: { emoji: '\uD83D\uDE22', label: 'Sad', color: colors.semantic.info },
  excited: { emoji: '\uD83E\uDD29', label: 'Excited', color: colors.accent.rose },
  sleepy: { emoji: '\uD83D\uDE34', label: 'Sleepy', color: colors.accent.jade },
  hungry: { emoji: '\uD83E\uDD24', label: 'Hungry', color: colors.semantic.warning },
  angry: { emoji: '\uD83D\uDE21', label: 'Grumpy', color: colors.semantic.error },
};

const PET_SPECIES_EMOJI: Record<string, string> = {
  penguin: '\uD83D\uDC27',
  cat: '\uD83D\uDC31',
  bunny: '\uD83D\uDC30',
  fox: '\uD83E\uDD8A',
  dragon: '\uD83D\uDC09',
};

interface PetPreviewProps {
  petName?: string;
  petSpecies?: string;
  petLevel?: number;
  petExp?: number;
  petExpToNext?: number;
  petMood?: PetMood;
  isLoading?: boolean;
}

export function PetPreview(props: PetPreviewProps) {
  const { t } = useTranslation();
  const { petName, petSpecies, petLevel, petExp, petExpToNext, petMood, isLoading = false } = props;
  const mood = petMood ?? 'neutral';
  const moodConfig = MOOD_CONFIG[mood];
  const level = petLevel ?? 1;
  const exp = petExp ?? 0;
  const expToNext = petExpToNext ?? 100 * level;
  const floatY = useSharedValue(0);
  const sparkleOpacity = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(6, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    sparkleOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.2, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [floatY, sparkleOpacity]);

  const petAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value,
  }));

  const handlePress = () => {
    lightImpact();
    router.push('/(main)/pet');
  };

  if (isLoading) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.card}>
          <View style={styles.content}>
            <Skeleton variant="circular" width={80} height={80} />
            <View style={styles.infoContainer}>
              <Skeleton width="60%" height={20} />
              <Skeleton width="40%" height={14} />
              <Skeleton width="100%" height={4} />
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (!petName) {
    return (
      <PressableScale onPress={handlePress} style={styles.wrapper} activeScale={0.97}
        accessibilityRole="button" accessibilityLabel="No pet yet. Tap to adopt one.">
        <View style={styles.card}>
          <View style={styles.content}>
            <Text style={styles.petEmoji}>{'\uD83D\uDC3E'}</Text>
            <View style={styles.infoContainer}>
              <Text variant="h3" color={colors.neutral.cream}>{t('home.noPetYet')}</Text>
              <Text variant="caption" color={colors.accent.goldDark}>
                {t('home.tapToAdopt')}
              </Text>
            </View>
          </View>
        </View>
      </PressableScale>
    );
  }

  const petEmoji = PET_SPECIES_EMOJI[petSpecies ?? ''] || '\uD83D\uDC31';
  const expPercent = Math.min((exp / expToNext) * 100, 100);

  return (
    <PressableScale
      onPress={handlePress}
      style={styles.wrapper}
      activeScale={0.97}
      accessibilityRole="button"
      accessibilityLabel={`Pet ${petName}, level ${level}, mood ${moodConfig.label}. Tap to visit.`}
    >
      <View style={styles.card}>
        {/* Background sparkles */}
        <Animated.View style={[styles.sparkle, styles.sparkle1, sparkleStyle]}>
          <Text style={styles.sparkleText}>{'\u2728'}</Text>
        </Animated.View>
        <Animated.View style={[styles.sparkle, styles.sparkle2, sparkleStyle]}>
          <Text style={styles.sparkleText}>{'\u2B50'}</Text>
        </Animated.View>
        <Animated.View style={[styles.sparkle, styles.sparkle3, sparkleStyle]}>
          <Text style={styles.sparkleText}>{'\u2728'}</Text>
        </Animated.View>

        <View style={styles.content}>
          {/* Pet visual */}
          <Animated.View style={[styles.petContainer, petAnimatedStyle]}>
            <View style={styles.petCircle}>
              <Text style={styles.petEmoji}>{petEmoji}</Text>
            </View>
            <View style={styles.moodBubble}>
              <Text style={styles.moodEmoji}>{moodConfig.emoji}</Text>
            </View>
          </Animated.View>

          {/* Pet info */}
          <View style={styles.infoContainer}>
            <View style={styles.nameRow}>
              <Text variant="h3" color={colors.neutral.cream}>
                {petName}
              </Text>
              <Badge variant="default">{`Lv.${level}`}</Badge>
            </View>

            <View style={styles.moodRow}>
              <Text variant="caption" color={moodConfig.color}>
                {moodConfig.emoji} {moodConfig.label}
              </Text>
            </View>

            {/* EXP bar */}
            <View style={styles.expBarContainer}>
              <View style={styles.expBarBg}>
                <View
                  style={[
                    styles.expBarFill,
                    { width: `${expPercent}%` },
                  ]}
                />
              </View>
              <Text variant="caption" color={colors.neutral.gray400}>
                {exp}/{expToNext} EXP
              </Text>
            </View>

            <Text variant="caption" color={colors.accent.goldDark}>
              {t('home.tapToVisit')}
            </Text>
          </View>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: borders.radius.xl,
  },
  card: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.accent.gold + '20',
    overflow: 'hidden',
    position: 'relative',
    ...shadows.md,
  },
  sparkle: {
    position: 'absolute',
  },
  sparkle1: {
    top: 8,
    right: 20,
  },
  sparkle2: {
    top: 44,
    right: 48,
  },
  sparkle3: {
    bottom: 12,
    right: 12,
  },
  sparkleText: {
    fontSize: 10,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  petContainer: {
    position: 'relative',
  },
  petCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.accent.gold + '40',
  },
  petEmoji: {
    fontSize: 40,
  },
  moodBubble: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary.navy,
  },
  moodEmoji: {
    fontSize: 14,
  },
  infoContainer: {
    flex: 1,
    gap: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  moodRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expBarContainer: {
    gap: spacing.xs,
  },
  expBarBg: {
    height: 4,
    backgroundColor: colors.neutral.gray600,
    borderRadius: 2,
    overflow: 'hidden',
  },
  expBarFill: {
    height: '100%',
    backgroundColor: colors.accent.gold,
    borderRadius: 2,
  },
});
