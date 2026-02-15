import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { animationConfig } from '@theme/animations';
import { selectionFeedback } from '@lib/utils/haptics';

const OTP_LENGTH = 6;

interface OTPInputProps {
  onComplete: (code: string) => void;
  error?: boolean;
  disabled?: boolean;
}

const AnimatedView = Animated.createAnimatedComponent(View);

function DigitBox({
  value,
  focused,
  error,
  index,
}: {
  value: string;
  focused: boolean;
  error: boolean;
  index: number;
}) {
  const scale = useSharedValue(1);
  const focusAnim = useSharedValue(0);

  useEffect(() => {
    focusAnim.value = withTiming(focused ? 1 : 0, {
      duration: animationConfig.duration.fast,
    });
  }, [focused, focusAnim]);

  useEffect(() => {
    if (value) {
      scale.value = withSequence(
        withTiming(1.1, { duration: 80 }),
        withSpring(1, animationConfig.spring.gentle),
      );
    }
  }, [value, scale]);

  const animatedStyle = useAnimatedStyle(() => {
    const borderColor = error
      ? colors.semantic.error
      : interpolateColor(
          focusAnim.value,
          [0, 1],
          [colors.neutral.gray600, colors.accent.gold],
        );

    return {
      borderColor,
      transform: [{ scale: scale.value }],
      backgroundColor: value
        ? `${colors.accent.gold}15`
        : colors.primary.navyMedium,
    };
  });

  return (
    <AnimatedView
      style={[styles.digitBox, animatedStyle]}
      accessibilityLabel={`Digit ${index + 1} ${value || 'empty'}`}
    >
      <Animated.Text style={[styles.digitText, error && styles.digitTextError]}>
        {value}
      </Animated.Text>
      {focused && !value && <View style={styles.cursor} />}
    </AnimatedView>
  );
}

export function OTPInput({
  onComplete,
  error = false,
  disabled = false,
}: OTPInputProps) {
  const [code, setCode] = useState<string[]>(new Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const inputRefs = useRef<(TextInput | null)[]>(new Array(OTP_LENGTH).fill(null));
  const hiddenInputRef = useRef<TextInput>(null);

  const handleChange = useCallback(
    (text: string) => {
      if (disabled) return;

      // Handle paste (multiple characters)
      const sanitized = text.replace(/[^0-9]/g, '');
      if (sanitized.length >= OTP_LENGTH) {
        const newCode = sanitized.slice(0, OTP_LENGTH).split('');
        setCode(newCode);
        setFocusedIndex(OTP_LENGTH - 1);
        selectionFeedback();
        onComplete(newCode.join(''));
        return;
      }

      if (sanitized.length === 0) return;

      const lastChar = sanitized[sanitized.length - 1];
      const newCode = [...code];
      newCode[focusedIndex] = lastChar;
      setCode(newCode);
      selectionFeedback();

      if (focusedIndex < OTP_LENGTH - 1) {
        setFocusedIndex(focusedIndex + 1);
      }

      const joined = newCode.join('');
      if (joined.length === OTP_LENGTH && !joined.includes('')) {
        onComplete(joined);
      }
    },
    [code, focusedIndex, onComplete, disabled],
  );

  const handleKeyPress = useCallback(
    (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
      if (e.nativeEvent.key === 'Backspace') {
        const newCode = [...code];
        if (code[focusedIndex]) {
          newCode[focusedIndex] = '';
          setCode(newCode);
        } else if (focusedIndex > 0) {
          newCode[focusedIndex - 1] = '';
          setCode(newCode);
          setFocusedIndex(focusedIndex - 1);
        }
      }
    },
    [code, focusedIndex],
  );

  const handlePress = useCallback(() => {
    hiddenInputRef.current?.focus();
  }, []);

  // Reset code on error
  useEffect(() => {
    if (error) {
      setCode(new Array(OTP_LENGTH).fill(''));
      setFocusedIndex(0);
      hiddenInputRef.current?.focus();
    }
  }, [error]);

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handlePress}
        style={styles.boxRow}
        accessibilityRole="none"
      >
        {code.map((digit, index) => (
          <DigitBox
            key={index}
            value={digit}
            focused={focusedIndex === index}
            error={error}
            index={index}
          />
        ))}
      </Pressable>

      <TextInput
        ref={hiddenInputRef}
        style={styles.hiddenInput}
        keyboardType="number-pad"
        maxLength={OTP_LENGTH}
        onChangeText={handleChange}
        onKeyPress={handleKeyPress}
        value=""
        autoFocus
        editable={!disabled}
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        accessibilityLabel="OTP input"
      />
    </View>
  );
}

const DIGIT_SIZE = 48;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  boxRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  digitBox: {
    width: DIGIT_SIZE,
    height: DIGIT_SIZE + 8,
    borderRadius: borders.radius.md,
    borderWidth: borders.width.thick,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    color: colors.neutral.cream,
    fontSize: typography.size.xl,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.bold,
  },
  digitTextError: {
    color: colors.semantic.error,
  },
  cursor: {
    width: 2,
    height: 24,
    backgroundColor: colors.accent.gold,
    borderRadius: 1,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
