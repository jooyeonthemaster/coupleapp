import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text, Badge } from '@components/ui';
import { PressableScale } from '@components/animated';
import { MOOD_OPTIONS } from './MoodPicker';
import type { Diary } from '@lib/types/records';

interface DiaryCardProps {
  diary: Diary;
  onPress: () => void;
}

export function DiaryCard({ diary, onPress }: DiaryCardProps) {
  const mood = MOOD_OPTIONS.find((m) => m.key === diary.mood);
  const dateStr = format(new Date(diary.created_at), 'MMM d, yyyy');
  const dayStr = format(new Date(diary.created_at), 'EEEE');
  const hasPhotos = diary.photos && diary.photos.length > 0;

  return (
    <PressableScale
      onPress={onPress}
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel={`Diary entry: ${diary.title || 'Untitled'}, ${dateStr}`}
    >
      <View style={styles.dateColumn}>
        <Text variant="caption" color={colors.accent.gold} weight="semiBold">
          {format(new Date(diary.created_at), 'dd')}
        </Text>
        <Text variant="caption" color={colors.neutral.gray400}>
          {format(new Date(diary.created_at), 'MMM')}
        </Text>
      </View>

      <View style={styles.timeline}>
        <View style={styles.dot} />
        <View style={styles.line} />
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Text variant="bodySmall" color={colors.neutral.gray400}>
              {dayStr}
            </Text>
            {mood && (
              <View style={styles.moodBadge}>
                <Animated.Text style={styles.moodEmoji}>{mood.emoji}</Animated.Text>
                <Text variant="caption" color={colors.accent.goldLight}>
                  {mood.label}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.headerRight}>
            {!diary.is_shared && (
              <Ionicons name="lock-closed" size={14} color={colors.neutral.gray400} />
            )}
            {hasPhotos && (
              <View style={styles.photoIndicator}>
                <Ionicons name="image-outline" size={14} color={colors.neutral.gray400} />
                <Text variant="caption" color={colors.neutral.gray400}>
                  {diary.photos.length}
                </Text>
              </View>
            )}
          </View>
        </View>

        {diary.title ? (
          <Text variant="body" weight="semiBold" color={colors.neutral.cream} numberOfLines={1}>
            {diary.title}
          </Text>
        ) : null}

        <Text
          variant="bodySmall"
          color={colors.neutral.gray300}
          numberOfLines={2}
          style={styles.contentPreview}
        >
          {diary.content}
        </Text>

        {hasPhotos && (
          <View style={styles.photoRow}>
            {diary.photos.slice(0, 3).map((uri, idx) => (
              <View key={uri + idx} style={styles.photoThumb}>
                <Image
                  source={{ uri }}
                  style={styles.photoImage}
                  contentFit="cover"
                  transition={200}
                />
              </View>
            ))}
            {diary.photos.length > 3 && (
              <View style={[styles.photoThumb, styles.photoMore]}>
                <Text variant="caption" color={colors.neutral.cream} weight="semiBold">
                  +{diary.photos.length - 3}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </PressableScale>
  );
}

// Using RN Text directly for emoji to avoid styled Text limitations
const Animated = { Text: require('react-native').Text };

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    marginBottom: spacing.sm,
  },
  dateColumn: {
    width: 36,
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  timeline: {
    width: 24,
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent.gold,
    marginBottom: spacing.xs,
  },
  line: {
    flex: 1,
    width: 1,
    backgroundColor: `${colors.accent.gold}30`,
  },
  card: {
    flex: 1,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.xs,
    ...shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.accent.gold}15`,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borders.radius.full,
  },
  moodEmoji: {
    fontSize: 14,
  },
  contentPreview: {
    marginTop: 2,
  },
  photoRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  photoThumb: {
    width: 48,
    height: 48,
    borderRadius: borders.radius.sm,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoMore: {
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
