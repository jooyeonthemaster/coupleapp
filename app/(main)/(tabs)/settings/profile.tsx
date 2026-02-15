import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Avatar } from '@components/ui/Avatar';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import type { Profile } from '@lib/types/user';

// MBTI types for the selector
const MBTI_TYPES = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
] as const;

const GENDER_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
] as const;

export default function ProfileEditScreen() {
  const router = useRouter();

  const session = useAuthStore((s) => s.session);
  const storeUser = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [profile, setProfile] = useState<Profile | null>(storeUser);

  // Form state initialized from store, updated when profile loads
  const [displayName, setDisplayName] = useState(storeUser?.name ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(
    storeUser?.avatar_url ?? null,
  );
  const [gender, setGender] = useState<string | null>(storeUser?.gender ?? null);
  const [mbti, setMbti] = useState<string | null>(storeUser?.mbti ?? null);
  const [saving, setSaving] = useState(false);
  const [mbtiPickerOpen, setMbtiPickerOpen] = useState(false);

  // Fetch fresh profile on mount
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          const p = data as Profile;
          setProfile(p);
          setDisplayName(p.name ?? '');
          setAvatarUri(p.avatar_url);
          setGender(p.gender);
          setMbti(p.mbti);
        }
      });
  }, [session?.user?.id]);

  const handlePickAvatar = useCallback(async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library to change your avatar.',
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Display name cannot be empty.');
      return;
    }
    if (!session?.user?.id) return;

    setSaving(true);
    try {
      // Upload avatar if it changed (local file URI)
      let finalAvatarUrl = profile?.avatar_url ?? null;
      if (avatarUri && avatarUri !== profile?.avatar_url && avatarUri.startsWith('file://')) {
        const fileExt = avatarUri.split('.').pop() ?? 'jpg';
        const filePath = `${session.user.id}/avatar.${fileExt}`;
        const response = await fetch(avatarUri);
        const blob = await response.blob();
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, blob, { upsert: true });
        if (!uploadError) {
          const { data: urlData } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath);
          finalAvatarUrl = urlData.publicUrl;
        }
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          name: displayName.trim(),
          avatar_url: finalAvatarUrl,
          gender: gender as Profile['gender'],
          mbti,
        })
        .eq('id', session.user.id);

      if (error) {
        Alert.alert('Error', 'Failed to save profile. Please try again.');
      } else {
        // Update local store
        if (profile) {
          setUser({
            ...profile,
            name: displayName.trim(),
            avatar_url: finalAvatarUrl,
            gender: gender as Profile['gender'],
            mbti,
          });
        }
        router.back();
      }
    } catch {
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [displayName, gender, mbti, avatarUri, router, session?.user?.id, profile, setUser]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={colors.neutral.cream}
            />
          </Pressable>
          <Text variant="h3" weight="semiBold">
            Edit Profile
          </Text>
          <View style={styles.topBarSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <Pressable onPress={handlePickAvatar} accessibilityLabel="Change avatar">
              <Avatar
                source={avatarUri ?? undefined}
                name={displayName}
                size="xl"
                showBorder
                borderColor={colors.accent.gold}
              />
              <View style={styles.cameraOverlay}>
                <Ionicons
                  name="camera"
                  size={16}
                  color={colors.neutral.white}
                />
              </View>
            </Pressable>
            <Pressable onPress={handlePickAvatar}>
              <Text
                variant="bodySmall"
                color={colors.accent.gold}
                style={styles.changePhotoText}
              >
                Change Photo
              </Text>
            </Pressable>
          </View>

          {/* Form Fields */}
          <View style={styles.form}>
            <Input
              label="DISPLAY NAME"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Enter your name"
              maxLength={30}
              containerStyle={styles.fieldSpacing}
            />

            <Input
              label="EMAIL"
              value={profile?.email ?? session?.user?.email ?? ''}
              editable={false}
              containerStyle={styles.fieldSpacing}
            />

            {/* Gender Selector */}
            <View style={styles.fieldSpacing}>
              <Text
                variant="label"
                color={colors.neutral.gray300}
                style={styles.fieldLabel}
              >
                GENDER
              </Text>
              <View style={styles.optionRow}>
                {GENDER_OPTIONS.map((option) => (
                  <PressableScale
                    key={option.value}
                    onPress={() =>
                      setGender(
                        gender === option.value ? null : option.value,
                      )
                    }
                    style={StyleSheet.flatten([
                      styles.optionChip,
                      gender === option.value && styles.optionChipSelected,
                    ])}
                    accessibilityLabel={`Select ${option.label}`}
                    accessibilityState={{ selected: gender === option.value }}
                  >
                    <Text
                      variant="bodySmall"
                      color={
                        gender === option.value
                          ? colors.accent.gold
                          : colors.neutral.cream
                      }
                      weight={
                        gender === option.value ? 'semiBold' : undefined
                      }
                    >
                      {option.label}
                    </Text>
                  </PressableScale>
                ))}
              </View>
            </View>

            {/* MBTI Selector */}
            <View style={styles.fieldSpacing}>
              <Text
                variant="label"
                color={colors.neutral.gray300}
                style={styles.fieldLabel}
              >
                MBTI
              </Text>
              <PressableScale
                onPress={() => setMbtiPickerOpen(!mbtiPickerOpen)}
                style={styles.mbtiTrigger}
                accessibilityLabel="Select MBTI type"
              >
                <Text
                  variant="body"
                  color={
                    mbti ? colors.neutral.cream : colors.neutral.gray400
                  }
                >
                  {mbti ?? 'Select your MBTI type'}
                </Text>
                <Ionicons
                  name={mbtiPickerOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.neutral.gray400}
                />
              </PressableScale>

              {mbtiPickerOpen ? (
                <View style={styles.mbtiGrid}>
                  {MBTI_TYPES.map((type) => (
                    <PressableScale
                      key={type}
                      onPress={() => {
                        setMbti(mbti === type ? null : type);
                        setMbtiPickerOpen(false);
                      }}
                      style={StyleSheet.flatten([
                        styles.mbtiChip,
                        mbti === type && styles.mbtiChipSelected,
                      ])}
                      accessibilityLabel={`MBTI ${type}`}
                      accessibilityState={{ selected: mbti === type }}
                    >
                      <Text
                        variant="bodySmall"
                        weight="semiBold"
                        color={
                          mbti === type
                            ? colors.accent.gold
                            : colors.neutral.cream
                        }
                      >
                        {type}
                      </Text>
                    </PressableScale>
                  ))}
                </View>
              ) : null}
            </View>

            {/* Birth Date (read-only, navigate to edit) */}
            <View style={styles.fieldSpacing}>
              <Text
                variant="label"
                color={colors.neutral.gray300}
                style={styles.fieldLabel}
              >
                BIRTH DATE & TIME
              </Text>
              <PressableScale
                onPress={() => {
                  // TODO: Navigate to birth info edit (onboarding/birth-info or dedicated screen)
                  router.push('/(onboarding)/birth-info');
                }}
                style={styles.birthInfoRow}
                accessibilityLabel="Edit birth date and time"
              >
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={colors.accent.gold}
                />
                <View style={styles.birthInfoText}>
                  <Text variant="body">
                    {profile?.birth_date ?? 'Not set'}
                  </Text>
                  {profile?.birth_time ? (
                    <Text
                      variant="caption"
                      color={colors.neutral.gray300}
                    >
                      Time: {profile.birth_time}
                    </Text>
                  ) : null}
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.neutral.gray400}
                />
              </PressableScale>
            </View>
          </View>

          {/* Save Button */}
          <View style={styles.saveContainer}>
            <Button
              onPress={handleSave}
              variant="primary"
              size="lg"
              fullWidth
              loading={saving}
            >
              Save Changes
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  topBarSpacer: {
    width: 24,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['5xl'],
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.accent.gold,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary.navy,
  },
  changePhotoText: {
    marginTop: spacing.sm,
  },
  form: {
    gap: 0,
  },
  fieldSpacing: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    marginBottom: spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  optionChip: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderRadius: borders.radius.md,
    borderWidth: 1,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
  },
  optionChipSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: colors.accent.gold,
  },
  mbtiTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderRadius: borders.radius.md,
    borderWidth: 1,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
    minHeight: 52,
  },
  mbtiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  mbtiChip: {
    width: '23%',
    paddingVertical: spacing.sm,
    borderRadius: borders.radius.md,
    borderWidth: 1,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
  },
  mbtiChipSelected: {
    borderColor: colors.accent.gold,
    backgroundColor: colors.accent.gold,
  },
  birthInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderRadius: borders.radius.md,
    borderWidth: 1,
    borderColor: colors.neutral.gray600,
    backgroundColor: colors.primary.navyMedium,
    gap: spacing.md,
    minHeight: 52,
  },
  birthInfoText: {
    flex: 1,
  },
  saveContainer: {
    marginTop: spacing.xl,
  },
});
