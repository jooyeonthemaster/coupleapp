import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Card } from '@components/ui/Card';
import { Text } from '@components/ui/Text';
import { Badge } from '@components/ui/Badge';
import type { Conflict } from '@lib/types/communication';

interface ConflictCardProps {
  conflict: Conflict;
  currentUserId: string;
  onPress: () => void;
}

const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  chores: 'home-outline',
  communication: 'chatbubbles-outline',
  time: 'time-outline',
  money: 'wallet-outline',
  jealousy: 'heart-dislike-outline',
  family: 'people-outline',
  future: 'telescope-outline',
  lifestyle: 'cafe-outline',
  other: 'ellipsis-horizontal-circle-outline',
};

const statusConfig: Record<
  Conflict['status'],
  { label: string; variant: 'default' | 'success' | 'warning' | 'error' }
> = {
  open: { label: 'In Progress', variant: 'warning' },
  deliberating: { label: 'Judging', variant: 'default' },
  resolved: { label: 'Resolved', variant: 'success' },
  retrial: { label: 'Retrial', variant: 'error' },
};

function getOutcomeText(
  conflict: Conflict,
  currentUserId: string,
): string | null {
  if (conflict.status !== 'resolved' || !conflict.verdict_winner_id) {
    return null;
  }
  if (conflict.verdict_winner_id === 'both') return 'Both right';
  if (conflict.verdict_winner_id === 'neither') return 'Neither right';
  if (conflict.verdict_winner_id === currentUserId) return 'You won';
  return 'Partner won';
}

function getOutcomeColor(outcome: string | null): string {
  if (!outcome) return colors.neutral.gray400;
  if (outcome === 'You won') return colors.accent.jade;
  if (outcome === 'Partner won') return colors.accent.rose;
  return colors.accent.gold;
}

export function ConflictCard({
  conflict,
  currentUserId,
  onPress,
}: ConflictCardProps) {
  const status = statusConfig[conflict.status];
  const outcome = getOutcomeText(conflict, currentUserId);
  const outcomeColor = getOutcomeColor(outcome);
  const dateStr = new Date(conflict.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <Card variant="elevated" onPress={onPress} padding="base">
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons
            name={categoryIcons.other}
            size={20}
            color={colors.accent.gold}
          />
        </View>
        <View style={styles.headerText}>
          <Text variant="body" weight="semiBold" numberOfLines={1}>
            {conflict.title}
          </Text>
          <Text variant="caption" color={colors.neutral.gray400}>
            {dateStr}
          </Text>
        </View>
        <Badge variant={status.variant} size="sm">
          {status.label}
        </Badge>
      </View>

      {outcome && (
        <View style={styles.outcomeRow}>
          <Ionicons
            name={
              outcome === 'You won'
                ? 'trophy-outline'
                : outcome === 'Partner won'
                  ? 'ribbon-outline'
                  : 'scale-outline'
            }
            size={14}
            color={outcomeColor}
          />
          <Text variant="caption" weight="semiBold" color={outcomeColor}>
            {outcome}
          </Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: borders.radius.md,
    backgroundColor: `${colors.accent.gold}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  outcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 0.5,
    borderTopColor: colors.neutral.gray600,
  },
});
