import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@components/ui';
import { FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import type { Pillar, BaZiChart as BaZiChartType } from '../bazi/types';
import { STEM_NAMES, BRANCH_NAMES, BRANCH_ANIMALS, ELEMENT_COLORS, ELEMENT_EMOJI } from '../bazi/types';

interface BaZiChartProps {
  chart: BaZiChartType;
}

function PillarColumn({
  pillar,
  label,
  delay,
}: {
  pillar: Pillar | null;
  label: string;
  delay: number;
}) {
  if (!pillar) {
    return (
      <FadeIn delay={delay} style={styles.pillarColumn}>
        <Text variant="caption" color={colors.neutral.gray400} align="center">
          {label}
        </Text>
        <View style={[styles.pillarCard, styles.pillarCardEmpty]}>
          <Text variant="bodySmall" color={colors.neutral.gray500} align="center">
            Unknown
          </Text>
        </View>
      </FadeIn>
    );
  }

  const stemColor = ELEMENT_COLORS[pillar.stemElement];
  const branchColor = ELEMENT_COLORS[pillar.branchElement];

  return (
    <FadeIn delay={delay} style={styles.pillarColumn}>
      <Text variant="caption" color={colors.accent.goldLight} align="center">
        {label}
      </Text>

      {/* Stem cell */}
      <View style={[styles.stemCell, { borderColor: stemColor }]}>
        <Text
          variant="h3"
          color={stemColor}
          align="center"
          style={styles.chineseChar}
        >
          {pillar.stem}
        </Text>
        <Text variant="caption" color={colors.neutral.gray300} align="center">
          {STEM_NAMES[pillar.stem]}
        </Text>
        <Text variant="caption" color={stemColor} align="center">
          {ELEMENT_EMOJI[pillar.stemElement]} {pillar.stemElement}
        </Text>
      </View>

      {/* Branch cell */}
      <View style={[styles.branchCell, { borderColor: branchColor }]}>
        <Text
          variant="h3"
          color={branchColor}
          align="center"
          style={styles.chineseChar}
        >
          {pillar.branch}
        </Text>
        <Text variant="caption" color={colors.neutral.gray300} align="center">
          {BRANCH_NAMES[pillar.branch]}
        </Text>
        <Text variant="caption" color={branchColor} align="center">
          {BRANCH_ANIMALS[pillar.branch]}
        </Text>
      </View>

      {/* Yin/Yang indicator */}
      <View style={styles.yinYangBadge}>
        <Text variant="caption" color={colors.neutral.gray300} align="center">
          {pillar.yinYang === 'yang' ? '陽' : '陰'}
        </Text>
      </View>
    </FadeIn>
  );
}

export function BaZiChartDisplay({ chart }: BaZiChartProps) {
  return (
    <View style={styles.container}>
      <Text
        variant="label"
        color={colors.accent.gold}
        align="center"
        style={styles.title}
      >
        Four Pillars of Destiny
      </Text>

      <View style={styles.pillarsRow}>
        <PillarColumn pillar={chart.hourPillar} label="Hour" delay={300} />
        <PillarColumn pillar={chart.dayPillar} label="Day" delay={200} />
        <PillarColumn pillar={chart.monthPillar} label="Month" delay={100} />
        <PillarColumn pillar={chart.yearPillar} label="Year" delay={0} />
      </View>

      {/* Day Master highlight */}
      <View style={styles.dayMasterRow}>
        <Text variant="bodySmall" color={colors.neutral.gray300}>
          Day Master:{' '}
        </Text>
        <Text
          variant="body"
          weight="semiBold"
          color={ELEMENT_COLORS[chart.dayPillar.stemElement]}
        >
          {chart.dayPillar.stem} ({STEM_NAMES[chart.dayPillar.stem]}) -{' '}
          {chart.dayPillar.stemElement} {ELEMENT_EMOJI[chart.dayPillar.stemElement]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.lg,
  },
  title: {
    marginBottom: spacing.base,
  },
  pillarsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pillarColumn: {
    alignItems: 'center',
    width: 76,
    gap: spacing.xs,
  },
  stemCell: {
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderRadius: borders.radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    width: '100%',
    alignItems: 'center',
    ...shadows.md,
  },
  branchCell: {
    backgroundColor: colors.primary.navyMedium,
    borderWidth: borders.width.base,
    borderRadius: borders.radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    width: '100%',
    alignItems: 'center',
    ...shadows.md,
  },
  pillarCard: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.md,
    padding: spacing.sm,
    width: '100%',
    alignItems: 'center',
  },
  pillarCardEmpty: {
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
    borderStyle: 'dashed',
    flex: 1,
    justifyContent: 'center',
  },
  chineseChar: {
    fontSize: 28,
    lineHeight: 34,
  },
  yinYangBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: borders.radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  dayMasterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.base,
    paddingTop: spacing.sm,
    borderTopWidth: borders.width.thin,
    borderTopColor: colors.neutral.gray600,
  },
});
