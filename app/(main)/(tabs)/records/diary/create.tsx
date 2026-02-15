import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text, Input, Button } from '@components/ui';
import { Screen } from '@components/layout';
import { PressableScale, FadeIn } from '@components/animated';
import { MoodPicker } from '@features/records/diary/components/MoodPicker';
import { DiaryEditor } from '@features/records/diary/components/DiaryEditor';
import { PhotoUpload } from '@features/records/album/components/PhotoUpload';
import { useCoupleStore } from '@stores/coupleStore';
import { useAuthStore } from '@stores/authStore';
import { createDiary } from '@services/api/recordsApi';

interface SelectedPhoto {
  uri: string;
  width: number;
  height: number;
  fileSize?: number;
}

export default function DiaryCreateScreen() {
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);
  const user = useAuthStore((s) => s.user);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<string | null>(null);
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [isShared, setIsShared] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedDate] = useState(new Date());

  // Auto-save draft using a ref to track state
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasDraft = title.trim() || content.trim() || mood;

  useEffect(() => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      // In a real app, persist draft to async storage here
    }, 2000);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [title, content, mood, photos, isShared]);

  const handleSave = useCallback(async () => {
    if (!content.trim()) {
      Alert.alert('Missing content', 'Please write something in your diary entry.');
      return;
    }
    if (!couple?.id || !user?.id) return;

    setSaving(true);
    try {
      const { data, error } = await createDiary(couple.id, user.id, {
        title: title.trim() || format(selectedDate, 'MMMM d, yyyy'),
        content: content.trim(),
        mood,
        photos: photos.map((p) => p.uri),
        is_shared: isShared,
      });

      if (error) {
        Alert.alert('Error', error.message);
      } else {
        router.back();
      }
    } catch {
      Alert.alert('Error', 'Failed to save diary entry. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [title, content, mood, photos, isShared, couple?.id, user?.id, selectedDate, router]);

  const handleBack = useCallback(() => {
    if (hasDraft) {
      Alert.alert(
        'Discard draft?',
        'You have unsaved changes. Are you sure you want to go back?',
        [
          { text: 'Keep Writing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => router.back() },
        ],
      );
    } else {
      router.back();
    }
  }, [hasDraft, router]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <PressableScale
            onPress={handleBack}
            style={styles.headerBtn}
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={22} color={colors.neutral.cream} />
          </PressableScale>
          <Text variant="h3" color={colors.neutral.cream}>
            New Entry
          </Text>
          <PressableScale
            onPress={handleSave}
            style={StyleSheet.flatten([styles.saveBtn, !content.trim() && styles.saveBtnDisabled])}
            disabled={saving || !content.trim()}
            accessibilityLabel="Save diary entry"
          >
            <Text
              variant="body"
              weight="semiBold"
              color={content.trim() ? colors.accent.gold : colors.neutral.gray500}
            >
              {saving ? 'Saving...' : 'Save'}
            </Text>
          </PressableScale>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FadeIn delay={0} translateY={8}>
            <View style={styles.dateDisplay}>
              <Ionicons name="calendar-outline" size={16} color={colors.accent.gold} />
              <Text variant="body" color={colors.neutral.cream}>
                {format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </Text>
            </View>
          </FadeIn>

          <FadeIn delay={60} translateY={8}>
            <Input
              label="Title"
              value={title}
              onChangeText={setTitle}
              placeholder="Give your entry a title (optional)"
            />
          </FadeIn>

          <FadeIn delay={120} translateY={8}>
            <View style={styles.editorSection}>
              <DiaryEditor
                value={content}
                onChange={setContent}
              />
            </View>
          </FadeIn>

          <FadeIn delay={180} translateY={8}>
            <MoodPicker selected={mood} onSelect={setMood} />
          </FadeIn>

          <FadeIn delay={240} translateY={8}>
            <View style={styles.photoSection}>
              <PhotoUpload
                photos={photos}
                onPhotosChange={setPhotos}
                maxPhotos={5}
              />
            </View>
          </FadeIn>

          <FadeIn delay={300} translateY={8}>
            <View style={styles.privacyRow}>
              <View style={styles.privacyInfo}>
                <Ionicons
                  name={isShared ? 'people' : 'lock-closed'}
                  size={20}
                  color={isShared ? colors.accent.jade : colors.neutral.gray400}
                />
                <View>
                  <Text variant="body" color={colors.neutral.cream}>
                    {isShared ? 'Shared with partner' : 'Private entry'}
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray500}>
                    {isShared
                      ? 'Your partner can read this entry'
                      : 'Only you can see this entry'}
                  </Text>
                </View>
              </View>
              <Switch
                value={isShared}
                onValueChange={setIsShared}
                trackColor={{
                  false: colors.neutral.gray600,
                  true: `${colors.accent.jade}60`,
                }}
                thumbColor={isShared ? colors.accent.jade : colors.neutral.gray400}
                accessibilityLabel="Toggle sharing with partner"
              />
            </View>
          </FadeIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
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
  saveBtn: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.md,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.base,
    gap: spacing.xl,
    paddingBottom: spacing['5xl'],
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary.navyLight,
    padding: spacing.md,
    borderRadius: borders.radius.md,
  },
  editorSection: {
    // wrapper
  },
  photoSection: {
    // wrapper
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
  },
  privacyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
});
