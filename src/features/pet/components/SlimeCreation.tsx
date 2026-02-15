import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Dimensions, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  FadeInDown,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '@components/ui/Text';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { PressableScale } from '@components/animated/PressableScale';
import { SlimeCharacter } from './SlimeCharacter';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { animationConfig } from '@theme/animations';
import { selectionFeedback, lightImpact } from '@lib/utils/haptics';

// ─── Slime color presets ────────────────────────────────────────────
interface SlimeColorOption {
  id: string;
  i18nKey: string;
  primary: string;
  accent: string;
}

const SLIME_COLORS_OPTIONS: SlimeColorOption[] = [
  { id: 'teal', i18nKey: 'pet.slime.colorTeal', primary: '#2DD4BF', accent: '#0D9488' },
  { id: 'rose', i18nKey: 'pet.slime.colorRose', primary: '#FDA4AF', accent: '#F0736E' },
  { id: 'sky', i18nKey: 'pet.slime.colorSky', primary: '#7DD3FC', accent: '#0EA5E9' },
  { id: 'lavender', i18nKey: 'pet.slime.colorLavender', primary: '#C4B5FD', accent: '#8B5CF6' },
  { id: 'peach', i18nKey: 'pet.slime.colorPeach', primary: '#FDBA74', accent: '#F97316' },
];

// ─── Step indicator ─────────────────────────────────────────────────

function StepIndicator({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) {
  return (
    <View style={stepStyles.container}>
      {Array.from({ length: totalSteps }).map((_, i) => {
        const isActive = i <= currentStep;
        return (
          <View
            key={i}
            style={[
              stepStyles.dot,
              isActive ? stepStyles.dotActive : stepStyles.dotInactive,
              i === currentStep && stepStyles.dotCurrent,
            ]}
          />
        );
      })}
    </View>
  );
}

const stepStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  dot: {
    height: 4,
    borderRadius: 2,
  },
  dotActive: {
    backgroundColor: colors.accent.gold,
    width: 20,
  },
  dotInactive: {
    backgroundColor: colors.neutral.gray600,
    width: 8,
  },
  dotCurrent: {
    width: 28,
    backgroundColor: colors.accent.jade,
  },
});

// ─── Color picker circle ────────────────────────────────────────────

function ColorCircle({
  color,
  label,
  isSelected,
  onPress,
}: {
  color: SlimeColorOption;
  label: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(isSelected ? 1.15 : 1);

  useEffect(() => {
    scale.value = withSpring(isSelected ? 1.15 : 1, animationConfig.spring.bouncy);
  }, [isSelected, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <PressableScale onPress={onPress} activeScale={0.9}>
      <Animated.View style={animStyle}>
        <View
          style={[
            colorStyles.circle,
            { backgroundColor: color.primary },
            isSelected && { borderColor: color.accent, borderWidth: 3 },
          ]}
        >
          {isSelected && (
            <View style={[colorStyles.innerDot, { backgroundColor: color.accent }]} />
          )}
        </View>
        <Text
          variant="caption"
          color={isSelected ? color.accent : colors.neutral.gray400}
          align="center"
          style={colorStyles.label}
        >
          {label}
        </Text>
      </Animated.View>
    </PressableScale>
  );
}

const colorStyles = StyleSheet.create({
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  innerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  label: {
    marginTop: spacing.xs,
  },
});

// ─── Main SlimeCreation component ───────────────────────────────────

interface SlimeCreationProps {
  onComplete: (name: string, colorId: string) => void;
  loading?: boolean;
}

export function SlimeCreation({ onComplete, loading = false }: SlimeCreationProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0); // 0: intro, 1: color, 2: name
  const [selectedColor, setSelectedColor] = useState('teal');
  const [slimeName, setSlimeName] = useState('');
  const fadeOpacity = useSharedValue(0);

  useEffect(() => {
    fadeOpacity.value = withDelay(300, withTiming(1, { duration: 800 }));
  }, [fadeOpacity]);

  const introStyle = useAnimatedStyle(() => ({
    opacity: fadeOpacity.value,
  }));

  const handleColorSelect = useCallback((colorId: string) => {
    selectionFeedback();
    setSelectedColor(colorId);
  }, []);

  const handleNext = useCallback(() => {
    lightImpact();
    if (step === 0) {
      setStep(1);
    } else if (step === 1) {
      setStep(2);
    } else if (step === 2 && slimeName.trim()) {
      onComplete(slimeName.trim(), selectedColor);
    }
  }, [step, slimeName, selectedColor, onComplete]);

  const handleBack = useCallback(() => {
    if (step > 0) {
      lightImpact();
      setStep(step - 1);
    }
  }, [step]);

  const isNextDisabled = step === 2 && !slimeName.trim();

  return (
    <View style={styles.container}>
      {/* Step indicator */}
      <View style={styles.stepRow}>
        <StepIndicator currentStep={step} totalSteps={3} />
      </View>

      {/* Step 0: Introduction — meet your slime */}
      {step === 0 && (
        <Animated.View style={[styles.stepContent, introStyle]}>
          <View style={styles.slimePreviewArea}>
            <SlimeCharacter size={180} mood="happy" colorId={selectedColor} showParticles />
          </View>

          <View style={styles.textArea}>
            <Text variant="h2" color={colors.neutral.cream} align="center">
              {t('pet.slime.meetTitle')}
            </Text>
            <Text
              variant="body"
              color={colors.neutral.gray300}
              align="center"
              style={styles.subtitle}
            >
              {t('pet.slime.meetDesc')}
            </Text>
          </View>
        </Animated.View>
      )}

      {/* Step 1: Choose color */}
      {step === 1 && (
        <Animated.View
          style={styles.stepContent}
          entering={FadeInDown.duration(400).easing(Easing.out(Easing.ease))}
        >
          <View style={styles.slimePreviewArea}>
            <SlimeCharacter size={160} mood="excited" colorId={selectedColor} showParticles={false} />
          </View>

          <View style={styles.textArea}>
            <Text variant="h3" color={colors.neutral.cream} align="center">
              {t('pet.slime.chooseColor')}
            </Text>
            <Text variant="body" color={colors.neutral.gray400} align="center">
              {t('pet.slime.chooseColorDesc')}
            </Text>
          </View>

          <View style={styles.colorRow}>
            {SLIME_COLORS_OPTIONS.map((color) => (
              <ColorCircle
                key={color.id}
                color={color}
                label={t(color.i18nKey)}
                isSelected={selectedColor === color.id}
                onPress={() => handleColorSelect(color.id)}
              />
            ))}
          </View>
        </Animated.View>
      )}

      {/* Step 2: Name your slime */}
      {step === 2 && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.stepContent}
        >
          <Animated.View
            entering={FadeInDown.duration(400).easing(Easing.out(Easing.ease))}
            style={styles.nameStepInner}
          >
            <View style={styles.slimePreviewAreaSmall}>
              <SlimeCharacter size={130} mood="happy" colorId={selectedColor} showParticles={false} />
            </View>

            <View style={styles.textArea}>
              <Text variant="h3" color={colors.neutral.cream} align="center">
                {t('pet.slime.nameTitle')}
              </Text>
              <Text variant="body" color={colors.neutral.gray400} align="center">
                {t('pet.slime.nameDesc')}
              </Text>
            </View>

            <View style={styles.inputArea}>
              <Input
                placeholder={t('pet.slime.namePlaceholder')}
                value={slimeName}
                onChangeText={setSlimeName}
                maxLength={16}
                autoFocus
              />
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      )}

      {/* Bottom action area */}
      <View style={styles.bottomActions}>
        {step > 0 && (
          <Button variant="ghost" onPress={handleBack} size="md">
            {t('actions.back')}
          </Button>
        )}
        <View style={styles.spacer} />
        <Button
          onPress={handleNext}
          disabled={isNextDisabled || loading}
          loading={loading}
          size="lg"
        >
          {step === 2 ? t('pet.slime.createButton') : t('actions.next')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  stepRow: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.base,
  },
  stepContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slimePreviewArea: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  slimePreviewAreaSmall: {
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  textArea: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  subtitle: {
    lineHeight: 22,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    flexWrap: 'wrap',
  },
  nameStepInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  inputArea: {
    width: '100%',
    paddingHorizontal: spacing.lg,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing['2xl'],
    paddingTop: spacing.base,
  },
  spacer: {
    flex: 1,
  },
});
