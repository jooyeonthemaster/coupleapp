import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text, Input, Button } from '@components/ui';
import { PressableScale } from '@components/animated';
import { CATEGORY_CONFIG } from './BucketListItem';

const CATEGORIES = Object.entries(CATEGORY_CONFIG);

interface AddBucketFormProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: {
    title: string;
    description: string;
    category: string;
  }) => void;
  loading?: boolean;
}

export function AddBucketForm({
  visible,
  onClose,
  onSave,
  loading = false,
}: AddBucketFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('experience');

  const handleSave = useCallback(() => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      category,
    });
    setTitle('');
    setDescription('');
    setCategory('experience');
  }, [title, description, category, onSave]);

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
            New Bucket List Item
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
            placeholder="What do you want to do together?"
            autoFocus
          />

          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Add some details (optional)"
            multiline
            numberOfLines={3}
          />

          <View style={styles.section}>
            <Text variant="label" color={colors.neutral.gray300}>
              CATEGORY
            </Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map(([key, config]) => {
                const isSelected = category === key;
                return (
                  <PressableScale
                    key={key}
                    onPress={() => setCategory(key)}
                    style={StyleSheet.flatten([
                      styles.categoryChip,
                      isSelected && { borderColor: config.color, backgroundColor: `${config.color}15` },
                    ])}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Ionicons
                      name={config.icon as any}
                      size={18}
                      color={isSelected ? config.color : colors.neutral.gray400}
                    />
                    <Text
                      variant="bodySmall"
                      color={isSelected ? config.color : colors.neutral.gray400}
                      weight={isSelected ? 'semiBold' : 'regular'}
                    >
                      {config.label}
                    </Text>
                  </PressableScale>
                );
              })}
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
            Add to Bucket List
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
  section: {
    gap: spacing.sm,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.full,
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
  },
  footer: {
    padding: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.gray600,
  },
});
