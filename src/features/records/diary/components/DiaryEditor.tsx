import React, { useState, useCallback } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { typography } from '@theme/typography';
import { Text } from '@components/ui';

interface DiaryEditorProps {
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
}

export function DiaryEditor({
  value,
  onChange,
  placeholder = 'Write about your day together...',
  maxLength = 5000,
}: DiaryEditorProps) {
  const [isFocused, setIsFocused] = useState(false);
  const charCount = value.length;
  const isNearLimit = charCount > maxLength * 0.9;

  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);

  return (
    <View style={styles.container}>
      <Text variant="label" color={colors.neutral.gray300} style={styles.label}>
        CONTENT
      </Text>
      <View
        style={[
          styles.editorWrapper,
          isFocused && styles.editorFocused,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.neutral.gray500}
          multiline
          textAlignVertical="top"
          maxLength={maxLength}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={styles.textInput}
          accessibilityLabel="Diary content"
          accessibilityHint="Write your diary entry"
        />
      </View>
      <View style={styles.footer}>
        <View style={styles.toolbar}>
          <Text variant="caption" color={colors.neutral.gray500}>
            Markdown formatting supported
          </Text>
        </View>
        <Text
          variant="caption"
          color={isNearLimit ? colors.semantic.warning : colors.neutral.gray500}
        >
          {charCount.toLocaleString()} / {maxLength.toLocaleString()}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    marginBottom: spacing.xs,
  },
  editorWrapper: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.md,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    minHeight: 200,
  },
  editorFocused: {
    borderColor: colors.accent.gold,
  },
  textInput: {
    flex: 1,
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    lineHeight: typography.size.base * typography.lineHeight.relaxed,
    padding: spacing.base,
    minHeight: 200,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
