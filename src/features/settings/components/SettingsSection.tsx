import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Text } from '@components/ui/Text';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';

interface SettingsSectionProps {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
}

/**
 * Groups related settings rows into a titled card section.
 * Uses the dark navy card style consistent with the app theme.
 */
export function SettingsSection({
  title,
  children,
  style,
}: SettingsSectionProps) {
  return (
    <View style={[styles.container, style]}>
      {title ? (
        <Text
          variant="overline"
          color={colors.neutral.gray300}
          style={styles.title}
        >
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  title: {
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  card: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    overflow: 'hidden',
  },
});
