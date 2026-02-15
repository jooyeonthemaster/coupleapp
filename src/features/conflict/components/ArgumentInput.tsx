import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';

const MAX_CHARS = 1000;

const emotions = [
  { key: 'frustrated', icon: 'sad-outline' as const, label: 'Frustrated' },
  { key: 'hurt', icon: 'heart-dislike-outline' as const, label: 'Hurt' },
  { key: 'confused', icon: 'help-circle-outline' as const, label: 'Confused' },
  { key: 'annoyed', icon: 'thunderstorm-outline' as const, label: 'Annoyed' },
  { key: 'disappointed', icon: 'rainy-outline' as const, label: 'Disappointed' },
  { key: 'calm', icon: 'leaf-outline' as const, label: 'Calm' },
] as const;

type EmotionKey = (typeof emotions)[number]['key'];

interface ArgumentInputProps {
  onSubmit: (text: string, emotion: string) => void;
  loading?: boolean;
  placeholder?: string;
}

export function ArgumentInput({
  onSubmit,
  loading = false,
  placeholder = 'Share your side of the story...',
}: ArgumentInputProps) {
  const [text, setText] = useState('');
  const [selectedEmotion, setSelectedEmotion] = useState<EmotionKey | null>(null);

  const charCount = text.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canSubmit = text.trim().length > 10 && !isOverLimit && !loading;

  const handleSubmit = useCallback(() => {
    if (canSubmit) {
      onSubmit(text.trim(), selectedEmotion ?? 'neutral');
    }
  }, [canSubmit, text, selectedEmotion, onSubmit]);

  return (
    <View style={styles.container}>
      <Text variant="label" color={colors.neutral.gray300} style={styles.label}>
        YOUR ARGUMENT
      </Text>

      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.textInput}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.neutral.gray500}
          multiline
          textAlignVertical="top"
          maxLength={MAX_CHARS + 50}
          editable={!loading}
          accessibilityLabel="Your argument"
          accessibilityHint="Describe your side of the disagreement"
        />
        <View style={styles.charCountRow}>
          <Text
            variant="caption"
            color={isOverLimit ? colors.semantic.error : colors.neutral.gray400}
          >
            {charCount}/{MAX_CHARS}
          </Text>
        </View>
      </View>

      <Text
        variant="label"
        color={colors.neutral.gray300}
        style={styles.emotionLabel}
      >
        HOW DO YOU FEEL?
      </Text>

      <View style={styles.emotionsRow}>
        {emotions.map((emotion) => (
          <EmotionChip
            key={emotion.key}
            icon={emotion.icon}
            label={emotion.label}
            selected={selectedEmotion === emotion.key}
            onPress={() =>
              setSelectedEmotion(
                selectedEmotion === emotion.key ? null : emotion.key,
              )
            }
          />
        ))}
      </View>

      <Button
        onPress={handleSubmit}
        disabled={!canSubmit}
        loading={loading}
        fullWidth
        size="lg"
        icon={
          <Ionicons
            name="send-outline"
            size={18}
            color={canSubmit ? colors.neutral.white : colors.neutral.gray400}
          />
        }
        iconPosition="right"
      >
        Submit Argument
      </Button>
    </View>
  );
}

function EmotionChip({
  icon,
  label,
  selected,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.92, animationConfig.spring.stiff);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, animationConfig.spring.gentle);
        }}
        style={[
          styles.emotionChip,
          selected && styles.emotionChipSelected,
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`Feeling ${label}`}
      >
        <Ionicons
          name={icon}
          size={18}
          color={selected ? colors.accent.gold : colors.neutral.gray400}
        />
        <Text
          variant="caption"
          weight={selected ? 'semiBold' : 'regular'}
          color={selected ? colors.accent.gold : colors.neutral.gray400}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.base,
  },
  label: {
    marginBottom: -spacing.sm,
  },
  inputWrapper: {
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    borderRadius: borders.radius.lg,
    overflow: 'hidden',
  },
  textInput: {
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    padding: spacing.base,
    minHeight: 160,
    lineHeight: typography.size.base * 1.6,
  },
  charCountRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  emotionLabel: {
    marginBottom: -spacing.sm,
    marginTop: spacing.xs,
  },
  emotionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  emotionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
  },
  emotionChipSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}15`,
  },
});
