import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { SettingsSection } from '@features/settings/components/SettingsSection';
import { SettingsItem } from '@features/settings/components/SettingsItem';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';

interface NotificationPreferences {
  masterEnabled: boolean;
  morningFortune: boolean;
  eveningQuestion: boolean;
  chatMessages: boolean;
  partnerActivity: boolean;
}

// Map preference keys to DB column names
const PREF_DB_COLUMNS: Record<keyof NotificationPreferences, string> = {
  masterEnabled: 'notify_enabled',
  morningFortune: 'notify_morning_fortune',
  eveningQuestion: 'notify_evening_question',
  chatMessages: 'notify_chat_messages',
  partnerActivity: 'notify_partner_activity',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);

  const [prefs, setPrefs] = useState<NotificationPreferences>({
    masterEnabled: true,
    morningFortune: true,
    eveningQuestion: true,
    chatMessages: true,
    partnerActivity: false,
  });

  // Load saved preferences from profile
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('profiles')
      .select('notify_enabled, notify_morning_fortune, notify_evening_question, notify_chat_messages, notify_partner_activity')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setPrefs({
            masterEnabled: data.notify_enabled ?? true,
            morningFortune: data.notify_morning_fortune ?? true,
            eveningQuestion: data.notify_evening_question ?? true,
            chatMessages: data.notify_chat_messages ?? true,
            partnerActivity: data.notify_partner_activity ?? false,
          });
        }
      });
  }, [session?.user?.id]);

  const persistPrefs = useCallback(
    async (updated: NotificationPreferences) => {
      if (!session?.user?.id) return;
      const dbPayload: Record<string, boolean> = {};
      for (const [key, col] of Object.entries(PREF_DB_COLUMNS)) {
        dbPayload[col] = updated[key as keyof NotificationPreferences];
      }
      await supabase.from('profiles').update(dbPayload).eq('id', session.user.id);
    },
    [session?.user?.id],
  );

  const updatePref = useCallback(
    (key: keyof NotificationPreferences, value: boolean) => {
      setPrefs((prev) => {
        let updated = { ...prev, [key]: value };

        // If master is turned off, disable all sub-toggles
        if (key === 'masterEnabled' && !value) {
          updated = {
            masterEnabled: false,
            morningFortune: false,
            eveningQuestion: false,
            chatMessages: false,
            partnerActivity: false,
          };
        }

        // If a sub-toggle is turned on but master is off, enable master too
        if (key !== 'masterEnabled' && value && !prev.masterEnabled) {
          updated.masterEnabled = true;
        }

        // Persist to Supabase
        persistPrefs(updated);

        return updated;
      });
    },
    [persistPrefs],
  );

  const handleRequestPermission = useCallback(async () => {
    try {
      // TODO: Request push notification permission
      // const { status } = await Notifications.requestPermissionsAsync();
      // if (status !== 'granted') {
      //   Alert.alert(
      //     'Permission Denied',
      //     'Enable notifications in your device settings to receive alerts.',
      //   );
      // }
      Alert.alert(
        'Notifications',
        'Push notification permission will be requested when the feature is connected.',
      );
    } catch {
      Alert.alert('Error', 'Failed to request notification permission.');
    }
  }, []);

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
          Notifications
        </Text>
        <View style={styles.topBarSpacer} />
      </View>

      <View style={styles.container}>
        {/* Master Toggle */}
        <SettingsSection title="GENERAL">
          <SettingsItem
            icon="notifications-outline"
            iconColor={colors.accent.gold}
            label="Push Notifications"
            description="Enable all push notifications"
            variant="toggle"
            value={prefs.masterEnabled}
            onValueChange={(v) => updatePref('masterEnabled', v)}
            showDivider={false}
          />
        </SettingsSection>

        {/* Individual Toggles */}
        <SettingsSection title="NOTIFICATION TYPES">
          <SettingsItem
            icon="sunny-outline"
            iconColor={colors.accent.goldDark}
            label="Morning Fortune"
            description="Daily fortune notification at 8:00 AM"
            variant="toggle"
            value={prefs.morningFortune}
            onValueChange={(v) => updatePref('morningFortune', v)}
            showDivider
          />
          <SettingsItem
            icon="moon-outline"
            iconColor={colors.accent.roseDark}
            label="Evening Question"
            description="Daily question reminder at 8:00 PM"
            variant="toggle"
            value={prefs.eveningQuestion}
            onValueChange={(v) => updatePref('eveningQuestion', v)}
            showDivider
          />
          <SettingsItem
            icon="chatbubble-outline"
            iconColor={colors.accent.jade}
            label="Chat Messages"
            description="When your partner sends a message"
            variant="toggle"
            value={prefs.chatMessages}
            onValueChange={(v) => updatePref('chatMessages', v)}
            showDivider
          />
          <SettingsItem
            icon="heart-outline"
            iconColor={colors.accent.rose}
            label="Partner Activity"
            description="When your partner writes a diary entry or answers a question"
            variant="toggle"
            value={prefs.partnerActivity}
            onValueChange={(v) => updatePref('partnerActivity', v)}
            showDivider={false}
          />
        </SettingsSection>

        {/* Permission reminder */}
        <View style={styles.permissionNote}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={colors.neutral.gray400}
          />
          <Text
            variant="caption"
            color={colors.neutral.gray400}
            style={styles.permissionText}
          >
            Make sure notifications are enabled in your device settings.
            If you are not receiving notifications, tap below to re-request permission.
          </Text>
        </View>

        <Pressable
          onPress={handleRequestPermission}
          style={styles.permissionButton}
          accessibilityLabel="Request notification permission"
        >
          <Text variant="bodySmall" color={colors.accent.gold} weight="semiBold">
            Request Permission
          </Text>
        </Pressable>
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
  permissionNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  permissionText: {
    flex: 1,
    lineHeight: 18,
  },
  permissionButton: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
});
