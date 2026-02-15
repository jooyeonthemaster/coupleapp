import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Path } from 'react-native-svg';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text, Input, Button } from '@components/ui';
import { FadeIn } from '@components/animated';
import { LoadingOverlay } from '@components/feedback';
import { SocialLoginButtons } from '@features/auth/components/SocialLoginButtons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { loginSchema } from '@lib/validation/auth';
import {
  signInWithEmail,
  signInWithGoogle,
  signInWithApple,
} from '@services/supabase/auth';
import { lightImpact, notificationError } from '@lib/utils/haptics';

// Celestial decorative element for branding
function CelestialOrb() {
  return (
    <View style={brandStyles.orbContainer}>
      <View style={brandStyles.orbOuter}>
        <View style={brandStyles.orbMiddle}>
          <View style={brandStyles.orbInner}>
            <Svg width={40} height={40} viewBox="0 0 40 40">
              <Circle cx={20} cy={20} r={3} fill={colors.accent.gold} opacity={0.9} />
              <Circle cx={20} cy={8} r={1.5} fill={colors.accent.rose} opacity={0.7} />
              <Circle cx={30} cy={15} r={1.5} fill={colors.accent.jade} opacity={0.7} />
              <Circle cx={30} cy={27} r={1.5} fill={colors.accent.goldLight} opacity={0.6} />
              <Circle cx={20} cy={33} r={1.5} fill={colors.accent.roseLight} opacity={0.6} />
              <Circle cx={10} cy={27} r={1.5} fill={colors.accent.jadeLight} opacity={0.7} />
              <Circle cx={10} cy={15} r={1.5} fill={colors.accent.gold} opacity={0.6} />
              <Path
                d="M20 8 L30 15 L30 27 L20 33 L10 27 L10 15 Z"
                stroke={colors.accent.gold}
                strokeWidth={0.5}
                fill="none"
                opacity={0.3}
              />
            </Svg>
          </View>
        </View>
      </View>
    </View>
  );
}

const brandStyles = StyleSheet.create({
  orbContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  orbOuter: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${colors.accent.gold}08`,
    borderWidth: 1,
    borderColor: `${colors.accent.gold}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbMiddle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: `${colors.accent.gold}12`,
    borderWidth: 1,
    borderColor: `${colors.accent.gold}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: `${colors.primary.navyLight}`,
    borderWidth: 1,
    borderColor: `${colors.accent.gold}30`,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glow,
  },
});

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);

  const validateEmail = useCallback((): boolean => {
    const result = loginSchema.safeParse({ email });
    if (!result.success) {
      setEmailError(result.error.issues[0].message);
      return false;
    }
    setEmailError('');
    return true;
  }, [email]);

  const handleSendOTP = useCallback(async () => {
    if (!validateEmail()) return;

    setLoading(true);
    lightImpact();
    try {
      const { error } = await signInWithEmail(email);
      if (error) {
        setEmailError(error.message);
        notificationError();
      } else {
        router.push({
          pathname: '/(auth)/otp',
          params: { email, mode: 'login' },
        });
      }
    } catch {
      setEmailError(t('common.unknownError'));
      notificationError();
    } finally {
      setLoading(false);
    }
  }, [email, validateEmail, router, t]);

  const handleGoogleLogin = useCallback(async () => {
    setSocialLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        notificationError();
      }
    } catch {
      notificationError();
    } finally {
      setSocialLoading(false);
    }
  }, []);

  const handleAppleLogin = useCallback(async () => {
    setSocialLoading(true);
    try {
      const { error } = await signInWithApple();
      if (error) {
        notificationError();
      }
    } catch {
      notificationError();
    } finally {
      setSocialLoading(false);
    }
  }, []);

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <KeyboardAvoid>
        <Container flex paddingH="xl">
          {/* Brand Section */}
          <View style={styles.brandSection}>
            <FadeIn delay={100} translateY={20}>
              <CelestialOrb />
            </FadeIn>
            <FadeIn delay={200} translateY={16}>
              <Text
                variant="h1"
                align="center"
                color={colors.neutral.cream}
                style={styles.appName}
              >
                CoupleApp
              </Text>
            </FadeIn>
            <FadeIn delay={300} translateY={12}>
              <Text
                variant="bodySmall"
                align="center"
                color={colors.accent.goldLight}
                style={styles.tagline}
              >
                {t('auth.brandTagline')}
              </Text>
            </FadeIn>
          </View>

          {/* Social Login */}
          <FadeIn delay={400} translateY={16}>
            <SocialLoginButtons
              onGooglePress={handleGoogleLogin}
              onApplePress={handleAppleLogin}
              loading={socialLoading}
            />
          </FadeIn>

          {/* Divider */}
          <FadeIn delay={500} translateY={12}>
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text
                variant="caption"
                color={colors.neutral.gray400}
                style={styles.dividerText}
              >
                {t('auth.orDivider')}
              </Text>
              <View style={styles.dividerLine} />
            </View>
          </FadeIn>

          {/* Email Input */}
          <FadeIn delay={600} translateY={16}>
            <View style={styles.emailSection}>
              <Input
                label={t('auth.email')}
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError('');
                }}
                error={emailError}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={handleSendOTP}
              />
              <Button
                onPress={handleSendOTP}
                loading={loading}
                disabled={!email.trim()}
                fullWidth
                size="lg"
              >
                {t('auth.sendOtp')}
              </Button>
            </View>
          </FadeIn>

          {/* Footer */}
          <FadeIn delay={700} translateY={8}>
            <View style={styles.footer}>
              <Text variant="bodySmall" color={colors.neutral.gray400}>
                {t('auth.noAccount')}
              </Text>
              <Pressable
                onPress={() => router.push('/(auth)/register')}
                hitSlop={8}
                accessibilityRole="link"
              >
                <Text
                  variant="bodySmall"
                  weight="semiBold"
                  color={colors.accent.gold}
                >
                  {' '}{t('auth.register')}
                </Text>
              </Pressable>
            </View>
          </FadeIn>
        </Container>
      </KeyboardAvoid>

      <LoadingOverlay
        visible={socialLoading}
        message={t('common.loading')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing['3xl'],
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: spacing['3xl'],
  },
  appName: {
    letterSpacing: typography.letterSpacing.wide,
    marginTop: spacing.sm,
  },
  tagline: {
    marginTop: spacing.sm,
    letterSpacing: typography.letterSpacing.wider,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.neutral.gray600,
  },
  dividerText: {
    marginHorizontal: spacing.base,
  },
  emailSection: {
    gap: spacing.base,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    paddingBottom: spacing.base,
  },
});
