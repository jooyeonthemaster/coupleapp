import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@components/ui';
import { FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';

interface ReadingSectionProps {
  title: string;
  content: string;
  icon?: string;
  delay?: number;
  variant?: 'default' | 'highlighted' | 'warning';
}

const VARIANT_STYLES = {
  default: {
    borderColor: colors.neutral.gray600,
    bgColor: 'transparent',
    titleColor: colors.accent.gold,
  },
  highlighted: {
    borderColor: colors.accent.goldDark,
    bgColor: 'rgba(212,165,116,0.06)',
    titleColor: colors.accent.gold,
  },
  warning: {
    borderColor: colors.semantic.warning,
    bgColor: 'rgba(232,184,76,0.06)',
    titleColor: colors.semantic.warning,
  },
};

export function ReadingSection({
  title,
  content,
  icon,
  delay = 0,
  variant = 'default',
}: ReadingSectionProps) {
  const variantStyle = VARIANT_STYLES[variant];

  return (
    <FadeIn delay={delay} style={styles.container}>
      <View
        style={[
          styles.card,
          {
            borderColor: variantStyle.borderColor,
            backgroundColor: variantStyle.bgColor,
          },
        ]}
      >
        <View style={styles.header}>
          {icon && <Text style={styles.icon}>{icon}</Text>}
          <Text
            variant="label"
            color={variantStyle.titleColor}
          >
            {title}
          </Text>
        </View>

        <Text
          variant="body"
          color={colors.neutral.creamDark}
          style={styles.content}
        >
          {content}
        </Text>
      </View>
    </FadeIn>
  );
}

interface ReadingSectionListProps {
  title: string;
  items: string[];
  icon?: string;
  delay?: number;
  itemColor?: string;
}

export function ReadingSectionList({
  title,
  items,
  icon,
  delay = 0,
  itemColor = colors.neutral.creamDark,
}: ReadingSectionListProps) {
  return (
    <FadeIn delay={delay} style={styles.container}>
      <View style={styles.card}>
        <View style={styles.header}>
          {icon && <Text style={styles.icon}>{icon}</Text>}
          <Text variant="label" color={colors.accent.gold}>
            {title}
          </Text>
        </View>

        {items.map((item, i) => (
          <View key={i} style={styles.listItem}>
            <Text variant="bodySmall" color={colors.accent.goldDark}>
              {'\u2022'}
            </Text>
            <Text variant="body" color={itemColor} style={styles.listText}>
              {item}
            </Text>
          </View>
        ))}
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  card: {
    borderLeftWidth: borders.width.thick,
    borderColor: colors.neutral.gray600,
    paddingLeft: spacing.base,
    paddingVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  icon: {
    fontSize: 18,
  },
  content: {
    lineHeight: 24,
  },
  listItem: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
    paddingRight: spacing.base,
  },
  listText: {
    flex: 1,
    lineHeight: 22,
  },
});
