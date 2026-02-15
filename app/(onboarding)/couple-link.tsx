import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Share, Clipboard } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text, Input, Button, Card } from '@components/ui';
import { FadeIn, PressableScale } from '@components/animated';
import { LoadingOverlay } from '@components/feedback';
import { StepIndicator } from '@features/onboarding/components/StepIndicator';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { inviteCodeSchema } from '@lib/validation/couple';
import { createCouple, joinCouple } from '@services/api/coupleApi';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useOnboardingStore } from '@stores/onboardingStore';
import {
  lightImpact,
  mediumImpact,
  notificationSuccess,
  notificationError,
} from '@lib/utils/haptics';

type LinkMode = null | 'create' | 'join';

function CreateIcon() {
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24">
      <Circle cx={9} cy={8} r={3} stroke={colors.accent.gold} strokeWidth={1.5} fill="none" />
      <Circle cx={15} cy={8} r={3} stroke={colors.accent.rose} strokeWidth={1.5} fill="none" />
      <Path
        d="M3 18c0-3 3-5 6-5h6c3 0 6 2 6 5"
        stroke={colors.accent.goldLight}
        strokeWidth={1.5}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function JoinIcon() {
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24">
      <Path
        d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
        stroke={colors.accent.jade}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function PulsingDot() {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.3, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[pulseStyles.dot, animatedStyle]} />
  );
}

const pulseStyles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent.gold,
    marginRight: spacing.sm,
  },
});

function SuccessAnimation() {
  return (
    <View style={successStyles.container}>
      <View style={successStyles.circle}>
        <Svg width={40} height={40} viewBox="0 0 24 24">
          <Path
            d="M5 13l4 4L19 7"
            stroke={colors.accent.jade}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </View>
    </View>
  );
}

const successStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: spacing['2xl'],
  },
  circle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.accent.jade}15`,
    borderWidth: 2,
    borderColor: colors.accent.jade,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default function CoupleLinkScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const session = useAuthStore((s) => s.session);
  const userId = session?.user?.id || '';
  const { setCouple, setInviteCode: storeSetInviteCode } = useCoupleStore();
  const { setOnboarded, setStep } = useOnboardingStore();

  const [mode, setMode] = useState<LinkMode>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCreateCouple = useCallback(async () => {
    setLoading(true);
    mediumImpact();
    try {
      const { data, error } = await createCouple(userId);
      if (error) {
        setCodeError(error.message);
        notificationError();
      } else if (data) {
        setCouple(data.couple);
        storeSetInviteCode(data.inviteCode.code);
        setGeneratedCode(data.inviteCode.code);
        setMode('create');
        notificationSuccess();
      }
    } catch {
      setCodeError(t('common.unknownError'));
      notificationError();
    } finally {
      setLoading(false);
    }
  }, [userId, setCouple, storeSetInviteCode, t]);

  const handleJoinCouple = useCallback(async () => {
    const validation = inviteCodeSchema.safeParse({ code: inviteCode.toUpperCase() });
    if (!validation.success) {
      setCodeError(validation.error.issues[0].message);
      return;
    }
    setCodeError('');

    setLoading(true);
    mediumImpact();
    try {
      const { data, error } = await joinCouple(userId, inviteCode.toUpperCase());
      if (error) {
        setCodeError(error.message);
        notificationError();
      } else if (data) {
        setCouple(data);
        setSuccess(true);
        notificationSuccess();
      }
    } catch {
      setCodeError(t('common.unknownError'));
      notificationError();
    } finally {
      setLoading(false);
    }
  }, [inviteCode, userId, setCouple, t]);

  const handleCopyCode = useCallback(() => {
    Clipboard.setString(generatedCode);
    setCopied(true);
    lightImpact();
    setTimeout(() => setCopied(false), 2000);
  }, [generatedCode]);

  const handleShareCode = useCallback(async () => {
    try {
      await Share.share({
        message: `Join me on CoupleApp! Use code: ${generatedCode}`,
      });
    } catch {
      // User cancelled share
    }
  }, [generatedCode]);

  const handleFinish = useCallback(() => {
    lightImpact();
    setOnboarded(true);
    router.replace('/(main)/(tabs)');
  }, [setOnboarded, router]);

  const handleSkip = useCallback(() => {
    lightImpact();
    setOnboarded(true);
    router.replace('/(main)/(tabs)');
  }, [setOnboarded, router]);

  // Success state
  if (success) {
    return (
      <Screen contentContainerStyle={styles.scrollContent}>
        <Container flex paddingH="xl">
          <View style={styles.successContent}>
            <FadeIn delay={100} translateY={20}>
              <SuccessAnimation />
            </FadeIn>
            <FadeIn delay={300} translateY={12}>
              <Text variant="h2" align="center" color={colors.neutral.cream}>
                {t('onboarding.coupleLinked')}
              </Text>
            </FadeIn>
            <FadeIn delay={500} translateY={8}>
              <View style={styles.successButton}>
                <Button onPress={handleFinish} fullWidth size="lg">
                  {t('actions.done')}
                </Button>
              </View>
            </FadeIn>
          </View>
        </Container>
      </Screen>
    );
  }

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <KeyboardAvoid>
        <Container flex paddingH="xl">
          {/* Step Indicator */}
          <FadeIn delay={100} translateY={8}>
            <View style={styles.stepSection}>
              <StepIndicator currentStep={2} totalSteps={3} />
            </View>
          </FadeIn>

          {/* Title */}
          <FadeIn delay={200} translateY={16}>
            <Text variant="h2" color={colors.neutral.cream}>
              {t('onboarding.coupleLink')}
            </Text>
            <Text
              variant="body"
              color={colors.neutral.gray300}
              style={styles.subtitle}
            >
              {t('onboarding.coupleLinkSubtitle')}
            </Text>
          </FadeIn>

          {/* Mode Selection or Active Mode */}
          {!mode && (
            <>
              <FadeIn delay={350} translateY={16}>
                <Card
                  variant="outlined"
                  onPress={handleCreateCouple}
                  padding="lg"
                  style={styles.modeCard}
                >
                  <View style={styles.modeCardContent}>
                    <View style={styles.modeIconCircle}>
                      <CreateIcon />
                    </View>
                    <View style={styles.modeTextSection}>
                      <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                        {t('onboarding.createCouple')}
                      </Text>
                      <Text variant="bodySmall" color={colors.neutral.gray400}>
                        {t('onboarding.createCoupleDesc')}
                      </Text>
                    </View>
                  </View>
                </Card>
              </FadeIn>

              <FadeIn delay={450} translateY={16}>
                <Card
                  variant="outlined"
                  onPress={() => setMode('join')}
                  padding="lg"
                  style={styles.modeCard}
                >
                  <View style={styles.modeCardContent}>
                    <View style={[styles.modeIconCircle, styles.modeIconJoin]}>
                      <JoinIcon />
                    </View>
                    <View style={styles.modeTextSection}>
                      <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                        {t('onboarding.joinCouple')}
                      </Text>
                      <Text variant="bodySmall" color={colors.neutral.gray400}>
                        {t('onboarding.joinCoupleDesc')}
                      </Text>
                    </View>
                  </View>
                </Card>
              </FadeIn>
            </>
          )}

          {/* Create Mode - Show Generated Code */}
          {mode === 'create' && generatedCode && (
            <FadeIn delay={100} translateY={16}>
              <View style={styles.codeSection}>
                <Text
                  variant="label"
                  color={colors.neutral.gray300}
                  style={styles.codeLabel}
                >
                  {t('onboarding.inviteCodeLabel')}
                </Text>

                <View style={styles.codeDisplay}>
                  {generatedCode.split('').map((char, index) => (
                    <View key={index} style={styles.codeChar}>
                      <Text
                        variant="h2"
                        weight="bold"
                        color={colors.accent.gold}
                        align="center"
                      >
                        {char}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.codeActions}>
                  <PressableScale
                    onPress={handleCopyCode}
                    style={styles.codeActionButton}
                    accessibilityRole="button"
                    accessibilityLabel={t('actions.copy')}
                  >
                    <Text
                      variant="bodySmall"
                      weight="semiBold"
                      color={copied ? colors.accent.jade : colors.accent.gold}
                    >
                      {copied ? t('actions.copied') : t('actions.copy')}
                    </Text>
                  </PressableScale>

                  <PressableScale
                    onPress={handleShareCode}
                    style={styles.codeActionButton}
                    accessibilityRole="button"
                    accessibilityLabel={t('actions.share')}
                  >
                    <Text
                      variant="bodySmall"
                      weight="semiBold"
                      color={colors.accent.gold}
                    >
                      {t('actions.share')}
                    </Text>
                  </PressableScale>
                </View>

                <Text
                  variant="bodySmall"
                  color={colors.neutral.gray400}
                  align="center"
                  style={styles.shareHint}
                >
                  {t('onboarding.shareInvite')}
                </Text>

                {/* Waiting indicator */}
                <View style={styles.waitingRow}>
                  <PulsingDot />
                  <Text variant="bodySmall" color={colors.neutral.gray400}>
                    {t('onboarding.waitingForPartner')}
                  </Text>
                </View>
              </View>
            </FadeIn>
          )}

          {/* Join Mode - Enter Code */}
          {mode === 'join' && (
            <FadeIn delay={100} translateY={16}>
              <View style={styles.joinSection}>
                <Input
                  label={t('onboarding.enterCode')}
                  placeholder={t('onboarding.codeInputPlaceholder')}
                  value={inviteCode}
                  onChangeText={(text) => {
                    setInviteCode(text.toUpperCase());
                    if (codeError) setCodeError('');
                  }}
                  error={codeError}
                  autoCapitalize="characters"
                  maxLength={6}
                  returnKeyType="send"
                  onSubmitEditing={handleJoinCouple}
                />
                <Button
                  onPress={handleJoinCouple}
                  loading={loading}
                  disabled={inviteCode.length !== 6}
                  fullWidth
                  size="lg"
                >
                  {t('onboarding.joinCouple')}
                </Button>
              </View>
            </FadeIn>
          )}

          {/* Back button to mode selection */}
          {mode && (
            <FadeIn delay={200} translateY={8}>
              <Pressable
                onPress={() => {
                  setMode(null);
                  setCodeError('');
                }}
                style={styles.backToModes}
                accessibilityRole="button"
              >
                <Text variant="bodySmall" color={colors.accent.gold}>
                  {'<'} {t('actions.back')}
                </Text>
              </Pressable>
            </FadeIn>
          )}

          {/* Bottom */}
          <View style={styles.bottomSection}>
            <Pressable
              onPress={handleSkip}
              hitSlop={8}
              accessibilityRole="button"
              style={styles.skipButton}
            >
              <Text variant="body" color={colors.neutral.gray400}>
                {t('onboarding.skip')}
              </Text>
            </Pressable>
          </View>
        </Container>
      </KeyboardAvoid>

      <LoadingOverlay visible={loading} message={t('common.loading')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingVertical: spacing.lg,
  },
  stepSection: {
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.sm,
    marginBottom: spacing['2xl'],
  },
  modeCard: {
    marginBottom: spacing.md,
    borderColor: colors.neutral.gray600,
  },
  modeCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  modeIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: `${colors.accent.gold}12`,
    borderWidth: 1,
    borderColor: `${colors.accent.gold}25`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeIconJoin: {
    backgroundColor: `${colors.accent.jade}12`,
    borderColor: `${colors.accent.jade}25`,
  },
  modeTextSection: {
    flex: 1,
    gap: spacing.xs,
  },
  codeSection: {
    alignItems: 'center',
    marginTop: spacing.base,
  },
  codeLabel: {
    marginBottom: spacing.md,
  },
  codeDisplay: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  codeChar: {
    width: 44,
    height: 56,
    borderRadius: borders.radius.md,
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.thick,
    borderColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glow,
  },
  codeActions: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginBottom: spacing.base,
  },
  codeActionButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  shareHint: {
    marginBottom: spacing.xl,
  },
  waitingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.md,
    borderWidth: 1,
    borderColor: colors.neutral.gray600,
    width: '100%',
  },
  joinSection: {
    gap: spacing.lg,
    marginTop: spacing.base,
  },
  backToModes: {
    marginTop: spacing.xl,
    paddingVertical: spacing.sm,
    alignSelf: 'flex-start',
  },
  bottomSection: {
    marginTop: 'auto' as unknown as number,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.base,
    alignItems: 'center',
  },
  skipButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  successContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successButton: {
    marginTop: spacing['3xl'],
    width: '100%',
  },
});
