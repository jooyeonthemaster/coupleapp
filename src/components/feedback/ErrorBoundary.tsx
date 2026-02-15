import React, { Component, ErrorInfo } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';

// Note: We import Text from react-native directly here because class
// components cannot use the custom <Text> (it relies on hooks internally
// in some theme variants). For the fallback UI this keeps things simple.
import { Text } from 'react-native';

interface ErrorBoundaryProps {
  /** Content to render when no error is present. */
  children: React.ReactNode;
  /** Optional custom fallback UI to render on error. */
  fallback?: React.ReactNode;
  /** Called when an error is caught. Useful for external logging. */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  /** Resets the error state so children re-render. */
  resetError = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View
          style={styles.container}
          accessibilityRole="alert"
          accessibilityLabel="An error occurred"
        >
          <Text style={styles.emoji}>!</Text>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>
            {this.state.error?.message ?? 'An unexpected error occurred.'}
          </Text>
          <Pressable
            onPress={this.resetError}
            style={styles.button}
            accessibilityRole="button"
            accessibilityLabel="Try again"
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary.navy,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing['2xl'],
  },
  emoji: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.semantic.error,
    marginBottom: spacing.lg,
    width: 72,
    height: 72,
    lineHeight: 72,
    textAlign: 'center',
    borderWidth: 3,
    borderColor: colors.semantic.error,
    borderRadius: borders.radius.full,
    overflow: 'hidden',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.neutral.cream,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: colors.neutral.gray300,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing['2xl'],
    maxWidth: 280,
  },
  button: {
    backgroundColor: colors.accent.gold,
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing.md,
    borderRadius: borders.radius.lg,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary.navy,
  },
});
