import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from './Text';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  children: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  style?: ViewStyle;
}

const variantConfig: Record<BadgeVariant, { bg: string; text: string; dotColor: string }> = {
  default: {
    bg: `${colors.accent.gold}20`,
    text: colors.accent.gold,
    dotColor: colors.accent.gold,
  },
  success: {
    bg: `${colors.semantic.success}20`,
    text: colors.semantic.success,
    dotColor: colors.semantic.success,
  },
  warning: {
    bg: `${colors.semantic.warning}20`,
    text: colors.semantic.warning,
    dotColor: colors.semantic.warning,
  },
  error: {
    bg: `${colors.semantic.error}20`,
    text: colors.semantic.error,
    dotColor: colors.semantic.error,
  },
};

const sizeConfig: Record<BadgeSize, { paddingH: number; paddingV: number; dotSize: number }> = {
  sm: { paddingH: spacing.sm, paddingV: 2, dotSize: 6 },
  md: { paddingH: spacing.md, paddingV: spacing.xs, dotSize: 8 },
};

export function Badge({
  children,
  variant = 'default',
  size = 'sm',
  dot = false,
  style,
}: BadgeProps) {
  const config = variantConfig[variant];
  const sizes = sizeConfig[size];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: config.bg,
          paddingHorizontal: sizes.paddingH,
          paddingVertical: sizes.paddingV,
          borderRadius: borders.radius.full,
        },
        style,
      ]}
      accessibilityRole="text"
    >
      {dot && (
        <View
          style={[
            styles.dot,
            {
              width: sizes.dotSize,
              height: sizes.dotSize,
              borderRadius: sizes.dotSize / 2,
              backgroundColor: config.dotColor,
            },
          ]}
        />
      )}
      <Text
        variant={size === 'sm' ? 'caption' : 'bodySmall'}
        weight="semiBold"
        color={config.text}
      >
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
  },
  dot: {},
});
