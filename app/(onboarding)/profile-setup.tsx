import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text, Input, Button } from '@components/ui';
import { FadeIn, PressableScale } from '@components/animated';
import { StepIndicator } from '@features/onboarding/components/StepIndicator';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { profileSchema } from '@lib/validation/profile';
import { useOnboardingStore } from '@stores/onboardingStore';
import { lightImpact, selectionFeedback, notificationError } from '@lib/utils/haptics';

type Gender = 'male' | 'female' | 'other';

function CameraIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
        stroke={colors.accent.gold}
        strokeWidth={1.5}
        fill="none"
      />
      <Circle cx={12} cy={13} r={4} stroke={colors.accent.gold} strokeWidth={1.5} fill="none" />
    </Svg>
  );
}

function GenderOption({
  gender,
  label,
  selected,
  onPress,
}: {
  gender: Gender;
  label: string;
  selected: boolean;
  onPress: (g: Gender) => void;
}) {
  const iconMap: Record<Gender, React.ReactNode> = {
    male: (
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Circle cx={10} cy={14} r={5} stroke={selected ? colors.accent.gold : colors.neutral.gray400} strokeWidth={1.5} fill="none" />
        <Path d="M14.5 9.5L20 4M20 4h-5M20 4v5" stroke={selected ? colors.accent.gold : colors.neutral.gray400} strokeWidth={1.5} strokeLinecap="round" />
      </Svg>
    ),
    female: (
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Circle cx={12} cy={9} r={5} stroke={selected ? colors.accent.gold : colors.neutral.gray400} strokeWidth={1.5} fill="none" />
        <Path d="M12 14v7M9 18h6" stroke={selected ? colors.accent.gold : colors.neutral.gray400} strokeWidth={1.5} strokeLinecap="round" />
      </Svg>
    ),
    other: (
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={4} stroke={selected ? colors.accent.gold : colors.neutral.gray400} strokeWidth={1.5} fill="none" />
        <Path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke={selected ? colors.accent.gold : colors.neutral.gray400} strokeWidth={1.5} strokeLinecap="round" />
      </Svg>
    ),
  };

  return (
    <PressableScale
      onPress={() => {
        selectionFeedback();
        onPress(gender);
      }}
      style={{
        ...genderStyles.option,
        ...(selected ? genderStyles.optionSelected : undefined),
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
    >
      {iconMap[gender]}
      <Text
        variant="bodySmall"
        weight={selected ? 'semiBold' : 'regular'}
        color={selected ? colors.accent.gold : colors.neutral.gray300}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const genderStyles = StyleSheet.create({
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borders.radius.md,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
  },
  optionSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: colors.accent.gold,
  },
});

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { profileData, setProfileData, setStep } = useOnboardingStore();

  const [name, setName] = useState(profileData.name || '');
  const [gender, setGender] = useState<Gender | null>(profileData.gender);
  const [avatarUri, setAvatarUri] = useState<string | null>(profileData.avatarUri);
  const [nameError, setNameError] = useState('');

  const handlePickImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      lightImpact();
    }
  }, []);

  const handleNext = useCallback(() => {
    // Validate name
    const validation = profileSchema.safeParse({ name });
    if (!validation.success) {
      setNameError(validation.error.issues[0].message);
      notificationError();
      return;
    }
    setNameError('');

    lightImpact();
    setProfileData({
      name,
      gender,
      avatarUri,
    });
    setStep(2);
    router.push('/(onboarding)/birth-info');
  }, [name, gender, avatarUri, setProfileData, setStep, router]);

  return (
    <Screen scrollable contentContainerStyle={styles.scrollContent}>
      <KeyboardAvoid>
        <Container flex paddingH="xl">
          {/* Step Indicator */}
          <FadeIn delay={100} translateY={8}>
            <View style={styles.stepSection}>
              <StepIndicator currentStep={0} totalSteps={3} />
            </View>
          </FadeIn>

          {/* Title */}
          <FadeIn delay={200} translateY={16}>
            <Text variant="h2" color={colors.neutral.cream}>
              {t('onboarding.profileSetup')}
            </Text>
            <Text
              variant="body"
              color={colors.neutral.gray300}
              style={styles.subtitle}
            >
              {t('onboarding.profileSubtitle')}
            </Text>
          </FadeIn>

          {/* Avatar Picker */}
          <FadeIn delay={350} translateY={16}>
            <View style={styles.avatarSection}>
              <Pressable
                onPress={handlePickImage}
                style={styles.avatarPicker}
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.addPhoto')}
              >
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <CameraIcon />
                  </View>
                )}
                <View style={styles.avatarBadge}>
                  <Text
                    variant="caption"
                    color={colors.neutral.white}
                    weight="bold"
                  >
                    +
                  </Text>
                </View>
              </Pressable>
              <Text
                variant="bodySmall"
                color={colors.neutral.gray400}
                style={styles.avatarLabel}
              >
                {t('onboarding.addPhoto')}
              </Text>
            </View>
          </FadeIn>

          {/* Name Input */}
          <FadeIn delay={450} translateY={12}>
            <Input
              label={t('onboarding.name')}
              placeholder={t('onboarding.namePlaceholder')}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (nameError) setNameError('');
              }}
              error={nameError}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
            />
          </FadeIn>

          {/* Gender Selection */}
          <FadeIn delay={550} translateY={12}>
            <View style={styles.genderSection}>
              <Text
                variant="label"
                color={colors.neutral.gray300}
                style={styles.genderLabel}
              >
                {t('onboarding.gender')}
              </Text>
              <View style={styles.genderRow}>
                <GenderOption
                  gender="male"
                  label={t('onboarding.male')}
                  selected={gender === 'male'}
                  onPress={setGender}
                />
                <GenderOption
                  gender="female"
                  label={t('onboarding.female')}
                  selected={gender === 'female'}
                  onPress={setGender}
                />
                <GenderOption
                  gender="other"
                  label={t('onboarding.other')}
                  selected={gender === 'other'}
                  onPress={setGender}
                />
              </View>
            </View>
          </FadeIn>

          {/* Bottom Buttons */}
          <View style={styles.bottomSection}>
            <FadeIn delay={650} translateY={10}>
              <Button
                onPress={handleNext}
                fullWidth
                size="lg"
                disabled={!name.trim()}
              >
                {t('actions.next')}
              </Button>
            </FadeIn>
          </View>
        </Container>
      </KeyboardAvoid>
    </Screen>
  );
}

const AVATAR_SIZE = 100;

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
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarPicker: {
    position: 'relative',
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 2,
    borderColor: colors.accent.gold,
  },
  avatarPlaceholder: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.primary.navyMedium,
    borderWidth: 2,
    borderColor: colors.neutral.gray600,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary.navy,
  },
  avatarLabel: {
    marginTop: spacing.sm,
  },
  genderSection: {
    marginTop: spacing.xl,
  },
  genderLabel: {
    marginBottom: spacing.sm,
  },
  genderRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  bottomSection: {
    marginTop: 'auto' as unknown as number,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.base,
  },
});
