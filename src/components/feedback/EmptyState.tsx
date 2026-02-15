import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { Text } from '../ui/Text';
import { Button } from '../ui/Button';

interface EmptyStateProps {
  /** Icon element to display above the title. */
  icon?: React.ReactNode;
  /** Main title text. */
  title: string;
  /** Description text below the title. */
  description?: string;
  /** Action button label. Shows a button if provided. */
  actionLabel?: string;
  /** Action button handler. */
  onAction?: () => void;
  /** Visual variant for the action button. */
  actionVariant?: 'primary' | 'secondary' | 'ghost';
  style?: ViewStyle;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  style,
}: EmptyStateProps) {
  return (
    <View
      style={[styles.container, style]}
      accessibilityRole="text"
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}

      <Text
        variant="h3"
        color={colors.neutral.cream}
        align="center"
      >
        {title}
      </Text>

      {description && (
        <Text
          variant="body"
          color={colors.neutral.gray400}
          align="center"
          style={styles.description}
        >
          {description}
        </Text>
      )}

      {actionLabel && onAction && (
        <Button
          variant={actionVariant}
          onPress={onAction}
          style={styles.action}
        >
          {actionLabel}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing['3xl'],
  },
  iconContainer: {
    marginBottom: spacing.lg,
    opacity: 0.6,
  },
  description: {
    marginTop: spacing.sm,
    maxWidth: 280,
  },
  action: {
    marginTop: spacing.xl,
    alignSelf: 'center',
  },
});
