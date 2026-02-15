import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ViewStyle,
} from 'react-native';

interface KeyboardAvoidProps {
  children: React.ReactNode;
  /** Extra offset to add above keyboard. */
  keyboardVerticalOffset?: number;
  style?: ViewStyle;
}

export function KeyboardAvoid({
  children,
  keyboardVerticalOffset = 0,
  style,
}: KeyboardAvoidProps) {
  return (
    <KeyboardAvoidingView
      style={[styles.container, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
