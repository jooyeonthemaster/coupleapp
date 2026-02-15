import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import { useSettingsStore } from '@stores/settingsStore';

interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  flag: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'ko', label: 'Korean', nativeLabel: '한국어', flag: '🇰🇷' },
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '🇺🇸' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', flag: '🇯🇵' },
];

export default function LanguageScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const session = useAuthStore((s) => s.session);
  const storeUser = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const setStoreLanguage = useSettingsStore((s) => s.setLanguage);

  const [selectedLanguage, setSelectedLanguage] = useState(
    storeUser?.language ?? i18n.language ?? 'en',
  );
  const [saving, setSaving] = useState(false);

  // Sync from profile on mount
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('profiles')
      .select('language')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        if (data?.language) {
          setSelectedLanguage(data.language);
        }
      });
  }, [session?.user?.id]);

  const handleSelectLanguage = useCallback(
    async (code: string) => {
      if (code === selectedLanguage) return;

      setSaving(true);
      try {
        setSelectedLanguage(code);
        await i18n.changeLanguage(code);
        setStoreLanguage(code as 'ko' | 'en' | 'ja');
        if (session?.user?.id) {
          await supabase
            .from('profiles')
            .update({ language: code })
            .eq('id', session.user.id);
          // Update local store
          if (storeUser) {
            setUser({ ...storeUser, language: code });
          }
        }
      } catch {
        Alert.alert(t('common.error'), t('settings.languageError'));
        // Revert on failure
        setSelectedLanguage(selectedLanguage);
      } finally {
        setSaving(false);
      }
    },
    [selectedLanguage, i18n, session?.user?.id, storeUser, setUser, setStoreLanguage],
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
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
          {t('settings.language')}
        </Text>
        <View style={styles.topBarSpacer} />
      </View>

      <View style={styles.container}>
        <Text
          variant="bodySmall"
          color={colors.neutral.gray300}
          style={styles.hint}
        >
          {t('settings.languageHint')}
        </Text>

        <View style={styles.listContainer}>
          {LANGUAGES.map((lang, index) => {
            const isSelected = selectedLanguage === lang.code;
            const isLast = index === LANGUAGES.length - 1;

            return (
              <PressableScale
                key={lang.code}
                onPress={() => handleSelectLanguage(lang.code)}
                disabled={saving}
                style={StyleSheet.flatten([
                  styles.languageRow,
                  isSelected && styles.languageRowSelected,
                ])}
                accessibilityLabel={`Select ${lang.label}`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={styles.flag}>{lang.flag}</Text>

                <View style={styles.labelContainer}>
                  <Text
                    variant="body"
                    weight={isSelected ? 'semiBold' : undefined}
                    color={
                      isSelected
                        ? colors.accent.gold
                        : colors.neutral.cream
                    }
                  >
                    {lang.label}
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray400}>
                    {lang.nativeLabel}
                  </Text>
                </View>

                {isSelected ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={24}
                    color={colors.accent.gold}
                  />
                ) : (
                  <View style={styles.uncheckedCircle} />
                )}

                {!isLast ? <View style={styles.divider} /> : null}
              </PressableScale>
            );
          })}
        </View>

        <Text
          variant="caption"
          color={colors.neutral.gray400}
          style={styles.footer}
        >
          {t('settings.languageFooter')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  container: {
    flex: 1,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.lg,
  },
  hint: {
    marginBottom: spacing.lg,
  },
  listContainer: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    overflow: 'hidden',
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.base,
    minHeight: 64,
  },
  languageRowSelected: {
    backgroundColor: colors.primary.navyMedium,
  },
  flag: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  labelContainer: {
    flex: 1,
  },
  uncheckedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.neutral.gray500,
  },
  divider: {
    position: 'absolute',
    bottom: 0,
    left: spacing.base + 28 + spacing.md,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.neutral.gray600,
  },
  footer: {
    marginTop: spacing.xl,
    lineHeight: 18,
  },
});
