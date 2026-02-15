import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from '@components/ui/Text';

interface ActivityHeatmapProps {
  /** Year and month, e.g., "2026-02" */
  month: string;
  /** Activity levels per day (1-indexed, day 1 = index 0). Values 0-4. */
  data: number[];
}

const intensityColors = [
  colors.neutral.gray700,       // 0: No activity
  `${colors.accent.jade}30`,    // 1: Low
  `${colors.accent.jade}60`,    // 2: Medium
  `${colors.accent.jade}90`,    // 3: High
  colors.accent.jade,            // 4: Very high
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  // 0 = Sunday, 1 = Monday, ...
  return new Date(year, month - 1, 1).getDay();
}

export function ActivityHeatmap({ month, data }: ActivityHeatmapProps) {
  const [yearStr, monthStr] = month.split('-');
  const year = parseInt(yearStr, 10);
  const monthNum = parseInt(monthStr, 10);
  const daysInMonth = getDaysInMonth(year, monthNum);
  const firstDay = getFirstDayOfWeek(year, monthNum);

  // Build 6-week grid (max possible rows)
  const weeks: (number | null)[][] = [];
  let currentDay = 1;
  let currentWeek: (number | null)[] = [];

  // Fill empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    currentWeek.push(null);
  }

  while (currentDay <= daysInMonth) {
    currentWeek.push(currentDay);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentDay++;
  }

  // Fill remaining cells in last week
  while (currentWeek.length > 0 && currentWeek.length < 7) {
    currentWeek.push(null);
  }
  if (currentWeek.length === 7) {
    weeks.push(currentWeek);
  }

  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <View style={styles.container}>
      <Text variant="label" color={colors.neutral.gray300} style={styles.title}>
        ACTIVITY HEATMAP
      </Text>

      {/* Day headers */}
      <View style={styles.headerRow}>
        {dayLabels.map((label, i) => (
          <View key={`header-${i}`} style={styles.cellWrapper}>
            <Text
              variant="caption"
              color={colors.neutral.gray500}
              align="center"
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar grid */}
      {weeks.map((week, weekIndex) => (
        <View key={`week-${weekIndex}`} style={styles.weekRow}>
          {week.map((day, dayIndex) => {
            if (day === null) {
              return (
                <View
                  key={`empty-${weekIndex}-${dayIndex}`}
                  style={styles.cellWrapper}
                >
                  <View style={styles.emptyCell} />
                </View>
              );
            }
            const intensity = Math.min(data[day - 1] ?? 0, 4);
            const isToday =
              new Date().getDate() === day &&
              new Date().getMonth() + 1 === monthNum &&
              new Date().getFullYear() === year;

            return (
              <View
                key={`day-${day}`}
                style={styles.cellWrapper}
                accessibilityLabel={`Day ${day}, activity level ${intensity}`}
              >
                <View
                  style={[
                    styles.cell,
                    { backgroundColor: intensityColors[intensity] },
                    isToday && styles.todayCell,
                  ]}
                >
                  <Text
                    variant="caption"
                    color={
                      intensity >= 3
                        ? colors.neutral.white
                        : colors.neutral.gray400
                    }
                    style={styles.dayText}
                  >
                    {day}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ))}

      {/* Legend */}
      <View style={styles.legend}>
        <Text variant="caption" color={colors.neutral.gray500}>
          Less
        </Text>
        {intensityColors.map((color, i) => (
          <View
            key={`legend-${i}`}
            style={[styles.legendSquare, { backgroundColor: color }]}
          />
        ))}
        <Text variant="caption" color={colors.neutral.gray500}>
          More
        </Text>
      </View>
    </View>
  );
}

const CELL_SIZE = 36;

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.xs,
  },
  title: {
    marginBottom: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  weekRow: {
    flexDirection: 'row',
  },
  cellWrapper: {
    flex: 1,
    aspectRatio: 1,
    padding: 2,
    maxHeight: CELL_SIZE + 4,
  },
  cell: {
    flex: 1,
    borderRadius: borders.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCell: {
    flex: 1,
  },
  todayCell: {
    borderWidth: borders.width.thick,
    borderColor: colors.accent.gold,
  },
  dayText: {
    fontSize: 10,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: spacing.sm,
  },
  legendSquare: {
    width: 14,
    height: 14,
    borderRadius: 3,
  },
});
