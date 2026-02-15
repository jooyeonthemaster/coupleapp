import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@components/layout/Screen';
import { TabScreenHeader } from '@components/layout/TabScreenHeader';
import { Text } from '@components/ui/Text';
import { Avatar } from '@components/ui/Avatar';
import { Button } from '@components/ui/Button';
import { PressableScale } from '@components/animated/PressableScale';
import { SettingsSection } from '@features/settings/components/SettingsSection';
import { SettingsItem } from '@features/settings/components/SettingsItem';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import Constants from 'expo-constants';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useSettingsStore } from '@stores/settingsStore';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@lib/types/user';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const session = useAuthStore((s) => s.session);
  const storeUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const setUser = useAuthStore((s) => s.setUser);
  const couple = useCoupleStore((s) => s.couple);
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);
  const setHaptic = useSettingsStore((s) => s.setHaptic);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const setSound = useSettingsStore((s) => s.setSound);
  const [profile, setProfile] = useState<Profile | null>(storeUser);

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
          setProfile(data as Profile);
          setUser(data as Profile);
        }
      });
  }, [session?.user?.id, setUser]);

  const appVersion =
    Constants.expoConfig?.version ?? Constants.manifest?.version ?? '1.0.0';

  const handleLogout = useCallback(() => {
    Alert.alert(
      t('settings.logoutTitle'),
      t('settings.logoutConfirm'),
      [
        { text: t('actions.cancel'), style: 'cancel' },
        {
          text: t('settings.logoutTitle'),
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await supabase.auth.signOut();
              logout();
              router.replace('/(auth)/login');
            } catch {
              Alert.alert(t('common.error'), t('settings.logoutError'));
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ],
    );
  }, [router]);

  const handleDisconnectCouple = useCallback(() => {
    Alert.alert(
      t('settings.disconnectTitle'),
      t('settings.disconnectConfirm'),
      [
        { text: t('actions.cancel'), style: 'cancel' },
        {
          text: t('settings.disconnect'),
          style: 'destructive',
          onPress: () => {
            // TODO: Implement couple disconnect
          },
        },
      ],
    );
  }, []);

  const languageLabel =
    { ko: '한국어', en: 'English', ja: '日本語' }[profile?.language ?? 'en'] ??
    'English';

  return (
    <Screen
      scrollable
      edges={['top', 'left', 'right']}
      stickyHeader={
        <TabScreenHeader
          title={t('tabs.settings')}
          accentColor={colors.neutral.gray400}
        />
      }
    >
      <View style={styles.container}>
        {/* Profile Card */}
        <PressableScale
          onPress={() => router.push('/(main)/(tabs)/settings/profile')}
          style={styles.profileCard}
          accessibilityLabel="Edit profile"
        >
          <Avatar
            source={profile?.avatar_url ?? undefined}
            name={profile?.name ?? 'User'}
            size="lg"
            showBorder
            borderColor={colors.accent.gold}
          />
          <View style={styles.profileInfo}>
            <Text variant="h3" weight="semiBold">
              {profile?.name ?? 'User'}
            </Text>
            <Text variant="bodySmall" color={colors.neutral.gray300}>
              {profile?.email ?? session?.user?.email ?? ''}
            </Text>
          </View>
          <View style={styles.editBadge}>
            <Text variant="caption" color={colors.accent.gold}>
              {t('settings.editProfile')}
            </Text>
          </View>
        </PressableScale>

        {/* Account Section */}
        <SettingsSection title={t('settings.account')}>
          <SettingsItem
            icon="mail-outline"
            iconColor={colors.accent.jade}
            label={t('settings.email')}
            variant="value"
            value={profile?.email ?? session?.user?.email ?? ''}
            showDivider
          />
          <SettingsItem
            icon="lock-closed-outline"
            iconColor={colors.accent.jade}
            label={t('settings.changePassword')}
            onPress={() => {
              // TODO: Navigate to change password screen
              Alert.alert(t('settings.comingSoon'), t('settings.passwordComingSoon'));
            }}
            showDivider={false}
          />
        </SettingsSection>

        {/* Couple Section */}
        <SettingsSection title={t('settings.couple')}>
          <SettingsItem
            icon="heart-outline"
            iconColor={colors.accent.rose}
            label={t('settings.partnerInfo')}
            onPress={() => {
              // TODO: Navigate to partner info screen
            }}
            showDivider
          />
          <SettingsItem
            icon="calendar-outline"
            iconColor={colors.accent.rose}
            label={t('settings.anniversary')}
            variant="value"
            value={couple?.anniversary_date ?? t('settings.notSet')}
            showDivider
          />
          <SettingsItem
            icon="unlink-outline"
            iconColor={colors.semantic.error}
            label={t('settings.disconnectPartner')}
            variant="action"
            onPress={handleDisconnectCouple}
            destructive
            showDivider={false}
          />
        </SettingsSection>

        {/* Preferences Section */}
        <SettingsSection title={t('settings.preferences')}>
          <SettingsItem
            icon="language-outline"
            iconColor={colors.accent.goldDark}
            label={t('settings.language')}
            value={languageLabel}
            onPress={() => router.push('/(main)/(tabs)/settings/language')}
            showDivider
          />
          <SettingsItem
            icon="notifications-outline"
            iconColor={colors.accent.goldDark}
            label={t('settings.notifications')}
            onPress={() => router.push('/(main)/(tabs)/settings/notifications')}
            showDivider
          />
          <SettingsItem
            icon="phone-portrait-outline"
            iconColor={colors.accent.goldDark}
            label={t('settings.haptic')}
            variant="toggle"
            value={hapticEnabled}
            onValueChange={(val: boolean) => setHaptic(val)}
            showDivider
          />
          <SettingsItem
            icon="volume-medium-outline"
            iconColor={colors.accent.goldDark}
            label={t('settings.sound')}
            variant="toggle"
            value={soundEnabled}
            onValueChange={(val: boolean) => setSound(val)}
            showDivider={false}
          />
        </SettingsSection>

        {/* Subscription Section */}
        <SettingsSection title={t('settings.subscription')}>
          <SettingsItem
            icon="diamond-outline"
            iconColor={
              profile?.is_premium
                ? colors.accent.gold
                : colors.neutral.gray400
            }
            label={t('settings.currentPlan')}
            value={profile?.is_premium ? t('settings.premium') : t('settings.free')}
            onPress={() => router.push('/(main)/(tabs)/settings/subscription')}
            showDivider={false}
          />
        </SettingsSection>

        {/* About Section */}
        <SettingsSection title={t('settings.about')}>
          <SettingsItem
            icon="information-circle-outline"
            iconColor={colors.neutral.gray400}
            label={t('settings.version')}
            variant="value"
            value={`v${appVersion}`}
            showDivider
          />
          <SettingsItem
            icon="document-text-outline"
            iconColor={colors.neutral.gray400}
            label={t('settings.terms')}
            onPress={() => {
              // TODO: Open terms URL
            }}
            showDivider
          />
          <SettingsItem
            icon="shield-checkmark-outline"
            iconColor={colors.neutral.gray400}
            label={t('settings.privacy')}
            onPress={() => {
              // TODO: Open privacy URL
            }}
            showDivider
          />
          <SettingsItem
            icon="help-circle-outline"
            iconColor={colors.neutral.gray400}
            label={t('settings.support')}
            onPress={() => {
              // TODO: Open support email or URL
            }}
            showDivider={false}
          />
        </SettingsSection>

        {/* Logout */}
        <View style={styles.logoutContainer}>
          <Button
            onPress={handleLogout}
            variant="ghost"
            size="lg"
            fullWidth
            loading={loggingOut}
          >
            {t('auth.logout')}
          </Button>
        </View>

        {/* Bottom spacing for tab bar */}
        <View style={styles.bottomSpacer} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.xl,
  },
  profileInfo: {
    flex: 1,
    marginLeft: spacing.base,
  },
  editBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    borderWidth: 1,
    borderColor: colors.accent.gold,
  },
  logoutContainer: {
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  bottomSpacer: {
    height: spacing['5xl'],
  },
});
