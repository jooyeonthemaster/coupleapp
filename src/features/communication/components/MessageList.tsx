import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  View,
  StyleSheet,
  ActivityIndicator,
  ListRenderItemInfo,
} from 'react-native';
import { Text } from '@components/ui/Text';
import { FadeIn } from '@components/animated/FadeIn';
import { ChatBubble } from './ChatBubble';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import type { ChatMessage } from '@lib/types/communication';

interface MessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  partnerName?: string;
  partnerAvatar?: string | null;
  petName?: string;
  isLoading: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
}

interface MessageItem {
  type: 'message' | 'dateSeparator';
  key: string;
  message?: ChatMessage;
  dateLabel?: string;
}

function formatDateSeparator(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function getDateKey(dateString: string): string {
  return new Date(dateString).toISOString().split('T')[0];
}

export function MessageList({
  messages,
  currentUserId,
  partnerName,
  partnerAvatar,
  petName = 'Mochi',
  isLoading,
  isFetchingMore,
  hasMore,
  onLoadMore,
}: MessageListProps) {
  // Insert date separators between messages from different days
  // Messages arrive newest-first (inverted list), so we iterate in order
  const items: MessageItem[] = useMemo(() => {
    if (messages.length === 0) return [];

    const result: MessageItem[] = [];
    let prevDateKey = '';

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const dateKey = getDateKey(msg.created_at);

      // In inverted list, "previous" in render means the message below
      // We add separator when the date changes
      if (dateKey !== prevDateKey) {
        result.push({
          type: 'dateSeparator',
          key: `sep-${dateKey}`,
          dateLabel: formatDateSeparator(msg.created_at),
        });
        prevDateKey = dateKey;
      }

      result.push({
        type: 'message',
        key: msg.id,
        message: msg,
      });
    }

    return result;
  }, [messages]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<MessageItem>) => {
      if (item.type === 'dateSeparator') {
        return (
          <View style={styles.dateSeparator}>
            <View style={styles.dateLine} />
            <Text
              variant="caption"
              color={colors.neutral.gray300}
              style={styles.dateText}
            >
              {item.dateLabel}
            </Text>
            <View style={styles.dateLine} />
          </View>
        );
      }

      const msg = item.message!;
      const isCurrentUser = msg.sender_id === currentUserId;
      const isPet = msg.message_type === 'system';

      return (
        <ChatBubble
          message={msg}
          isCurrentUser={isCurrentUser}
          isPetMessage={isPet}
          showReadReceipt={isCurrentUser}
          petName={petName}
          partnerName={partnerName}
          partnerAvatar={partnerAvatar}
        />
      );
    },
    [currentUserId, petName, partnerName, partnerAvatar],
  );

  const keyExtractor = useCallback(
    (item: MessageItem) => item.key,
    [],
  );

  const renderFooter = useCallback(() => {
    if (!isFetchingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={colors.accent.gold} />
      </View>
    );
  }, [isFetchingMore]);

  const handleEndReached = useCallback(() => {
    if (hasMore && !isFetchingMore) {
      onLoadMore();
    }
  }, [hasMore, isFetchingMore, onLoadMore]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.accent.gold} />
        <Text
          variant="bodySmall"
          color={colors.neutral.gray300}
          style={styles.loadingText}
        >
          Loading messages...
        </Text>
      </View>
    );
  }

  if (messages.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <FadeIn>
          <View style={styles.emptyState}>
            <Text
              variant="h3"
              color={colors.accent.gold}
              align="center"
              style={styles.emptyTitle}
            >
              Start Your Conversation
            </Text>
            <Text
              variant="body"
              color={colors.neutral.gray300}
              align="center"
            >
              Send your first message to your partner. Every great love story begins with a simple hello.
            </Text>
          </View>
        </FadeIn>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      inverted
      style={styles.list}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.3}
      ListFooterComponent={renderFooter}
      maintainVisibleContentPosition={{
        minIndexForVisible: 0,
      }}
      maxToRenderPerBatch={20}
      windowSize={15}
      removeClippedSubviews
      accessibilityRole="list"
      accessibilityLabel="Chat messages"
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.primary.navy,
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary.navy,
    paddingHorizontal: spacing['2xl'],
  },
  loadingText: {
    marginTop: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    marginBottom: spacing.md,
  },
  dateSeparator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  dateLine: {
    flex: 1,
    height: 0.5,
    backgroundColor: `${colors.neutral.gray600}60`,
  },
  dateText: {
    marginHorizontal: spacing.md,
  },
  loadingMore: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
});
