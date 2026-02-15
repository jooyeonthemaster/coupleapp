import React, { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@components/ui/Text';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { lightImpact } from '@lib/utils/haptics';
import { useTranslation } from 'react-i18next';

interface QuickActionItem {
  id: string;
  icon: string;
  label: string;
  color: string;
  bgColor: string;
  route: string;
}

const ACTIONS: QuickActionItem[] = [
  {
    id: 'chat',
    icon: '\uD83D\uDCAC',
    label: 'Chat',
    color: colors.accent.jade,
    bgColor: colors.accent.jade + '18',
    route: '/(main)/(tabs)/chat',
  },
  {
    id: 'diary',
    icon: '\uD83D\uDCD6',
    label: 'Diary',
    color: colors.accent.rose,
    bgColor: colors.accent.rose + '18',
    route: '/(main)/(tabs)/records',
  },
  {
    id: 'mystic',
    icon: '\uD83D\uDD2E',
    label: 'Mystic',
    color: colors.accent.gold,
    bgColor: colors.accent.gold + '18',
    route: '/(main)/(tabs)/mystic',
  },
  {
    id: 'question',
    icon: '\u2753',
    label: 'Daily Q',
    color: colors.semantic.info,
    bgColor: colors.semantic.info + '18',
    route: '/(main)/(tabs)/chat',
  },
];

function ActionButton({ item }: { item: QuickActionItem }) {
  const handlePress = useCallback(() => {
    lightImpact();
    router.push(item.route as never);
  }, [item.route]);

  return (
    <PressableScale
      onPress={handlePress}
      style={styles.actionButton}
      activeScale={0.92}
      accessibilityRole="button"
      accessibilityLabel={`Navigate to ${item.label}`}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: item.bgColor,
            borderColor: item.color + '30',
          },
        ]}
      >
        <Text style={styles.icon}>{item.icon}</Text>
      </View>
      <Text
        variant="bodySmall"
        weight="medium"
        color={colors.neutral.gray200}
        style={styles.label}
      >
        {item.label}
      </Text>
    </PressableScale>
  );
}

export function QuickActions() {
  const { t } = useTranslation();

  const localizedActions = ACTIONS.map((item) => {
    const labelMap: Record<string, string> = {
      chat: t('tabs.chat'),
      diary: t('records.diary'),
      mystic: t('tabs.mystic'),
      question: t('home.dailyQ'),
    };
    return { ...item, label: labelMap[item.id] ?? item.label };
  });

  return (
    <View style={styles.container}>
      <Text variant="label" color={colors.neutral.gray300} style={styles.sectionTitle}>
        {t('home.quickActions')}
      </Text>
      <View style={styles.grid}>
        {localizedActions.map((item) => (
          <ActionButton key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  sectionTitle: {
    paddingHorizontal: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
    minWidth: '44%',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.neutral.gray600 + '60',
    ...shadows.sm,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  icon: {
    fontSize: 24,
  },
  label: {
    textAlign: 'center',
  },
});
