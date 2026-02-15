import React, { useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { typography } from '@theme/typography';
import { animationConfig } from '@theme/animations';
import { Text } from '@components/ui';

export interface MoodOption {
  key: string;
  emoji: string;
  label: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { key: 'happy', emoji: '\u{1F60A}', label: 'Happy' },
  { key: 'loved', emoji: '\u{1F970}', label: 'Loved' },
  { key: 'excited', emoji: '\u{1F929}', label: 'Excited' },
  { key: 'grateful', emoji: '\u{1F64F}', label: 'Grateful' },
  { key: 'calm', emoji: '\u{1F60C}', label: 'Calm' },
  { key: 'sad', emoji: '\u{1F622}', label: 'Sad' },
  { key: 'angry', emoji: '\u{1F621}', label: 'Angry' },
  { key: 'anxious', emoji: '\u{1F630}', label: 'Anxious' },
  { key: 'tired', emoji: '\u{1F634}', label: 'Tired' },
  { key: 'neutral', emoji: '\u{1F610}', label: 'Neutral' },
];

interface MoodPickerProps {
  selected: string | null;
  onSelect: (mood: string) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function MoodItem({
  mood,
  isSelected,
  onPress,
}: {
  mood: MoodOption;
  isSelected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.9, animationConfig.spring.stiff);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(isSelected ? 1.1 : 1, animationConfig.spring.bouncy);
  }, [scale, isSelected]);

  React.useEffect(() => {
    scale.value = withSpring(isSelected ? 1.1 : 1, animationConfig.spring.gentle);
  }, [isSelected, scale]);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.moodItem,
        isSelected && styles.moodItemSelected,
        animatedStyle,
      ]}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={`${mood.label} mood`}
    >
      <Animated.Text style={styles.emoji}>{mood.emoji}</Animated.Text>
      <Text
        variant="caption"
        color={isSelected ? colors.accent.gold : colors.neutral.gray300}
        weight={isSelected ? 'semiBold' : 'regular'}
      >
        {mood.label}
      </Text>
    </AnimatedPressable>
  );
}

export function MoodPicker({ selected, onSelect }: MoodPickerProps) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel="Select mood">
      <Text variant="label" color={colors.neutral.gray300} style={styles.label}>
        MOOD
      </Text>
      <View style={styles.grid}>
        {MOOD_OPTIONS.map((mood) => (
          <MoodItem
            key={mood.key}
            mood={mood}
            isSelected={selected === mood.key}
            onPress={() => onSelect(mood.key)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  moodItem: {
    width: '18%',
    minWidth: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: borders.radius.lg,
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderColor: 'transparent',
    gap: spacing.xs,
  },
  moodItemSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}15`,
  },
  emoji: {
    fontSize: 28,
    textAlign: 'center',
  },
});
