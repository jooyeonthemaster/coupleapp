import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { Text, Badge, Button } from '@components/ui';
import { Screen } from '@components/layout';
import { PressableScale, FadeIn } from '@components/animated';
import { MOOD_OPTIONS } from '@features/records/diary/components/MoodPicker';
import { useCoupleStore } from '@stores/coupleStore';
import { useAuthStore } from '@stores/authStore';
import { getDiaries, deleteDiary, updateDiary } from '@services/api/recordsApi';
import type { Diary } from '@lib/types/records';
import { supabase } from '@services/supabase/client';

const SCREEN_WIDTH = Dimensions.get('window').width;
const PHOTO_SIZE = SCREEN_WIDTH - spacing.base * 2;

export default function DiaryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);
  const user = useAuthStore((s) => s.user);
  const [diary, setDiary] = useState<Diary | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    async function load() {
      if (!couple?.id || !id) return;
      try {
        const { data } = await getDiaries(couple.id);
        if (data) {
          const found = data.data.find((d) => d.id === id);
          if (found) setDiary(found);
        }
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [couple?.id, id]);

  const mood = diary?.mood ? MOOD_OPTIONS.find((m) => m.key === diary.mood) : null;
  const isAuthor = diary?.author_id === user?.id;

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this diary entry? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!diary) return;
            await deleteDiary(diary.id);
            router.back();
          },
        },
      ],
    );
  }, [diary, router]);

  const toggleShare = useCallback(async () => {
    if (!diary) return;
    const { data } = await updateDiary(diary.id, { is_shared: !diary.is_shared });
    if (data) setDiary(data);
  }, [diary]);

  const handleGenerate = useCallback(async () => { if (!diary || generating) return; setGenerating(true); try { const { data, error } = await supabase.functions.invoke("diary-analyze", { body: { diaryId: diary.id, content: diary.content } }); if (!error && data) { setDiary({ ...diary, ai_sentiment: data.sentiment ?? null, ai_summary: data.summary ?? null, ai_tags: data.tags ?? null, pet_comment: data.petComment ?? null }); } else { Alert.alert("Error", "Could not generate insights. Please try again."); } } catch { Alert.alert("Error", "Could not generate insights. Please try again."); } finally { setGenerating(false); } }, [diary, generating]);

  if (loading) {
    return (
      <Screen>
        <View style={styles.loading}>
          <Text variant="body" color={colors.neutral.gray400}>Loading...</Text>
        </View>
      </Screen>
    );
  }

  if (!diary) {
    return (
      <Screen>
        <View style={styles.loading}>
          <Text variant="body" color={colors.neutral.gray400}>Entry not found</Text>
          <Button variant="ghost" onPress={() => router.back()}>Go Back</Button>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <PressableScale
          onPress={() => router.back()}
          style={styles.headerBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.neutral.cream} />
        </PressableScale>

        <View style={styles.headerActions}>
          {isAuthor && (
            <>
              <PressableScale
                onPress={toggleShare}
                style={styles.headerBtn}
                accessibilityLabel={diary.is_shared ? 'Make private' : 'Share with partner'}
              >
                <Ionicons
                  name={diary.is_shared ? 'eye' : 'eye-off'}
                  size={20}
                  color={colors.neutral.cream}
                />
              </PressableScale>
              <PressableScale
                onPress={handleDelete}
                style={styles.headerBtn}
                accessibilityLabel="Delete entry"
              >
                <Ionicons name="trash-outline" size={20} color={colors.semantic.error} />
              </PressableScale>
            </>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn delay={0} translateY={8}>
          <View style={styles.dateSection}>
            <Text variant="caption" color={colors.accent.gold} weight="semiBold">
              {format(new Date(diary.created_at), 'EEEE')}
            </Text>
            <Text variant="h2" color={colors.neutral.cream}>
              {format(new Date(diary.created_at), 'MMMM d, yyyy')}
            </Text>
          </View>
        </FadeIn>

        {mood && (
          <FadeIn delay={80} translateY={8}>
            <View style={styles.moodSection}>
              <View style={styles.moodDisplay}>
                <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                <View>
                  <Text variant="bodySmall" color={colors.neutral.gray400}>
                    Feeling
                  </Text>
                  <Text variant="body" weight="semiBold" color={colors.accent.goldLight}>
                    {mood.label}
                  </Text>
                </View>
              </View>
              {!diary.is_shared && (
                <Badge variant="default" size="sm">Private</Badge>
              )}
            </View>
          </FadeIn>
        )}

        {diary.title ? (
          <FadeIn delay={120} translateY={8}>
            <Text variant="h3" color={colors.neutral.cream} style={styles.title}>
              {diary.title}
            </Text>
          </FadeIn>
        ) : null}

        <FadeIn delay={160} translateY={8}>
          <Text
            variant="body"
            color={colors.neutral.gray200}
            style={styles.content}
          >
            {diary.content}
          </Text>
        </FadeIn>

        {diary.photos && diary.photos.length > 0 && (
          <FadeIn delay={200} translateY={8}>
            <View style={styles.photoSection}>
              <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
                PHOTOS
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.photoScroll}
                decelerationRate="fast"
                snapToInterval={PHOTO_SIZE * 0.7 + spacing.sm}
              >
                {diary.photos.map((uri, idx) => (
                  <View key={uri + idx} style={styles.photoWrapper}>
                    <Image
                      source={{ uri }}
                      style={styles.photoImage}
                      contentFit="cover"
                      transition={300}
                    />
                  </View>
                ))}
              </ScrollView>
            </View>
          </FadeIn>
        )}

        <FadeIn delay={240} translateY={8}>
          <View style={styles.aiSection}>
            <View style={styles.aiHeader}>
              <Ionicons name="sparkles" size={18} color={colors.accent.jade} />
              <Text variant="label" color={colors.accent.jade}>
                AI INSIGHTS
              </Text>
            </View>
            <AiInsightsContent diary={diary} isAuthor={isAuthor} generating={generating} onGenerate={handleGenerate} />
          </View>
        </FadeIn>

        <FadeIn delay={280} translateY={8}>
          <View style={styles.petSection}>
            <View style={styles.petHeader}>
              <Ionicons name="paw" size={18} color={colors.accent.rose} />
              <Text variant="label" color={colors.accent.rose}>
                PET COMMENT
              </Text>
            </View>
            <View style={styles.petContent}>
              <Text variant="bodySmall" color={diary.pet_comment ? colors.neutral.gray200 : colors.neutral.gray400}>
                {diary.pet_comment || "Your pet will share thoughts after AI analysis."}
              </Text>
            </View>
          </View>
        </FadeIn>
      </ScrollView>
    </Screen>
  );
}

function AiInsightsContent({ diary, isAuthor, generating, onGenerate }: { diary: Diary; isAuthor: boolean; generating: boolean; onGenerate: () => void }) {
  if (diary.ai_summary) {
    const sv = diary.ai_sentiment;
    const pos = sv != null && sv >= 0;
    const sColor = pos ? colors.accent.jade : colors.accent.rose;
    const sLabel = sv != null ? (pos ? '+' : '') + sv.toFixed(1) : '--';
    return (
      <View style={styles.aiContent}>
        <View style={styles.sentimentRow}>
          <Text variant="bodySmall" weight="semiBold" color={colors.neutral.gray300}>Sentiment</Text>
          <Text variant="bodySmall" weight="bold" color={sColor}>{sLabel}</Text>
        </View>
        <Text variant="bodySmall" color={colors.neutral.gray200} style={styles.aiSummaryText}>
          {diary.ai_summary}
        </Text>
        {diary.ai_tags && diary.ai_tags.length > 0 && (
          <View style={styles.tagRow}>
            {diary.ai_tags.map((tag) => (
              <View key={tag} style={styles.tag}>
                <Text variant="caption" color={colors.accent.jade}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }
  return (
    <View style={styles.aiContent}>
      <Text variant="bodySmall" color={colors.neutral.gray400}>
        {generating ? 'Analyzing your entry...' : 'No AI insights yet.'}
      </Text>
      {isAuthor && !generating && (
        <Button variant="ghost" size="sm" onPress={onGenerate} style={styles.generateBtn}>
          Generate Insights
        </Button>
      )}
      {generating && (
        <ActivityIndicator size="small" color={colors.accent.jade} style={styles.generateSpinner} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['5xl'],
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.base,
  },
  dateSection: {
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  moodSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.lg,
  },
  moodDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  moodEmoji: {
    fontSize: 36,
  },
  title: {
    marginBottom: spacing.md,
  },
  content: {
    lineHeight: typography.size.base * typography.lineHeight.relaxed,
    marginBottom: spacing.xl,
  },
  photoSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
  },
  photoScroll: {
    gap: spacing.sm,
  },
  photoWrapper: {
    width: PHOTO_SIZE * 0.7,
    height: PHOTO_SIZE * 0.5,
    borderRadius: borders.radius.lg,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  aiSection: {
    backgroundColor: `${colors.accent.jade}10`,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    borderWidth: borders.width.thin,
    borderColor: `${colors.accent.jade}25`,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  aiContent: {},
  sentimentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  aiSummaryText: {
    marginBottom: spacing.sm,
    lineHeight: typography.size.sm * typography.lineHeight.relaxed,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tag: {
    backgroundColor: `${colors.accent.jade}15`,
    borderRadius: borders.radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  generateBtn: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  generateSpinner: {
    marginTop: spacing.sm,
  },
  petSection: {
    backgroundColor: `${colors.accent.rose}10`,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    borderWidth: borders.width.thin,
    borderColor: `${colors.accent.rose}25`,
  },
  petHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  petContent: {},
});
