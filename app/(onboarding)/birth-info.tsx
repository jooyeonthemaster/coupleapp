import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text, Input, Button } from '@components/ui';
import { FadeIn } from '@components/animated';
import { StepIndicator } from '@features/onboarding/components/StepIndicator';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { useOnboardingStore } from '@stores/onboardingStore';
import { lightImpact, selectionFeedback } from '@lib/utils/haptics';

function CalendarIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d="M4 8h16M4 8V6a2 2 0 012-2h12a2 2 0 012 2v2M4 8v10a2 2 0 002 2h12a2 2 0 002-2V8"
        stroke={colors.accent.gold}
        strokeWidth={1.5}
        fill="none"
      />
      <Path d="M8 2v4M16 2v4" stroke={colors.accent.gold} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

function ClockIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} stroke={colors.accent.rose} strokeWidth={1.5} fill="none" />
      <Path d="M12 7v5l3 3" stroke={colors.accent.rose} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export default function BirthInfoScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { birthData, setBirthData, setStep } = useOnboardingStore();

  const [birthDate, setBirthDate] = useState(birthData.birthDate || '');
  const [birthDateError, setBirthDateError] = useState('');
  const [knowsBirthTime, setKnowsBirthTime] = useState(!!birthData.birthTime);
  const [birthTime, setBirthTime] = useState(birthData.birthTime || '');
  const [birthTimeError, setBirthTimeError] = useState('');

  const validateDate = useCallback((value: string): boolean => {
    if (!value) return true; // Optional field
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(value)) {
      setBirthDateError('YYYY-MM-DD');
      return false;
    }
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      setBirthDateError('YYYY-MM-DD');
      return false;
    }
    setBirthDateError('');
    return true;
  }, []);

  const validateTime = useCallback((value: string): boolean => {
    if (!value) return true;
    const timeRegex = /^\d{2}:\d{2}$/;
    if (!timeRegex.test(value)) {
      setBirthTimeError('HH:MM');
      return false;
    }
    setBirthTimeError('');
    return true;
  }, []);

  const formatDateInput = useCallback((text: string): string => {
    // Auto-insert dashes for date format
    const digits = text.replace(/[^\d]/g, '');
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }, []);

  const formatTimeInput = useCallback((text: string): string => {
    // Auto-insert colon for time format
    const digits = text.replace(/[^\d]/g, '');
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleNext = useCallback(() => {
    const dateValid = validateDate(birthDate);
    const timeValid = knowsBirthTime ? validateTime(birthTime) : true;
    if (!dateValid || !timeValid) return;

    lightImpact();
    setBirthData({
      birthDate: birthDate || null,
      birthTime: knowsBirthTime && birthTime ? birthTime : null,
    });
    setStep(3);
    router.push('/(onboarding)/couple-link');
  }, [birthDate, birthTime, knowsBirthTime, validateDate, validateTime, setBirthData, setStep, router]);

  const toggleBirthTime = useCallback(() => {
    selectionFeedback();
    setKnowsBirthTime((prev) => !prev);
  }, []);

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <KeyboardAvoid>
        <Container flex paddingH="xl">
          {/* Step Indicator */}
          <FadeIn delay={100} translateY={8}>
            <View style={styles.stepSection}>
              <StepIndicator currentStep={1} totalSteps={3} />
            </View>
          </FadeIn>

          {/* Title */}
          <FadeIn delay={200} translateY={16}>
            <Text variant="h2" color={colors.neutral.cream}>
              {t('onboarding.birthInfo')}
            </Text>
            <Text
              variant="body"
              color={colors.neutral.gray300}
              style={styles.subtitle}
            >
              {t('onboarding.birthSubtitle')}
            </Text>
          </FadeIn>

          {/* Date Input */}
          <FadeIn delay={350} translateY={12}>
            <Input
              label={t('onboarding.birthDate')}
              placeholder="YYYY-MM-DD"
              value={birthDate}
              onChangeText={(text) => {
                const formatted = formatDateInput(text);
                setBirthDate(formatted);
                if (birthDateError) setBirthDateError('');
              }}
              error={birthDateError}
              keyboardType="number-pad"
              maxLength={10}
              leftIcon={<CalendarIcon />}
              returnKeyType="next"
            />
          </FadeIn>

          {/* Birth Time Toggle */}
          <FadeIn delay={450} translateY={12}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLabelSection}>
                <ClockIcon />
                <Text variant="body" color={colors.neutral.cream} style={styles.toggleText}>
                  {t('onboarding.birthTimeToggle')}
                </Text>
              </View>
              <Switch
                value={knowsBirthTime}
                onValueChange={toggleBirthTime}
                trackColor={{
                  false: colors.neutral.gray600,
                  true: `${colors.accent.gold}80`,
                }}
                thumbColor={knowsBirthTime ? colors.accent.gold : colors.neutral.gray400}
                ios_backgroundColor={colors.neutral.gray600}
                accessibilityLabel={t('onboarding.birthTimeToggle')}
              />
            </View>
          </FadeIn>

          {/* Time Input */}
          {knowsBirthTime && (
            <FadeIn delay={100} translateY={8}>
              <Input
                label={t('onboarding.birthTime')}
                placeholder="HH:MM"
                value={birthTime}
                onChangeText={(text) => {
                  const formatted = formatTimeInput(text);
                  setBirthTime(formatted);
                  if (birthTimeError) setBirthTimeError('');
                }}
                error={birthTimeError}
                keyboardType="number-pad"
                maxLength={5}
                leftIcon={<ClockIcon />}
                returnKeyType="done"
              />
            </FadeIn>
          )}

          {/* Hint */}
          <FadeIn delay={550} translateY={8}>
            <View style={styles.hintBox}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Circle cx={12} cy={12} r={9} stroke={colors.accent.jade} strokeWidth={1.5} fill="none" />
                <Path d="M12 8v4M12 16h.01" stroke={colors.accent.jade} strokeWidth={1.5} strokeLinecap="round" />
              </Svg>
              <Text
                variant="bodySmall"
                color={colors.neutral.gray300}
                style={styles.hintText}
              >
                {t('onboarding.birthTimeHint')}
              </Text>
            </View>
          </FadeIn>

          {/* Bottom Buttons */}
          <View style={styles.bottomSection}>
            <FadeIn delay={650} translateY={10}>
              <View style={styles.buttonRow}>
                <Button
                  onPress={handleBack}
                  variant="secondary"
                  size="lg"
                  style={styles.backButton}
                >
                  {t('actions.back')}
                </Button>
                <Button
                  onPress={handleNext}
                  size="lg"
                  style={styles.nextButton}
                >
                  {t('actions.next')}
                </Button>
              </View>
            </FadeIn>
          </View>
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
  stepSection: {
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.md,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  toggleLabelSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  toggleText: {
    flex: 1,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${colors.accent.jade}10`,
    borderRadius: borders.radius.md,
    borderWidth: 1,
    borderColor: `${colors.accent.jade}25`,
    padding: spacing.base,
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  hintText: {
    flex: 1,
  },
  bottomSection: {
    marginTop: 'auto' as unknown as number,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.base,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
});
