import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from '@components/ui/Text';

interface MoodChartProps {
  /** Array of mood values (0-100) for each day */
  data: number[];
  /** Labels for each bar (e.g., day abbreviations) */
  labels: string[];
  /** Maximum height of bars in pixels */
  maxHeight?: number;
}

const moodColors = [
  colors.semantic.error,     // 0-20: Low
  colors.semantic.warning,   // 20-40: Below average
  colors.accent.gold,        // 40-60: Neutral
  colors.accent.jade,        // 60-80: Good
  colors.semantic.success,   // 80-100: Excellent
];

function getMoodColor(value: number): string {
  if (value <= 20) return moodColors[0];
  if (value <= 40) return moodColors[1];
  if (value <= 60) return moodColors[2];
  if (value <= 80) return moodColors[3];
  return moodColors[4];
}

function Bar({
  value,
  label,
  maxHeight,
  index,
}: {
  value: number;
  label: string;
  maxHeight: number;
  index: number;
}) {
  const height = useSharedValue(0);
  const targetHeight = Math.max((value / 100) * maxHeight, 4);
  const barColor = getMoodColor(value);

  useEffect(() => {
    height.value = withDelay(
      index * 100,
      withSpring(targetHeight, { damping: 15, stiffness: 120 }),
    );
  }, [height, targetHeight, index]);

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <View style={barStyles.container}>
      <View style={barStyles.barWrapper}>
        <Animated.View
          style={[
            barStyles.bar,
            { backgroundColor: barColor },
            animStyle,
          ]}
        />
      </View>
      <Text variant="caption" color={colors.neutral.gray400}>
        {label}
      </Text>
    </View>
  );
}

export function MoodChart({
  data,
  labels,
  maxHeight = 120,
}: MoodChartProps) {
  return (
    <View style={styles.container}>
      <Text variant="label" color={colors.neutral.gray300} style={styles.title}>
        MOOD TREND
      </Text>

      <View style={styles.chartArea}>
        {/* Grid lines */}
        <View style={styles.gridLines}>
          {[0, 25, 50, 75, 100].map((level) => (
            <View
              key={level}
              style={[
                styles.gridLine,
                { bottom: (level / 100) * maxHeight },
              ]}
            />
          ))}
        </View>

        {/* Bars */}
        <View style={[styles.barsContainer, { height: maxHeight }]}>
          {data.map((value, index) => (
            <Bar
              key={`${labels[index]}-${index}`}
              value={value}
              label={labels[index] ?? ''}
              maxHeight={maxHeight}
              index={index}
            />
          ))}
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {[
          { label: 'Low', color: moodColors[0] },
          { label: 'Average', color: moodColors[2] },
          { label: 'Great', color: moodColors[4] },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: item.color }]}
            />
            <Text variant="caption" color={colors.neutral.gray400}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.md,
  },
  title: {
    marginBottom: spacing.xs,
  },
  chartArea: {
    position: 'relative',
  },
  gridLines: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: colors.neutral.gray600,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

const barStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  barWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: 20,
    borderRadius: borders.radius.sm,
    minHeight: 4,
  },
});
