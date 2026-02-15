import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Path } from 'react-native-svg';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text, Button } from '@components/ui';
import { FadeIn } from '@components/animated';
import { LoadingOverlay } from '@components/feedback';
import { OTPInput } from '@features/auth/components/OTPInput';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { shadows } from '@theme/shadows';
import { signInWithEmail, verifyOTP } from '@services/supabase/auth';
import { useAuthStore } from '@stores/authStore';
import { useOnboardingStore } from '@stores/onboardingStore';
import {
  lightImpact,
  notificationSuccess,
  notificationError,
} from '@lib/utils/haptics';

const RESEND_COOLDOWN = 60;

function MailIcon() {
  return (
    <View style={iconStyles.container}>
      <View style={iconStyles.circle}>
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 7l8 5 8-5"
            stroke={colors.accent.gold}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M4 7h16v10a1 1 0 01-1 1H5a1 1 0 01-1-1V7z"
            stroke={colors.accent.gold}
            strokeWidth={1.5}
            fill="none"
          />
        </Svg>
      </View>
    </View>
  );
}

const iconStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${colors.accent.gold}15`,
    borderWidth: 1,
    borderColor: `${colors.accent.gold}25`,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glow,
  },
});

export default function OTPScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email: string; mode: string }>();
  const email = params.email || '';
  const mode = params.mode || 'login';

  const setSession = useAuthStore((s) => s.setSession);
  const isOnboarded = useOnboardingStore((s) => s.isOnboarded);

  const [otpError, setOtpError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Countdown timer for resend
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleVerify = useCallback(
    async (code: string) => {
      setLoading(true);
      setOtpError(false);
      setErrorMessage('');
      lightImpact();

      try {
        const { session, error } = await verifyOTP(email, code);
        if (error) {
          setOtpError(true);
          setErrorMessage(t('auth.wrongCode'));
          notificationError();
        } else if (session) {
          setSession(session);
          notificationSuccess();
          if (mode === 'register' || !isOnboarded) {
            router.replace('/(onboarding)');
          } else {
            router.replace('/(main)/(tabs)');
          }
        }
      } catch {
        setOtpError(true);
        setErrorMessage(t('common.unknownError'));
        notificationError();
      } finally {
        setLoading(false);
      }
    },
    [email, mode, setSession, isOnboarded, router, t],
  );

  const handleResend = useCallback(async () => {
    if (!canResend) return;

    lightImpact();
    setCanResend(false);
    setResendTimer(RESEND_COOLDOWN);
    setOtpError(false);
    setErrorMessage('');

    // Restart timer
    timerRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    try {
      await signInWithEmail(email);
    } catch {
      // Silent fail for resend
    }
  }, [canResend, email]);

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <KeyboardAvoid>
        <Container flex paddingH="xl">
          {/* Back Button */}
          <FadeIn delay={100} translateY={12}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('actions.back')}
              style={styles.backButton}
            >
              <Text variant="body" color={colors.accent.gold}>
                {'<'} {t('actions.back')}
              </Text>
            </Pressable>
          </FadeIn>

          {/* Content */}
          <View style={styles.content}>
            <FadeIn delay={200} translateY={20}>
              <MailIcon />
            </FadeIn>

            <FadeIn delay={300} translateY={16}>
              <Text variant="h2" align="center" color={colors.neutral.cream}>
                {t('auth.otpTitle')}
              </Text>
            </FadeIn>

            <FadeIn delay={400} translateY={12}>
              <Text
                variant="body"
                align="center"
                color={colors.neutral.gray300}
                style={styles.subtitle}
              >
                {t('auth.otpSubtitle')}
              </Text>
              <Text
                variant="body"
                align="center"
                weight="semiBold"
                color={colors.accent.goldLight}
                style={styles.emailText}
              >
                {email}
              </Text>
            </FadeIn>

            {/* OTP Input */}
            <FadeIn delay={500} translateY={16}>
              <View style={styles.otpSection}>
                <OTPInput
                  onComplete={handleVerify}
                  error={otpError}
                  disabled={loading}
                />
                {errorMessage ? (
                  <Text
                    variant="bodySmall"
                    color={colors.semantic.error}
                    align="center"
                    style={styles.errorText}
                  >
                    {errorMessage}
                  </Text>
                ) : null}
              </View>
            </FadeIn>

            {/* Resend */}
            <FadeIn delay={600} translateY={8}>
              <View style={styles.resendSection}>
                {canResend ? (
                  <Pressable
                    onPress={handleResend}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text
                      variant="body"
                      weight="semiBold"
                      color={colors.accent.gold}
                    >
                      {t('auth.resendCode')}
                    </Text>
                  </Pressable>
                ) : (
                  <Text variant="bodySmall" color={colors.neutral.gray400}>
                    {t('auth.resendIn', { seconds: resendTimer })}
                  </Text>
                )}
              </View>
            </FadeIn>
          </View>
        </Container>
      </KeyboardAvoid>

      <LoadingOverlay
        visible={loading}
        message={t('auth.verifyOtp')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingVertical: spacing.lg,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
    paddingTop: spacing.sm,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: spacing['4xl'],
  },
  subtitle: {
    marginTop: spacing.sm,
  },
  emailText: {
    marginTop: spacing.xs,
  },
  otpSection: {
    marginTop: spacing['2xl'],
    width: '100%',
    gap: spacing.md,
  },
  errorText: {
    marginTop: spacing.sm,
  },
  resendSection: {
    marginTop: spacing['2xl'],
    alignItems: 'center',
  },
});
