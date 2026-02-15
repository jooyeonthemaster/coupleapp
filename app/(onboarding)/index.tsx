import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Path, G, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { Text, Button } from '@components/ui';
import { FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { useOnboardingStore } from '@stores/onboardingStore';
import { lightImpact } from '@lib/utils/haptics';

// Celestial illustration area with constellation-like SVG pattern
function CelestialIllustration() {
  return (
    <View style={illustrationStyles.container}>
      <View style={illustrationStyles.glowRing}>
        <Svg width={200} height={200} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={colors.accent.gold} stopOpacity={0.15} />
              <Stop offset="70%" stopColor={colors.accent.gold} stopOpacity={0.05} />
              <Stop offset="100%" stopColor={colors.accent.gold} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={100} cy={100} r={90} fill="url(#glow)" />
          {/* Constellation lines */}
          <G opacity={0.4}>
            <Path d="M100 30 L140 60 L150 110 L120 150 L80 150 L50 110 L60 60 Z" stroke={colors.accent.gold} strokeWidth={0.8} fill="none" />
            <Path d="M100 30 L120 150" stroke={colors.accent.rose} strokeWidth={0.5} fill="none" opacity={0.3} />
            <Path d="M60 60 L150 110" stroke={colors.accent.jade} strokeWidth={0.5} fill="none" opacity={0.3} />
          </G>
          {/* Stars */}
          <Circle cx={100} cy={30} r={3} fill={colors.accent.gold} opacity={0.9} />
          <Circle cx={140} cy={60} r={2.5} fill={colors.accent.rose} opacity={0.8} />
          <Circle cx={150} cy={110} r={2} fill={colors.accent.jade} opacity={0.7} />
          <Circle cx={120} cy={150} r={2.5} fill={colors.accent.goldLight} opacity={0.8} />
          <Circle cx={80} cy={150} r={2} fill={colors.accent.roseLight} opacity={0.7} />
          <Circle cx={50} cy={110} r={2.5} fill={colors.accent.jadeLight} opacity={0.8} />
          <Circle cx={60} cy={60} r={2} fill={colors.accent.gold} opacity={0.7} />
          {/* Center heart shape formed by two paths */}
          <G opacity={0.6}>
            <Path
              d="M100 85 C100 75, 115 70, 115 80 C115 90, 100 100, 100 100 C100 100, 85 90, 85 80 C85 70, 100 75, 100 85 Z"
              fill={colors.accent.rose}
              opacity={0.5}
            />
          </G>
          {/* Small decorative stars */}
          <Circle cx={75} cy={45} r={1} fill={colors.neutral.cream} opacity={0.5} />
          <Circle cx={135} cy={85} r={1} fill={colors.neutral.cream} opacity={0.4} />
          <Circle cx={100} cy={170} r={1} fill={colors.neutral.cream} opacity={0.4} />
          <Circle cx={40} cy={80} r={0.8} fill={colors.neutral.cream} opacity={0.3} />
          <Circle cx={160} cy={140} r={0.8} fill={colors.neutral.cream} opacity={0.3} />
        </Svg>
      </View>
    </View>
  );
}

const illustrationStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
  },
  glowRing: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// Feature highlight item
function FeatureItem({
  icon,
  text,
  delay,
}: {
  icon: React.ReactNode;
  text: string;
  delay: number;
}) {
  return (
    <FadeIn delay={delay} translateY={10} translateX={-8}>
      <View style={featureStyles.row}>
        <View style={featureStyles.iconCircle}>{icon}</View>
        <Text variant="bodySmall" color={colors.neutral.gray200} style={featureStyles.text}>
          {text}
        </Text>
      </View>
    </FadeIn>
  );
}

const featureStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.accent.gold}12`,
    borderWidth: 1,
    borderColor: `${colors.accent.gold}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
});

// Small icons for feature items
function PetIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Circle cx={12} cy={10} r={3} stroke={colors.accent.jade} strokeWidth={1.5} fill="none" />
      <Path d="M12 13c-4 0-6 2-6 4v1h12v-1c0-2-2-4-6-4z" stroke={colors.accent.jade} strokeWidth={1.5} fill="none" />
    </Svg>
  );
}

function MysticIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8} stroke={colors.accent.rose} strokeWidth={1.5} fill="none" />
      <Circle cx={12} cy={12} r={2} fill={colors.accent.rose} opacity={0.6} />
    </Svg>
  );
}

function RecordsIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path d="M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2z" stroke={colors.accent.goldLight} strokeWidth={1.5} fill="none" />
      <Path d="M8 10h8M8 14h5" stroke={colors.accent.goldLight} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const setStep = useOnboardingStore((s) => s.setStep);

  const handleGetStarted = () => {
    lightImpact();
    setStep(1);
    router.push('/(onboarding)/profile-setup');
  };

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <Container flex paddingH="xl">
        {/* Illustration */}
        <FadeIn delay={100} translateY={24}>
          <CelestialIllustration />
        </FadeIn>

        {/* Title */}
        <FadeIn delay={250} translateY={16}>
          <Text
            variant="h1"
            align="center"
            color={colors.neutral.cream}
            style={styles.title}
          >
            {t('onboarding.welcomeTitle')}
          </Text>
        </FadeIn>

        <FadeIn delay={350} translateY={12}>
          <Text
            variant="body"
            align="center"
            color={colors.neutral.gray300}
            style={styles.subtitle}
          >
            {t('onboarding.welcomeSubtitle')}
          </Text>
        </FadeIn>

        {/* Features */}
        <View style={styles.features}>
          <FeatureItem
            icon={<PetIcon />}
            text={t('onboarding.featurePet')}
            delay={500}
          />
          <FeatureItem
            icon={<MysticIcon />}
            text={t('onboarding.featureMystic')}
            delay={600}
          />
          <FeatureItem
            icon={<RecordsIcon />}
            text={t('onboarding.featureRecords')}
            delay={700}
          />
        </View>

        {/* Bottom Section */}
        <View style={styles.bottomSection}>
          <FadeIn delay={800} translateY={12}>
            {/* Page Indicator Dots */}
            <View style={styles.dotsContainer}>
              <View style={[styles.dot, styles.dotActive]} />
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          </FadeIn>

          <FadeIn delay={900} translateY={12}>
            <Button
              onPress={handleGetStarted}
              fullWidth
              size="lg"
            >
              {t('onboarding.letsStart')}
            </Button>
          </FadeIn>
        </View>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing['3xl'],
  },
  title: {
    marginTop: spacing.sm,
  },
  subtitle: {
    marginTop: spacing.md,
    marginBottom: spacing['2xl'],
  },
  features: {
    marginTop: spacing.base,
    gap: spacing.xs,
  },
  bottomSection: {
    marginTop: 'auto' as unknown as number,
    paddingTop: spacing['3xl'],
    gap: spacing.xl,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral.gray600,
  },
  dotActive: {
    width: 28,
    backgroundColor: colors.accent.gold,
  },
});
