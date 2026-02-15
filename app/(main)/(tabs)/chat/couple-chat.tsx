import React, { useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@components/layout/Screen';
import { KeyboardAvoid } from '@components/layout/KeyboardAvoid';
import { Text } from '@components/ui/Text';
import { Avatar } from '@components/ui/Avatar';
import { MessageList } from '@features/communication/components/MessageList';
import { ChatInput } from '@features/communication/components/ChatInput';
import { useRealtimeChat } from '@features/communication/hooks/useRealtimeChat';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';

export default function CoupleChatScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const partner = useCoupleStore((s) => s.partner);
  const userId = user?.id ?? '';

  const {
    messages,
    sendMessage,
    isSending,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPartnerTyping,
  } = useRealtimeChat();

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, fetchNextPage]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <KeyboardAvoid keyboardVerticalOffset={0}>
        <View style={styles.container}>
          {/* Chat Header */}
          <View style={styles.header}>
            <Pressable
              onPress={handleBack}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={12}
            >
              <Text variant="h3" color={colors.neutral.cream}>
                {'\u2039'}
              </Text>
            </Pressable>

            <View style={styles.headerCenter}>
              <Avatar
                source={partner?.avatar_url ?? undefined}
                name={partner?.name ?? 'Partner'}
                size="sm"
                showBorder
                borderColor={colors.accent.jade}
              />
              <View style={styles.headerInfo}>
                <Text
                  variant="body"
                  weight="semiBold"
                  color={colors.neutral.cream}
                  numberOfLines={1}
                >
                  {partner?.nickname || partner?.name || 'Partner'}
                </Text>
                {isPartnerTyping ? (
                  <Text variant="caption" color={colors.accent.jade}>
                    typing...
                  </Text>
                ) : (
                  <View style={styles.onlineIndicator}>
                    <View style={styles.onlineDot} />
                    <Text variant="caption" color={colors.neutral.gray400}>
                      Online
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Right spacer to center the header content */}
            <View style={styles.headerSpacer} />
          </View>

          {/* Message List */}
          <MessageList
            messages={messages}
            currentUserId={userId}
            partnerName={partner?.name ?? undefined}
            partnerAvatar={partner?.avatar_url}
            isLoading={isLoading}
            isFetchingMore={isFetchingNextPage}
            hasMore={hasNextPage}
            onLoadMore={handleLoadMore}
          />

          {/* Input Bar */}
          <ChatInput
            onSend={sendMessage}
            isSending={isSending}
            placeholder={`Message ${partner?.nickname || partner?.name || 'partner'}...`}
          />
        </View>
      </KeyboardAvoid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary.navy,
    borderBottomWidth: borders.width.thin,
    borderBottomColor: `${colors.neutral.gray600}40`,
    ...shadows.sm,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.sm,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  headerSpacer: {
    width: 36,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent.jade,
  },
});
