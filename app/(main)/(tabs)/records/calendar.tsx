import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  isSameDay,
} from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text } from '@components/ui';
import { Screen } from '@components/layout';
import { PressableScale, FadeIn } from '@components/animated';
import { EmptyState } from '@components/feedback';
import { CalendarView } from '@features/records/calendar/components/CalendarView';
import { DDayCounter } from '@features/records/calendar/components/DDayCounter';
import { EventForm } from '@features/records/calendar/components/EventForm';
import { useCoupleStore } from '@stores/coupleStore';
import { useAuthStore } from '@stores/authStore';
import { getCalendarEvents, createEvent } from '@services/api/recordsApi';
import type { CalendarEvent } from '@lib/types/records';

export default function CalendarScreen() {
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);
  const user = useAuthStore((s) => s.user);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const start = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
      const end = format(endOfMonth(currentMonth), 'yyyy-MM-dd');
      const { data } = await getCalendarEvents(couple.id, start, end);
      if (data) setEvents(data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [couple?.id, currentMonth]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const selectedDateEvents = useMemo(() => {
    if (!selectedDate) return [];
    return events.filter((e) =>
      isSameDay(new Date(e.start_date), selectedDate),
    );
  }, [events, selectedDate]);

  const ddayEvents = useMemo(() => {
    return events
      .filter((e) => e.repeat_type === 'yearly' || e.color === colors.accent.rose)
      .slice(0, 4);
  }, [events]);

  const handleNextMonth = useCallback(() => {
    setCurrentMonth((prev) => addMonths(prev, 1));
  }, []);

  const handlePrevMonth = useCallback(() => {
    setCurrentMonth((prev) => subMonths(prev, 1));
  }, []);

  const handleSaveEvent = useCallback(
    async (eventData: {
      title: string;
      description: string;
      start_date: string;
      all_day: boolean;
      color: string;
      repeat_type: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
    }) => {
      if (!couple?.id || !user?.id) return;
      setFormLoading(true);
      try {
        const { data, error } = await createEvent(couple.id, user.id, {
          title: eventData.title,
          description: eventData.description || null,
          start_date: eventData.start_date,
          all_day: eventData.all_day,
          color: eventData.color,
          repeat_type: eventData.repeat_type,
        });
        if (!error) {
          setShowForm(false);
          loadEvents();
        }
      } catch {
        // handled
      } finally {
        setFormLoading(false);
      }
    },
    [couple?.id, user?.id, loadEvents],
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <PressableScale
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.neutral.cream} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>
          Calendar
        </Text>
        <PressableScale
          onPress={() => setCurrentMonth(new Date())}
          style={styles.todayBtn}
          accessibilityLabel="Go to today"
        >
          <Text variant="bodySmall" color={colors.accent.gold} weight="semiBold">
            Today
          </Text>
        </PressableScale>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn delay={0}>
          <View style={styles.calendarSection}>
            <CalendarView
              currentMonth={currentMonth}
              selectedDate={selectedDate}
              events={events}
              onSelectDate={setSelectedDate}
              onNextMonth={handleNextMonth}
              onPrevMonth={handlePrevMonth}
            />
          </View>
        </FadeIn>

        {selectedDate && (
          <FadeIn delay={80} translateY={8}>
            <View style={styles.eventsSection}>
              <View style={styles.sectionHeader}>
                <Text variant="label" color={colors.neutral.gray300}>
                  {format(selectedDate, 'EEEE, MMM d')}
                </Text>
                <Text variant="caption" color={colors.neutral.gray500}>
                  {selectedDateEvents.length} event{selectedDateEvents.length !== 1 ? 's' : ''}
                </Text>
              </View>

              {selectedDateEvents.length === 0 ? (
                <View style={styles.noEvents}>
                  <Ionicons name="calendar-outline" size={24} color={colors.neutral.gray500} />
                  <Text variant="bodySmall" color={colors.neutral.gray500}>
                    No events on this date
                  </Text>
                </View>
              ) : (
                selectedDateEvents.map((event) => (
                  <View key={event.id} style={styles.eventItem}>
                    <View
                      style={[
                        styles.eventDot,
                        { backgroundColor: event.color || colors.accent.jade },
                      ]}
                    />
                    <View style={styles.eventContent}>
                      <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                        {event.title}
                      </Text>
                      {event.description && (
                        <Text variant="bodySmall" color={colors.neutral.gray400} numberOfLines={1}>
                          {event.description}
                        </Text>
                      )}
                      <Text variant="caption" color={colors.neutral.gray500}>
                        {event.all_day
                          ? 'All day'
                          : format(new Date(event.start_date), 'h:mm a')}
                        {event.repeat_type !== 'none' && ` (${event.repeat_type})`}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </FadeIn>
        )}

        {ddayEvents.length > 0 && (
          <FadeIn delay={160} translateY={8}>
            <View style={styles.ddaySection}>
              <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
                D-DAY COUNTERS
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.ddayScroll}
              >
                {ddayEvents.map((event) => (
                  <DDayCounter
                    key={event.id}
                    title={event.title}
                    date={event.start_date}
                    color={event.color || colors.accent.rose}
                  />
                ))}
              </ScrollView>
            </View>
          </FadeIn>
        )}
      </ScrollView>

      <PressableScale
        onPress={() => setShowForm(true)}
        style={styles.fab}
        accessibilityLabel="Add new event"
      >
        <Ionicons name="add" size={28} color={colors.neutral.white} />
      </PressableScale>

      <EventForm
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleSaveEvent}
        initialDate={selectedDate || new Date()}
        loading={formLoading}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    backgroundColor: `${colors.accent.gold}15`,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['5xl'],
  },
  calendarSection: {
    paddingHorizontal: spacing.base,
    marginBottom: spacing.lg,
  },
  eventsSection: {
    paddingHorizontal: spacing.base,
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  noEvents: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.base,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  eventContent: {
    flex: 1,
    gap: 2,
  },
  ddaySection: {
    paddingLeft: spacing.base,
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.md,
  },
  ddayScroll: {
    gap: spacing.md,
    paddingRight: spacing.base,
  },
  fab: {
    position: 'absolute',
    bottom: spacing['2xl'],
    right: spacing.base,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glow,
  },
});
