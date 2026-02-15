import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '@theme/spacing';

interface ContainerProps {
  children: React.ReactNode;
  /** Horizontal padding. Defaults to 'base' (16). */
  paddingH?: keyof typeof spacing;
  /** Vertical padding. Defaults to none. */
  paddingV?: keyof typeof spacing;
  /** Max width constraint. Useful for tablet/web. */
  maxWidth?: number;
  /** Center the container horizontally. */
  centered?: boolean;
  /** Stretch to fill available space. */
  flex?: boolean;
  style?: ViewStyle;
}

export function Container({
  children,
  paddingH = 'base',
  paddingV,
  maxWidth = 480,
  centered = true,
  flex = false,
  style,
}: ContainerProps) {
  return (
    <View
      style={[
        styles.base,
        {
          paddingHorizontal: spacing[paddingH],
          ...(paddingV ? { paddingVertical: spacing[paddingV] } : {}),
          maxWidth,
        },
        centered && styles.centered,
        flex && styles.flex,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
  },
  centered: {
    alignSelf: 'center',
  },
  flex: {
    flex: 1,
  },
});
