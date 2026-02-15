import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';

interface ChatInputProps {
  onSend: (text: string) => void;
  isSending?: boolean;
  placeholder?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const MAX_INPUT_HEIGHT = 120;

export function ChatInput({
  onSend,
  isSending = false,
  placeholder = 'Type a message...',
}: ChatInputProps) {
  const [text, setText] = useState('');
  const [inputHeight, setInputHeight] = useState(44);
  const inputRef = useRef<TextInput>(null);

  const sendScale = useSharedValue(1);
  const sendOpacity = useSharedValue(0.4);

  // Animate send button based on text
  const hasText = text.trim().length > 0;

  const sendAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
    opacity: sendOpacity.value,
  }));

  // Update send button state
  React.useEffect(() => {
    sendOpacity.value = withTiming(hasText ? 1 : 0.4, {
      duration: animationConfig.duration.fast,
    });
  }, [hasText, sendOpacity]);

  const handleSend = useCallback(() => {
    if (!hasText || isSending) return;

    sendScale.value = withSpring(0.85, animationConfig.spring.stiff);
    setTimeout(() => {
      sendScale.value = withSpring(1, animationConfig.spring.gentle);
    }, 100);

    onSend(text);
    setText('');
    setInputHeight(44);
  }, [text, hasText, isSending, onSend, sendScale]);

  const handleContentSizeChange = useCallback(
    (event: { nativeEvent: { contentSize: { height: number } } }) => {
      const newHeight = Math.min(
        Math.max(44, event.nativeEvent.contentSize.height),
        MAX_INPUT_HEIGHT,
      );
      setInputHeight(newHeight);
    },
    [],
  );

  return (
    <View style={styles.container}>
      <View style={styles.inputWrapper}>
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            { height: Math.max(44, inputHeight) },
          ]}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.neutral.gray400}
          selectionColor={colors.accent.gold}
          cursorColor={colors.accent.gold}
          multiline
          maxLength={2000}
          onContentSizeChange={handleContentSizeChange}
          returnKeyType="default"
          blurOnSubmit={false}
          accessibilityLabel="Message input"
          accessibilityHint="Type your message here"
        />
      </View>

      <AnimatedPressable
        onPress={handleSend}
        disabled={!hasText || isSending}
        style={[styles.sendButton, sendAnimatedStyle]}
        accessibilityRole="button"
        accessibilityLabel="Send message"
        accessibilityState={{ disabled: !hasText || isSending }}
      >
        <View style={styles.sendIcon}>
          {/* Arrow-up send icon using simple shapes */}
          <View style={styles.sendArrow} />
          <View style={styles.sendArrowHead} />
        </View>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary.navy,
    borderTopWidth: borders.width.thin,
    borderTopColor: `${colors.neutral.gray600}60`,
    gap: spacing.sm,
  },
  inputWrapper: {
    flex: 1,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    borderWidth: borders.width.thin,
    borderColor: `${colors.neutral.gray600}80`,
    overflow: 'hidden',
  },
  input: {
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    paddingHorizontal: spacing.base,
    paddingTop: Platform.OS === 'ios' ? spacing.md : spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.md : spacing.sm,
    maxHeight: MAX_INPUT_HEIGHT,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  sendIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendArrow: {
    width: 2.5,
    height: 12,
    backgroundColor: colors.primary.navy,
    borderRadius: 1,
    position: 'absolute',
  },
  sendArrowHead: {
    width: 10,
    height: 10,
    borderTopWidth: 2.5,
    borderRightWidth: 2.5,
    borderColor: colors.primary.navy,
    transform: [{ rotate: '-45deg' }],
    position: 'absolute',
    top: 2,
  },
});
