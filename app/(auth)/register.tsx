import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text, Input, Button } from '@components/ui';
import { FadeIn } from '@components/animated';
import { PressableScale } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { loginSchema } from '@lib/validation/auth';
import { signInWithEmail } from '@services/supabase/auth';
import { lightImpact, selectionFeedback, notificationError } from '@lib/utils/haptics';

function CheckBox({
  checked,
  onPress,
}: {
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      style={{
        ...checkStyles.box,
        ...(checked ? checkStyles.boxChecked : undefined),
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      {checked && (
        <Svg width={14} height={14} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={4} fill={colors.neutral.cream} />
        </Svg>
      )}
    </PressableScale>
  );
}

const checkStyles = StyleSheet.create({
  box: {
    width: 22,
    height: 22,
    borderRadius: borders.radius.sm,
    borderWidth: borders.width.thick,
    borderColor: colors.neutral.gray500,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  boxChecked: {
    borderColor: colors.accent.gold,
    backgroundColor: colors.accent.gold,
  },
});

export default function RegisterScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const validateForm = useCallback((): boolean => {
    const result = loginSchema.safeParse({ email });
    if (!result.success) {
      setEmailError(result.error.issues[0].message);
      return false;
    }
    setEmailError('');
    return true;
  }, [email]);

  const handleRegister = useCallback(async () => {
    if (!validateForm()) return;
    if (!termsAccepted) return;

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
          params: { email, mode: 'register' },
        });
      }
    } catch {
      setEmailError(t('common.unknownError'));
      notificationError();
    } finally {
      setLoading(false);
    }
  }, [email, termsAccepted, validateForm, router, t]);

  const toggleTerms = useCallback(() => {
    selectionFeedback();
    setTermsAccepted((prev) => !prev);
  }, []);

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <KeyboardAvoid>
        <Container flex paddingH="xl">
          {/* Header */}
          <FadeIn delay={100} translateY={16}>
            <View style={styles.header}>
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
            </View>
          </FadeIn>

          {/* Title Section */}
          <FadeIn delay={200} translateY={20}>
            <View style={styles.titleSection}>
              <Text variant="h2" color={colors.neutral.cream}>
                {t('auth.register')}
              </Text>
              <Text
                variant="body"
                color={colors.neutral.gray300}
                style={styles.subtitle}
              >
                {t('auth.brandTagline')}
              </Text>
            </View>
          </FadeIn>

          {/* Form */}
          <FadeIn delay={350} translateY={16}>
            <View style={styles.form}>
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
                onSubmitEditing={handleRegister}
              />
            </View>
          </FadeIn>

          {/* Terms Checkbox */}
          <FadeIn delay={450} translateY={12}>
            <Pressable
              onPress={toggleTerms}
              style={styles.termsRow}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: termsAccepted }}
            >
              <CheckBox checked={termsAccepted} onPress={toggleTerms} />
              <View style={styles.termsTextRow}>
                <Text variant="bodySmall" color={colors.neutral.gray300}>
                  {t('auth.termsAgree')}{' '}
                </Text>
                <Pressable hitSlop={4}>
                  <Text
                    variant="bodySmall"
                    weight="semiBold"
                    color={colors.accent.gold}
                    style={styles.termsLink}
                  >
                    {t('auth.termsOfService')}
                  </Text>
                </Pressable>
                <Text variant="bodySmall" color={colors.neutral.gray300}>
                  {' '}{t('auth.and')}{' '}
                </Text>
                <Pressable hitSlop={4}>
                  <Text
                    variant="bodySmall"
                    weight="semiBold"
                    color={colors.accent.gold}
                    style={styles.termsLink}
                  >
                    {t('auth.privacyPolicy')}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </FadeIn>

          {/* Submit Button */}
          <FadeIn delay={550} translateY={12}>
            <View style={styles.submitSection}>
              <Button
                onPress={handleRegister}
                loading={loading}
                disabled={!email.trim() || !termsAccepted}
                fullWidth
                size="lg"
              >
                {t('auth.sendOtp')}
              </Button>
            </View>
          </FadeIn>

          {/* Footer */}
          <FadeIn delay={650} translateY={8}>
            <View style={styles.footer}>
              <Text variant="bodySmall" color={colors.neutral.gray400}>
                {t('auth.hasAccount')}
              </Text>
              <Pressable
                onPress={() => router.back()}
                hitSlop={8}
                accessibilityRole="link"
              >
                <Text
                  variant="bodySmall"
                  weight="semiBold"
                  color={colors.accent.gold}
                >
                  {' '}{t('auth.login')}
                </Text>
              </Pressable>
            </View>
          </FadeIn>
        </Container>
      </KeyboardAvoid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingVertical: spacing.lg,
  },
  header: {
    paddingTop: spacing.sm,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  titleSection: {
    marginTop: spacing['2xl'],
    marginBottom: spacing['2xl'],
  },
  subtitle: {
    marginTop: spacing.sm,
  },
  form: {
    gap: spacing.base,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  termsTextRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  termsLink: {
    textDecorationLine: 'underline',
  },
  submitSection: {
    marginTop: spacing.xl,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    paddingBottom: spacing.base,
  },
});
