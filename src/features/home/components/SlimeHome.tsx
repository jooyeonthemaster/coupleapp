import React, { useCallback, useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  interpolate,
  FadeIn as RNFadeIn,
} from 'react-native-reanimated';
import Svg, { Ellipse, RadialGradient, Defs, Stop } from 'react-native-svg';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from '@components/ui/Text';
import { Badge } from '@components/ui/Badge';
import { FadeIn } from '@components/animated/FadeIn';
import { PressableScale } from '@components/animated/PressableScale';
import { SlimeCharacter } from '@features/pet/components/SlimeCharacter';
import { usePetStore } from '@stores/petStore';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { lightImpact } from '@lib/utils/haptics';
import type { PetMood } from '@lib/types/pet';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

// ─── Mood display config ────────────────────────────────────────────
const MOOD_DISPLAY: Record<PetMood, { emoji: string; i18nKey: string; color: string }> = {
  happy:   { emoji: '\uD83D\uDE0A', i18nKey: 'pet.slime.moodHappy',   color: colors.accent.gold },
  neutral: { emoji: '\uD83D\uDE42', i18nKey: 'pet.slime.moodNeutral', color: colors.neutral.gray300 },
  sad:     { emoji: '\uD83D\uDE22', i18nKey: 'pet.slime.moodSad',     color: colors.semantic.info },
  excited: { emoji: '\uD83E\uDD29', i18nKey: 'pet.slime.moodExcited', color: colors.accent.rose },
  sleepy:  { emoji: '\uD83D\uDE34', i18nKey: 'pet.slime.moodSleepy',  color: colors.accent.jade },
  hungry:  { emoji: '\uD83E\uDD24', i18nKey: 'pet.slime.moodHungry',  color: colors.semantic.warning },
  angry:   { emoji: '\uD83D\uDE21', i18nKey: 'pet.slime.moodAngry',   color: colors.semantic.error },
};

// ─── Ambient background particles ───────────────────────────────────

interface BgParticle {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

function generateBgParticles(count: number): BgParticle[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: i,
    x: Math.random() * SCREEN_WIDTH,
    y: 80 + Math.random() * 350,
    size: 2 + Math.random() * 3,
    delay: Math.random() * 5000,
    duration: 4000 + Math.random() * 4000,
  }));
}

function BgParticleView({ p }: { p: BgParticle }) {
  const opacity = useSharedValue(0);
  const ty = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      p.delay,
      withRepeat(
        withSequence(
          withTiming(0.5, { duration: p.duration * 0.3, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: p.duration * 0.7, easing: Easing.in(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
    ty.value = withDelay(
      p.delay,
      withRepeat(
        withTiming(-60, { duration: p.duration, easing: Easing.out(Easing.ease) }),
        -1,
        false,
      ),
    );
  }, [opacity, ty, p]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: ty.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: p.x,
          top: p.y,
          width: p.size,
          height: p.size,
          borderRadius: p.size / 2,
          backgroundColor: colors.accent.jadeLight,
        },
        style,
      ]}
      pointerEvents="none"
    />
  );
}

// ─── Minimal info bar below slime ───────────────────────────────────

interface SlimeInfoProps {
  name: string;
  level: number;
  mood: PetMood;
  exp: number;
  expToNext: number;
}

function SlimeInfo({ name, level, mood, exp, expToNext }: SlimeInfoProps) {
  const { t } = useTranslation();
  const moodDisplay = MOOD_DISPLAY[mood];
  const expPercent = expToNext > 0 ? Math.min((exp / expToNext) * 100, 100) : 0;

  return (
    <View style={infoStyles.container}>
      <View style={infoStyles.nameRow}>
        <Text variant="h3" color={colors.neutral.cream}>
          {name}
        </Text>
        <Badge variant="default">{`Lv.${level}`}</Badge>
      </View>

      <View style={infoStyles.moodRow}>
        <Text variant="caption" color={moodDisplay.color}>
          {moodDisplay.emoji} {t(moodDisplay.i18nKey)}
        </Text>
      </View>

      {/* Thin EXP bar */}
      <View style={infoStyles.expRow}>
        <View style={infoStyles.expBarBg}>
          <View style={[infoStyles.expBarFill, { width: `${expPercent}%` }]} />
        </View>
        <Text variant="caption" color={colors.neutral.gray400}>
          {exp}/{expToNext}
        </Text>
      </View>
    </View>
  );
}

const infoStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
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
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '60%',
  },
  expBarBg: {
    flex: 1,
    height: 3,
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

// ─── Quick action pills ─────────────────────────────────────────────

interface ActionPillProps {
  icon: string;
  label: string;
  onPress: () => void;
}

function ActionPill({ icon, label, onPress }: ActionPillProps) {
  return (
    <PressableScale
      onPress={() => {
        lightImpact();
        onPress();
      }}
      activeScale={0.92}
      style={pillStyles.pill}
    >
      <Text style={pillStyles.icon}>{icon}</Text>
      <Text variant="caption" color={colors.neutral.cream} weight="medium">
        {label}
      </Text>
    </PressableScale>
  );
}

const pillStyles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary.navyLight,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    borderRadius: borders.radius.full,
    borderWidth: 1,
    borderColor: colors.neutral.gray600 + '60',
  },
  icon: {
    fontSize: 16,
  },
});

// ─── Main SlimeHome component ───────────────────────────────────────

interface SlimeHomeProps {
  petName: string;
  petLevel: number;
  petMood: PetMood;
  petExp: number;
  petExpToNext: number;
  petSpecies?: string;
}

export function SlimeHome({
  petName,
  petLevel,
  petMood,
  petExp,
  petExpToNext,
  petSpecies,
}: SlimeHomeProps) {
  const { t } = useTranslation();
  const expressionId = usePetStore((s) => s.emotion.currentExpressionId);
  // Extract color from species like "slime_peach" → "peach"
  const colorId = petSpecies?.startsWith('slime_') ? petSpecies.replace('slime_', '') : undefined;
  const bgParticles = useMemo(() => generateBgParticles(12), []);

  const handlePetPress = useCallback(() => {
    lightImpact();
    router.push('/(main)/pet');
  }, []);

  const handleFeed = useCallback(() => {
    router.push('/(main)/pet');
  }, []);

  const handleChat = useCallback(() => {
    router.push('/(main)/pet/chat');
  }, []);

  const handleShop = useCallback(() => {
    router.push('/(main)/pet/shop');
  }, []);

  return (
    <View style={styles.container}>
      {/* Background particles */}
      {bgParticles.map((p) => (
        <BgParticleView key={p.id} p={p} />
      ))}

      {/* Slime character — central hero element */}
      <FadeIn delay={100}>
        <PressableScale
          onPress={handlePetPress}
          activeScale={0.96}
          style={styles.slimeTouchArea}
          accessibilityRole="button"
          accessibilityLabel={`${petName}, level ${petLevel}. Tap to visit.`}
        >
          <SlimeCharacter size={220} mood={petMood} colorId={colorId} showParticles expressionId={expressionId} />
        </PressableScale>
      </FadeIn>

      {/* Pet info */}
      <FadeIn delay={250}>
        <SlimeInfo
          name={petName}
          level={petLevel}
          mood={petMood}
          exp={petExp}
          expToNext={petExpToNext}
        />
      </FadeIn>

      {/* Action pills */}
      <FadeIn delay={400}>
        <View style={styles.actionsRow}>
          <ActionPill icon={'\uD83C\uDF56'} label={t('pet.feed')} onPress={handleFeed} />
          <ActionPill icon={'\uD83D\uDCAC'} label={t('pet.chat')} onPress={handleChat} />
          <ActionPill icon={'\uD83D\uDECD\uFE0F'} label={t('pet.shop')} onPress={handleShop} />
        </View>
      </FadeIn>

      {/* Tap hint */}
      <FadeIn delay={600}>
        <Text variant="caption" color={colors.neutral.gray400} align="center">
          {t('pet.slime.tapToPlay')}
        </Text>
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    position: 'relative',
  },
  slimeTouchArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'center',
  },
});
