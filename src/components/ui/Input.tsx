import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  StyleSheet,
  Pressable,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';
import { Text } from './Text';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  disabled = false,
  onFocus,
  onBlur,
  ...inputProps
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const focusAnim = useSharedValue(0);

  const handleFocus = useCallback(
    (e: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
      setIsFocused(true);
      focusAnim.value = withTiming(1, { duration: animationConfig.duration.fast });
      onFocus?.(e);
    },
    [focusAnim, onFocus],
  );

  const handleBlur = useCallback(
    (e: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
      setIsFocused(false);
      focusAnim.value = withTiming(0, { duration: animationConfig.duration.fast });
      onBlur?.(e);
    },
    [focusAnim, onBlur],
  );

  const borderAnimatedStyle = useAnimatedStyle(() => {
    const borderColor = error
      ? colors.semantic.error
      : interpolateColor(
          focusAnim.value,
          [0, 1],
          [colors.neutral.gray600, colors.accent.gold],
        );
    return { borderColor };
  });

  const handleContainerPress = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <Text
          variant="label"
          color={
            error
              ? colors.semantic.error
              : isFocused
                ? colors.accent.gold
                : colors.neutral.gray300
          }
          style={styles.label}
        >
          {label}
        </Text>
      )}

      <Pressable onPress={handleContainerPress} disabled={disabled}>
        <AnimatedView
          style={[
            styles.inputContainer,
            borderAnimatedStyle,
            disabled && styles.disabled,
          ]}
        >
          {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}

          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              leftIcon ? styles.inputWithLeftIcon : undefined,
              rightIcon ? styles.inputWithRightIcon : undefined,
            ]}
            placeholderTextColor={colors.neutral.gray400}
            selectionColor={colors.accent.gold}
            cursorColor={colors.accent.gold}
            editable={!disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            {...inputProps}
          />

          {rightIcon && (
            <Pressable
              onPress={onRightIconPress}
              style={styles.iconRight}
              hitSlop={8}
              accessibilityRole="button"
            >
              {rightIcon}
            </Pressable>
          )}
        </AnimatedView>
      </Pressable>

      {(error || hint) && (
        <Text
          variant="caption"
          color={error ? colors.semantic.error : colors.neutral.gray400}
          style={styles.helperText}
        >
          {error || hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    borderRadius: borders.radius.md,
    minHeight: 52,
  },
  input: {
    flex: 1,
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    height: '100%',
  },
  inputWithLeftIcon: {
    paddingLeft: spacing.xs,
  },
  inputWithRightIcon: {
    paddingRight: spacing.xs,
  },
  iconLeft: {
    paddingLeft: spacing.md,
  },
  iconRight: {
    paddingRight: spacing.md,
  },
  helperText: {
    marginTop: spacing.xs,
    paddingLeft: spacing.xs,
  },
  disabled: {
    opacity: 0.5,
  },
});
