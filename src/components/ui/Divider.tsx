import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { Text } from './Text';

type DividerOrientation = 'horizontal' | 'vertical';

interface DividerProps {
  /** Line color. Defaults to neutral.gray600. */
  color?: string;
  /** Line thickness in pixels. Defaults to 1. */
  thickness?: number;
  /** Vertical spacing around a horizontal divider, or horizontal spacing around a vertical one. */
  spacing?: number;
  /** Orientation of the divider. */
  orientation?: DividerOrientation;
  /** Optional label rendered in the center, breaking the line. */
  label?: string;
  /** Additional style on the outer wrapper. */
  style?: ViewStyle;
}

export function Divider({
  color = colors.neutral.gray600,
  thickness = 1,
  spacing: dividerSpacing = spacing.md,
  orientation = 'horizontal',
  label,
  style,
}: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <View
        style={[
          styles.vertical,
          {
            width: thickness,
            backgroundColor: color,
            marginHorizontal: dividerSpacing,
          },
          style,
        ]}
        accessible={false}
      />
    );
  }

  if (label) {
    return (
      <View
        style={[
          styles.labelContainer,
          { marginVertical: dividerSpacing },
          style,
        ]}
        accessible={false}
      >
        <View style={[styles.line, { height: thickness, backgroundColor: color }]} />
        <Text
          variant="caption"
          color={colors.neutral.gray400}
          style={styles.labelText}
        >
          {label}
        </Text>
        <View style={[styles.line, { height: thickness, backgroundColor: color }]} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.horizontal,
        {
          height: thickness,
          backgroundColor: color,
          marginVertical: dividerSpacing,
        },
        style,
      ]}
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  horizontal: {
    alignSelf: 'stretch',
  },
  vertical: {
    alignSelf: 'stretch',
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  line: {
    flex: 1,
  },
  labelText: {
    paddingHorizontal: spacing.md,
  },
});
