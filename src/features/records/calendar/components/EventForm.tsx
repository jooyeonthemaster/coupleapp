import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text, Input, Button } from '@components/ui';
import { PressableScale } from '@components/animated';

const EVENT_COLORS = [
  { name: 'Rose', value: colors.accent.rose },
  { name: 'Gold', value: colors.accent.gold },
  { name: 'Jade', value: colors.accent.jade },
  { name: 'Blue', value: colors.semantic.info },
  { name: 'Warning', value: colors.semantic.warning },
  { name: 'Error', value: colors.semantic.error },
];

const REPEAT_OPTIONS = [
  { label: 'None', value: 'none' as const },
  { label: 'Daily', value: 'daily' as const },
  { label: 'Weekly', value: 'weekly' as const },
  { label: 'Monthly', value: 'monthly' as const },
  { label: 'Yearly', value: 'yearly' as const },
];

interface EventFormProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: {
    title: string;
    description: string;
    start_date: string;
    all_day: boolean;
    color: string;
    repeat_type: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  }) => void;
  initialDate?: Date;
  loading?: boolean;
}

export function EventForm({
  visible,
  onClose,
  onSave,
  initialDate,
  loading = false,
}: EventFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedDate, setSelectedDate] = useState(initialDate || new Date());
  const [allDay, setAllDay] = useState(true);
  const [selectedColor, setSelectedColor] = useState<string>(colors.accent.jade);
  const [repeatType, setRepeatType] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none');

  const handleSave = useCallback(() => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      start_date: selectedDate.toISOString(),
      all_day: allDay,
      color: selectedColor,
      repeat_type: repeatType,
    });
    setTitle('');
    setDescription('');
    setRepeatType('none');
  }, [title, description, selectedDate, allDay, selectedColor, repeatType, onSave]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <PressableScale onPress={onClose} accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={colors.neutral.cream} />
          </PressableScale>
          <Text variant="h3" color={colors.neutral.cream}>
            New Event
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
        >
          <Input
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Event name"
            autoFocus
          />

          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Optional notes"
            multiline
            numberOfLines={3}
          />

          <View style={styles.dateRow}>
            <View style={styles.dateDisplay}>
              <Text variant="label" color={colors.neutral.gray300}>
                DATE
              </Text>
              <View style={styles.dateBadge}>
                <Ionicons name="calendar-outline" size={16} color={colors.accent.gold} />
                <Text variant="body" color={colors.neutral.cream}>
                  {format(selectedDate, 'MMM d, yyyy')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text variant="body" color={colors.neutral.cream}>
              All Day
            </Text>
            <Switch
              value={allDay}
              onValueChange={setAllDay}
              trackColor={{
                false: colors.neutral.gray600,
                true: `${colors.accent.gold}60`,
              }}
              thumbColor={allDay ? colors.accent.gold : colors.neutral.gray400}
            />
          </View>

          <View style={styles.section}>
            <Text variant="label" color={colors.neutral.gray300}>
              COLOR
            </Text>
            <View style={styles.colorRow}>
              {EVENT_COLORS.map((c) => (
                <Pressable
                  key={c.value}
                  onPress={() => setSelectedColor(c.value)}
                  style={StyleSheet.flatten([
                    styles.colorDot,
                    { backgroundColor: c.value },
                    selectedColor === c.value && styles.colorDotSelected,
                  ])}
                  accessibilityRole="radio"
                  accessibilityLabel={c.name}
                  accessibilityState={{ selected: selectedColor === c.value }}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text variant="label" color={colors.neutral.gray300}>
              REPEAT
            </Text>
            <View style={styles.repeatRow}>
              {REPEAT_OPTIONS.map((opt) => (
                <PressableScale
                  key={opt.value}
                  onPress={() => setRepeatType(opt.value)}
                  style={StyleSheet.flatten([
                    styles.repeatChip,
                    repeatType === opt.value && styles.repeatChipActive,
                  ])}
                >
                  <Text
                    variant="bodySmall"
                    color={repeatType === opt.value ? colors.neutral.white : colors.neutral.gray300}
                    weight={repeatType === opt.value ? 'semiBold' : 'regular'}
                  >
                    {opt.label}
                  </Text>
                </PressableScale>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            onPress={handleSave}
            fullWidth
            loading={loading}
            disabled={!title.trim()}
          >
            Save Event
          </Button>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary.navy,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray600,
  },
  scrollView: {
    flex: 1,
  },
  form: {
    padding: spacing.base,
    gap: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  dateRow: {
    gap: spacing.sm,
  },
  dateDisplay: {
    gap: spacing.xs,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary.navyLight,
    padding: spacing.md,
    borderRadius: borders.radius.md,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  section: {
    gap: spacing.sm,
  },
  colorRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorDotSelected: {
    borderColor: colors.neutral.cream,
    transform: [{ scale: 1.15 }],
  },
  repeatRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  repeatChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
  },
  repeatChipActive: {
    backgroundColor: colors.accent.gold,
    borderColor: colors.accent.gold,
  },
  footer: {
    padding: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.gray600,
  },
});
