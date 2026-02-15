import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Text } from '@components/ui/Text';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { PressableScale } from '@components/animated/PressableScale';
import { FadeIn } from '@components/animated/FadeIn';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';
import { selectionFeedback } from '@lib/utils/haptics';

interface PetOption {
  id: string;
  species: string;
  emoji: string;
  name: string;
  description: string;
  color: string;
}

const PET_OPTIONS: PetOption[] = [
  {
    id: 'penguin',
    species: 'penguin',
    emoji: '\uD83D\uDC27',
    name: 'Penguin',
    description: 'Loyal and devoted, waddling with love',
    color: colors.semantic.info,
  },
  {
    id: 'cat',
    species: 'cat',
    emoji: '\uD83D\uDC31',
    name: 'Cat',
    description: 'Mysterious charm with endless affection',
    color: colors.accent.rose,
  },
  {
    id: 'bunny',
    species: 'bunny',
    emoji: '\uD83D\uDC30',
    name: 'Bunny',
    description: 'Gentle spirit, always hopping with joy',
    color: colors.accent.roseLight,
  },
  {
    id: 'fox',
    species: 'fox',
    emoji: '\uD83E\uDD8A',
    name: 'Fox',
    description: 'Clever and playful, a cunning companion',
    color: colors.accent.gold,
  },
  {
    id: 'dragon',
    species: 'dragon',
    emoji: '\uD83D\uDC09',
    name: 'Dragon',
    description: 'Fierce protector with a fiery heart',
    color: colors.accent.jade,
  },
];

interface PetSelectorProps {
  onSelect: (species: string, name: string) => void;
  loading?: boolean;
}

function PetOptionCard({
  option,
  isSelected,
  onPress,
}: {
  option: PetOption;
  isSelected: boolean;
  onPress: () => void;
}) {
  const glowOpacity = useSharedValue(isSelected ? 1 : 0);
  const cardScale = useSharedValue(isSelected ? 1.02 : 1);

  React.useEffect(() => {
    glowOpacity.value = withTiming(isSelected ? 1 : 0, { duration: 300 });
    cardScale.value = withSpring(
      isSelected ? 1.02 : 1,
      animationConfig.spring.gentle,
    );
  }, [isSelected, glowOpacity, cardScale]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  return (
    <PressableScale
      onPress={onPress}
      activeScale={0.95}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={`${option.name}: ${option.description}`}
    >
      <Animated.View style={[styles.optionWrapper, scaleStyle]}>
        {/* Glow border */}
        <Animated.View
          style={[
            styles.glowBorder,
            { borderColor: option.color },
            glowStyle,
          ]}
        />

        <View
          style={[
            styles.optionCard,
            isSelected && {
              borderColor: option.color + '60',
              backgroundColor: colors.primary.navyLight,
            },
          ]}
        >
          <View
            style={[
              styles.emojiCircle,
              { backgroundColor: option.color + '18' },
            ]}
          >
            <Text style={styles.optionEmoji}>{option.emoji}</Text>
          </View>
          <Text
            variant="body"
            weight="semiBold"
            color={isSelected ? option.color : colors.neutral.cream}
          >
            {option.name}
          </Text>
          <Text
            variant="caption"
            color={colors.neutral.gray300}
            align="center"
            numberOfLines={2}
          >
            {option.description}
          </Text>

          {isSelected && (
            <View style={[styles.selectedDot, { backgroundColor: option.color }]} />
          )}
        </View>
      </Animated.View>
    </PressableScale>
  );
}

export function PetSelector({ onSelect, loading = false }: PetSelectorProps) {
  const [selectedSpecies, setSelectedSpecies] = useState<string | null>(null);
  const [petName, setPetName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);

  const selectedOption = PET_OPTIONS.find((o) => o.id === selectedSpecies);

  const handleSelect = useCallback((species: string) => {
    selectionFeedback();
    setSelectedSpecies(species);
    setShowNameInput(true);
  }, []);

  const handleConfirm = useCallback(() => {
    if (selectedSpecies && petName.trim()) {
      onSelect(selectedSpecies, petName.trim());
    }
  }, [selectedSpecies, petName, onSelect]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="h2" color={colors.neutral.cream} align="center">
          Choose Your Pet
        </Text>
        <Text
          variant="body"
          color={colors.neutral.gray300}
          align="center"
        >
          Your companion will grow alongside your love
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.optionsList}
        snapToInterval={140}
        decelerationRate="fast"
      >
        {PET_OPTIONS.map((option) => (
          <PetOptionCard
            key={option.id}
            option={option}
            isSelected={selectedSpecies === option.id}
            onPress={() => handleSelect(option.id)}
          />
        ))}
      </ScrollView>

      {showNameInput && selectedOption && (
        <FadeIn delay={100}>
          <View style={styles.nameSection}>
            <Text variant="body" color={colors.neutral.gray200} align="center">
              Name your {selectedOption.name}
            </Text>
            <Input
              placeholder="Enter a name..."
              value={petName}
              onChangeText={setPetName}
              maxLength={20}
              autoFocus
            />
            <Button
              onPress={handleConfirm}
              disabled={!petName.trim() || loading}
              loading={loading}
              fullWidth
            >
              Start Together
            </Button>
          </View>
        </FadeIn>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing['2xl'],
  },
  header: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  optionsList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  optionWrapper: {
    position: 'relative',
    width: 128,
  },
  glowBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderRadius: borders.radius.xl,
    ...shadows.glow,
  },
  optionCard: {
    width: 128,
    alignItems: 'center',
    padding: spacing.base,
    gap: spacing.sm,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    borderWidth: 1,
    borderColor: colors.neutral.gray600 + '40',
  },
  emojiCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionEmoji: {
    fontSize: 32,
  },
  selectedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: spacing.xs,
  },
  nameSection: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
});
