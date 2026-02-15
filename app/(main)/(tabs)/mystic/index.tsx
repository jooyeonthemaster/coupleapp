import React, { useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { TabScreenHeader } from '@components/layout/TabScreenHeader';
import { Text } from '@components/ui';
import { PressableScale, FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { useAuthStore } from '@stores/authStore';
import { useTranslation } from 'react-i18next';

interface FeatureCardData {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  route: string;
  accentColor: string;
  isPremium: boolean;
}

function StarParticle({ index }: { index: number }) {
  const opacity = useSharedValue(0.2);
  const translateY = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      index * 400,
      withRepeat(
        withTiming(0.8, { duration: 2000 + index * 300, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    translateY.value = withDelay(
      index * 300,
      withRepeat(
        withTiming(-8, { duration: 3000 + index * 200, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [opacity, translateY, index]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const left = (index * 67 + 23) % 100;
  const top = (index * 43 + 11) % 60;
  const size = (index % 3) + 1;

  return (
    <Animated.View
      style={[
        styles.starParticle,
        {
          left: `${left}%`,
          top: `${top}%`,
          width: size * 2,
          height: size * 2,
          borderRadius: size,
        },
        style,
      ]}
    />
  );
}

function FeatureCard({
  feature,
  index,
  onPress,
  isPremiumUser,
  cardWidth,
}: {
  feature: FeatureCardData;
  index: number;
  onPress: () => void;
  isPremiumUser: boolean;
  cardWidth: number;
}) {
  const { t } = useTranslation();
  const isLocked = feature.isPremium && !isPremiumUser;

  return (
    <FadeIn delay={index * 100} style={{ width: cardWidth }}>
      <PressableScale
        onPress={onPress}
        disabled={isLocked}
        style={StyleSheet.flatten([
          styles.featureCard,
          { borderColor: isLocked ? colors.neutral.gray600 : feature.accentColor },
          isLocked && styles.featureCardLocked,
        ])}
      >
        {isLocked && (
          <View style={styles.premiumBadge}>
            <Ionicons name="lock-closed" size={10} color={colors.accent.gold} />
            <Text variant="caption" color={colors.accent.gold} style={{ fontSize: 9 }}>
              {t('mystic.pro')}
            </Text>
          </View>
        )}

        <Text style={styles.featureIcon}>{feature.icon}</Text>

        <Text
          variant="body"
          weight="semiBold"
          color={isLocked ? colors.neutral.gray400 : colors.neutral.cream}
        >
          {feature.title}
        </Text>

        <Text
          variant="caption"
          color={isLocked ? colors.neutral.gray500 : colors.neutral.gray300}
          numberOfLines={2}
        >
          {feature.subtitle}
        </Text>

        {!isLocked && (
          <View style={[styles.featureAccent, { backgroundColor: feature.accentColor }]} />
        )}
      </PressableScale>
    </FadeIn>
  );
}

export default function MysticScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { width: screenWidth } = useWindowDimensions();
  const user = useAuthStore((s) => s.user);
  const isPremium = user?.is_premium ?? false;
  const cardWidth = (screenWidth - spacing.base * 2 - spacing.md) / 2;
  const features: FeatureCardData[] = useMemo(() => [
    {
      id: 'bazi',
      title: t('mystic.destiny'),
      subtitle: t('mystic.destinySubtitle'),
      icon: '🏛',
      route: '/(main)/(tabs)/mystic/bazi',
      accentColor: colors.accent.gold,
      isPremium: false,
    },
    {
      id: 'fortune',
      title: t('mystic.dailyFortune'),
      subtitle: t('mystic.dailyFortuneSubtitle'),
      icon: '🔮',
      route: '/(main)/(tabs)/mystic/fortune',
      accentColor: colors.accent.rose,
      isPremium: false,
    },
    {
      id: 'tarot',
      title: t('mystic.tarot'),
      subtitle: t('mystic.tarotSubtitle'),
      icon: '🃏',
      route: '/(main)/(tabs)/mystic/tarot',
      accentColor: colors.accent.jade,
      isPremium: false,
    },
    {
      id: 'face',
      title: t('mystic.faceReading'),
      subtitle: t('mystic.faceReadingSubtitle'),
      icon: '👤',
      route: '/(main)/(tabs)/mystic/face-reading',
      accentColor: colors.accent.roseLight,
      isPremium: true,
    },
    {
      id: 'palm',
      title: t('mystic.palmReading'),
      subtitle: t('mystic.palmReadingSubtitle'),
      icon: '🤚',
      route: '/(main)/(tabs)/mystic/palm-reading',
      accentColor: colors.accent.goldLight,
      isPremium: true,
    },
    {
      id: 'mbti',
      title: t('mystic.mbti'),
      subtitle: t('mystic.mbtiSubtitle'),
      icon: '🧠',
      route: '/(main)/(tabs)/mystic/mbti',
      accentColor: colors.accent.jadeLight,
      isPremium: false,
    },
  ], [t]);

  const handleFeaturePress = useCallback(
    (feature: FeatureCardData) => {
      router.push(feature.route as never);
    },
    [router],
  );

  return (
    <Screen
      scrollable
      edges={['top', 'left', 'right']}
      contentContainerStyle={styles.contentContainer}
      stickyHeader={
        <TabScreenHeader
          title={t('mystic.mysticTitle')}
          accentColor={colors.accent.jade}
        />
      }
    >

      {/* Star particles background */}
      <View style={styles.starsContainer} pointerEvents="none">
        {Array.from({ length: 12 }).map((_, i) => (
          <StarParticle key={i} index={i} />
        ))}
      </View>

      {/* Decorative hero */}
      <FadeIn style={styles.hero}>
        <Text variant="overline" color={colors.accent.goldLight}>
          {t('mystic.celestialReadings')}
        </Text>
        <Text variant="bodySmall" color={colors.neutral.gray300} style={styles.heroSubtitle}>
          {t('mystic.mysticSubtitle')}
        </Text>
      </FadeIn>

      {/* Decorative divider */}
      <FadeIn delay={150} style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerStar}>{'\u2726'}</Text>
        <View style={styles.dividerLine} />
      </FadeIn>

      {/* Feature grid */}
      <View style={styles.featureGrid}>
        {features.map((feature, index) => (
          <FeatureCard
            key={feature.id}
            feature={feature}
            index={index}
            onPress={() => handleFeaturePress(feature)}
            isPremiumUser={isPremium}
            cardWidth={cardWidth}
          />
        ))}
      </View>

      {/* Footer note */}
      <FadeIn delay={700} style={styles.footer}>
        <Text variant="caption" color={colors.neutral.gray500} align="center">
          {t('mystic.forEntertainment')}
        </Text>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  starsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  starParticle: {
    position: 'absolute',
    backgroundColor: colors.accent.goldLight,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  heroSubtitle: {
    marginTop: spacing.xs,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.neutral.gray600,
    maxWidth: 80,
  },
  dividerStar: {
    color: colors.accent.goldDark,
    fontSize: 14,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'center',
  },
  featureCard: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.thin,
    padding: spacing.base,
    gap: spacing.xs,
    minHeight: 140,
    overflow: 'hidden',
    ...shadows.md,
  },
  featureCardLocked: {
    opacity: 0.65,
  },
  featureIcon: {
    fontSize: 32,
    marginBottom: spacing.xs,
  },
  featureAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    borderBottomLeftRadius: borders.radius.lg,
    borderBottomRightRadius: borders.radius.lg,
  },
  premiumBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(212,165,116,0.12)',
    borderRadius: borders.radius.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  footer: {
    marginTop: spacing['2xl'],
    paddingHorizontal: spacing.xl,
  },
});
