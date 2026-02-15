import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  FadeIn as RFadeIn,
  FadeOut,
  SlideInLeft,
  SlideInRight,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday,
} from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { typography } from '@theme/typography';
import { Text } from '@components/ui';
import { PressableScale } from '@components/animated';
import type { CalendarEvent } from '@lib/types/records';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const EVENT_TYPE_COLORS: Record<string, string> = {
  anniversary: colors.accent.rose,
  birthday: colors.accent.gold,
  date: colors.accent.jade,
  holiday: colors.semantic.warning,
  default: colors.semantic.info,
};

interface CalendarViewProps {
  currentMonth: Date;
  selectedDate: Date | null;
  events: CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onNextMonth: () => void;
  onPrevMonth: () => void;
}

export function CalendarView({
  currentMonth,
  selectedDate,
  events,
  onSelectDate,
  onNextMonth,
  onPrevMonth,
}: CalendarViewProps) {
  const weeks = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);

    const rows: Date[][] = [];
    let day = calStart;
    let currentWeek: Date[] = [];

    while (day <= calEnd) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        rows.push(currentWeek);
        currentWeek = [];
      }
      day = addDays(day, 1);
    }

    return rows;
  }, [currentMonth]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((event) => {
      const dateKey = format(new Date(event.start_date), 'yyyy-MM-dd');
      const existing = map.get(dateKey) || [];
      existing.push(event);
      map.set(dateKey, existing);
    });
    return map;
  }, [events]);

  const getEventDotsForDate = useCallback(
    (date: Date): string[] => {
      const dateKey = format(date, 'yyyy-MM-dd');
      const dateEvents = eventsByDate.get(dateKey) || [];
      return dateEvents.slice(0, 3).map((e) => e.color || EVENT_TYPE_COLORS.default);
    },
    [eventsByDate],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <PressableScale
          onPress={onPrevMonth}
          style={styles.navButton}
          accessibilityLabel="Previous month"
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent.gold} />
        </PressableScale>

        <View style={styles.monthLabel}>
          <Text variant="h3" color={colors.neutral.cream} weight="bold">
            {format(currentMonth, 'MMMM yyyy')}
          </Text>
        </View>

        <PressableScale
          onPress={onNextMonth}
          style={styles.navButton}
          accessibilityLabel="Next month"
        >
          <Ionicons name="chevron-forward" size={22} color={colors.accent.gold} />
        </PressableScale>
      </View>

      <View style={styles.weekDayRow}>
        {DAY_NAMES.map((name) => (
          <View key={name} style={styles.weekDayCell}>
            <Text
              variant="caption"
              weight="semiBold"
              color={name === 'Sun' ? colors.accent.rose : colors.neutral.gray400}
            >
              {name}
            </Text>
          </View>
        ))}
      </View>

      <Animated.View entering={RFadeIn.duration(200)} key={format(currentMonth, 'yyyy-MM')}>
        {weeks.map((week, weekIdx) => (
          <View key={weekIdx} style={styles.weekRow}>
            {week.map((day) => {
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
              const isTodayDate = isToday(day);
              const dots = getEventDotsForDate(day);
              const isSunday = day.getDay() === 0;

              return (
                <Pressable
                  key={day.toISOString()}
                  onPress={() => onSelectDate(day)}
                  style={[
                    styles.dayCell,
                    isSelected && styles.dayCellSelected,
                    isTodayDate && !isSelected && styles.dayCellToday,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={format(day, 'EEEE, MMMM d')}
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    variant="body"
                    weight={isTodayDate || isSelected ? 'bold' : 'regular'}
                    color={
                      isSelected
                        ? colors.neutral.white
                        : !isCurrentMonth
                          ? colors.neutral.gray600
                          : isTodayDate
                            ? colors.accent.gold
                            : isSunday
                              ? colors.accent.roseDark
                              : colors.neutral.cream
                    }
                  >
                    {format(day, 'd')}
                  </Text>

                  <View style={styles.dotRow}>
                    {dots.map((color, idx) => (
                      <View
                        key={idx}
                        style={[styles.eventDot, { backgroundColor: color }]}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.base,
  },
  navButton: {
    padding: spacing.sm,
    borderRadius: borders.radius.full,
    backgroundColor: `${colors.accent.gold}10`,
  },
  monthLabel: {
    alignItems: 'center',
  },
  weekDayRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    minHeight: 48,
    borderRadius: borders.radius.md,
  },
  dayCellSelected: {
    backgroundColor: colors.accent.gold,
  },
  dayCellToday: {
    backgroundColor: `${colors.accent.gold}15`,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 2,
    height: 6,
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
