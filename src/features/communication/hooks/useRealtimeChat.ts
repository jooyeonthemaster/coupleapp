import { useEffect, useCallback, useRef, useState } from 'react';
import { useQueryClient, useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { getChatMessages, sendMessage, markAsRead } from '@services/api/communicationApi';
import { subscribeToChatMessages, unsubscribeFromChannel } from '@services/supabase/realtime';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import type { ChatMessage, ChatMessageCreatePayload } from '@lib/types/communication';

const CHAT_QUERY_KEY = 'chat-messages';
const PAGE_SIZE = 50;

export function useRealtimeChat() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const coupleId = couple?.id ?? '';
  const userId = user?.id ?? '';
  const hasMarkedRead = useRef(false);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);

  // Paginated message fetching
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: [CHAT_QUERY_KEY, coupleId],
    queryFn: async ({ pageParam = 1 }) => {
      const result = await getChatMessages(coupleId, {
        page: pageParam,
        pageSize: PAGE_SIZE,
      });
      if (result.error) throw new Error(result.error.message);
      return result.data!;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!coupleId,
  });

  // Flatten pages into a single messages array (newest first)
  const messages: ChatMessage[] =
    data?.pages.flatMap((page) => page.data) ?? [];

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async (payload: ChatMessageCreatePayload) => {
      const result = await sendMessage(coupleId, userId, payload);
      if (result.error) throw new Error(result.error.message);
      return result.data!;
    },
    onSuccess: (newMessage) => {
      // Optimistically prepend the message into the first page
      queryClient.setQueryData(
        [CHAT_QUERY_KEY, coupleId],
        (old: typeof data) => {
          if (!old) return old;
          const pages = [...old.pages];
          if (pages.length > 0) {
            pages[0] = {
              ...pages[0],
              data: [newMessage, ...pages[0].data],
              count: pages[0].count + 1,
            };
          }
          return { ...old, pages };
        },
      );
    },
  });

  const handleSendMessage = useCallback(
    (text: string) => {
      if (!text.trim() || !coupleId || !userId) return;
      sendMutation.mutate({ content: text.trim() });
    },
    [coupleId, userId, sendMutation],
  );

  // Mark messages as read
  const markReadMutation = useMutation({
    mutationFn: async () => {
      const result = await markAsRead(coupleId, userId);
      if (result.error) throw new Error(result.error.message);
    },
  });

  const handleMarkAsRead = useCallback(() => {
    if (!coupleId || !userId || hasMarkedRead.current) return;
    hasMarkedRead.current = true;
    markReadMutation.mutate();
  }, [coupleId, userId, markReadMutation]);

  // Real-time subscription
  useEffect(() => {
    if (!coupleId) return;

    const channelName = `chat:${coupleId}`;

    subscribeToChatMessages(coupleId, {
      onNewMessage: (payload) => {
        const newMsg = payload as unknown as ChatMessage;
        // Only add if it was not sent by current user (already optimistically added)
        if (newMsg.sender_id !== userId) {
          queryClient.setQueryData(
            [CHAT_QUERY_KEY, coupleId],
            (old: typeof data) => {
              if (!old) return old;
              const pages = [...old.pages];
              if (pages.length > 0) {
                // Deduplicate
                const exists = pages[0].data.some((m) => m.id === newMsg.id);
                if (!exists) {
                  pages[0] = {
                    ...pages[0],
                    data: [newMsg, ...pages[0].data],
                    count: pages[0].count + 1,
                  };
                }
              }
              return { ...old, pages };
            },
          );
          // Mark partner messages as read
          hasMarkedRead.current = false;
          handleMarkAsRead();
        }
      },
      onMessageUpdate: (payload) => {
        const updated = payload.new as unknown as ChatMessage;
        queryClient.setQueryData(
          [CHAT_QUERY_KEY, coupleId],
          (old: typeof data) => {
            if (!old) return old;
            const pages = old.pages.map((page) => ({
              ...page,
              data: page.data.map((m) =>
                m.id === updated.id ? { ...m, ...updated } : m,
              ),
            }));
            return { ...old, pages };
          },
        );
      },
    });

    return () => {
      unsubscribeFromChannel(channelName);
    };
  }, [coupleId, userId, queryClient, handleMarkAsRead, data]);

  // Mark as read on mount
  useEffect(() => {
    if (messages.length > 0) {
      handleMarkAsRead();
    }
  }, [messages.length, handleMarkAsRead]);

  return {
    messages,
    sendMessage: handleSendMessage,
    isSending: sendMutation.isPending,
    isLoading,
    error: error ? (error as Error).message : null,
    fetchNextPage,
    hasNextPage: hasNextPage ?? false,
    isFetchingNextPage,
    refetch,
    isPartnerTyping,
  };
}
