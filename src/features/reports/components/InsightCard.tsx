import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from '@components/ui/Text';

interface InsightCardProps {
  title: string;
  description: string;
  suggestion?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function InsightCard({
  title,
  description,
  suggestion,
  icon = 'bulb-outline',
}: InsightCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Ionicons name={icon} size={18} color={colors.accent.gold} />
        </View>
        <Text variant="body" weight="semiBold" color={colors.accent.gold} style={styles.title}>
          {title}
        </Text>
      </View>
      <Text
        variant="bodySmall"
        color={colors.neutral.gray200}
        style={styles.description}
      >
        {description}
      </Text>
      {suggestion && (
        <View style={styles.suggestionBox}>
          <Ionicons
            name="arrow-forward-circle-outline"
            size={14}
            color={colors.accent.jade}
          />
          <Text
            variant="caption"
            weight="medium"
            color={colors.accent.jade}
            style={styles.suggestionText}
          >
            {suggestion}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent.gold,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${colors.accent.gold}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
  description: {
    lineHeight: 21,
  },
  suggestionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: `${colors.accent.jade}10`,
    padding: spacing.sm,
    borderRadius: borders.radius.md,
    marginTop: 2,
  },
  suggestionText: {
    flex: 1,
    lineHeight: 18,
  },
});
