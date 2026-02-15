import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Input } from '@components/ui/Input';
import { Card } from '@components/ui/Card';
import { FadeIn } from '@components/animated/FadeIn';
import { PressableScale } from '@components/animated/PressableScale';
import { ArgumentInput } from '@features/conflict/components/ArgumentInput';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { createConflict } from '@services/api/conflictApi';

const CATEGORIES = [
  { key: 'chores', label: 'Chores', icon: 'home-outline' as const },
  { key: 'communication', label: 'Communication', icon: 'chatbubbles-outline' as const },
  { key: 'time', label: 'Time', icon: 'time-outline' as const },
  { key: 'money', label: 'Money', icon: 'wallet-outline' as const },
  { key: 'jealousy', label: 'Jealousy', icon: 'heart-dislike-outline' as const },
  { key: 'family', label: 'Family', icon: 'people-outline' as const },
  { key: 'future', label: 'Future', icon: 'telescope-outline' as const },
  { key: 'lifestyle', label: 'Lifestyle', icon: 'cafe-outline' as const },
  { key: 'other', label: 'Other', icon: 'ellipsis-horizontal-circle-outline' as const },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]['key'];

export default function NewConflictScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const partner = useCoupleStore((s) => s.partner);

  const [topic, setTopic] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(
    async (argument: string, _emotion: string) => {
      if (!couple?.id || !user?.id || !partner?.id || !topic.trim()) return;

      setSubmitting(true);
      try {
        const { data, error } = await createConflict(
          couple.id,
          user.id,
          partner.id,
          {
            title: topic.trim(),
            plaintiff_argument: argument,
          },
        );

        if (error) {
          Alert.alert('Error', error.message ?? 'Failed to create conflict.');
          setSubmitting(false);
          return;
        }

        if (data?.id) {
          router.replace(`/(main)/conflict/${data.id}`);
        }
      } catch {
        Alert.alert('Error', 'Something went wrong. Please try again.');
        setSubmitting(false);
      }
    },
    [couple?.id, user?.id, partner?.id, topic, router],
  );

  return (
    <Screen edges={['top']} scrollable keyboardShouldPersistTaps="handled">
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color={colors.neutral.cream}
            />
          </Pressable>
          <Text variant="h2" weight="bold">
            File a Case
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Warning notice */}
        <FadeIn delay={100}>
          <Card variant="outlined" padding="md" style={styles.warningCard}>
            <View style={styles.warningContent}>
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={colors.semantic.warning}
              />
              <Text
                variant="bodySmall"
                color={colors.semantic.warning}
                style={styles.warningText}
              >
                Your partner will be notified and asked for their side of the
                story. The AI judge will review both arguments.
              </Text>
            </View>
          </Card>
        </FadeIn>

        {/* Topic input */}
        <FadeIn delay={200}>
          <Input
            label="TOPIC"
            placeholder="What's the disagreement about?"
            value={topic}
            onChangeText={setTopic}
            maxLength={100}
            leftIcon={
              <Ionicons
                name="document-text-outline"
                size={20}
                color={colors.neutral.gray400}
              />
            }
          />
        </FadeIn>

        {/* Category selector */}
        <FadeIn delay={300}>
          <Text
            variant="label"
            color={colors.neutral.gray300}
            style={styles.sectionLabel}
          >
            CATEGORY
          </Text>
          <View style={styles.categoriesGrid}>
            {CATEGORIES.map((cat) => (
              <PressableScale
                key={cat.key}
                onPress={() =>
                  setSelectedCategory(
                    selectedCategory === cat.key ? null : cat.key,
                  )
                }
                accessibilityRole="button"
                accessibilityState={{ selected: selectedCategory === cat.key }}
                accessibilityLabel={`Category: ${cat.label}`}
                style={StyleSheet.flatten([
                  styles.categoryItem,
                  selectedCategory === cat.key && styles.categoryItemSelected,
                ])}
              >
                <Ionicons
                  name={cat.icon}
                  size={22}
                  color={
                    selectedCategory === cat.key
                      ? colors.accent.gold
                      : colors.neutral.gray400
                  }
                />
                <Text
                  variant="caption"
                  weight={selectedCategory === cat.key ? 'semiBold' : 'regular'}
                  color={
                    selectedCategory === cat.key
                      ? colors.accent.gold
                      : colors.neutral.gray400
                  }
                >
                  {cat.label}
                </Text>
              </PressableScale>
            ))}
          </View>
        </FadeIn>

        {/* Argument input */}
        <FadeIn delay={400}>
          <ArgumentInput
            onSubmit={handleSubmit}
            loading={submitting}
            placeholder="Describe your side of the story in detail..."
          />
        </FadeIn>

        <View style={styles.bottomSpacer} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.base,
  },
  warningCard: {
    borderColor: `${colors.semantic.warning}30`,
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  warningText: {
    flex: 1,
    lineHeight: 20,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
  },
  categoryItemSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}15`,
  },
  bottomSpacer: {
    height: spacing['2xl'],
  },
});
