import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from './client';

type ChangeEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*';

interface SubscriptionConfig<T extends Record<string, unknown>> {
  channelName: string;
  table: string;
  schema?: string;
  event?: ChangeEvent;
  filter?: string;
  onInsert?: (payload: T) => void;
  onUpdate?: (payload: { new: T; old: T }) => void;
  onDelete?: (payload: T) => void;
  onChange?: (payload: RealtimePostgresChangesPayload<T>) => void;
}

const activeChannels = new Map<string, RealtimeChannel>();

export function subscribeToChannel<T extends Record<string, unknown>>(
  config: SubscriptionConfig<T>,
): RealtimeChannel {
  const {
    channelName,
    table,
    schema = 'public',
    event = '*',
    filter,
    onInsert,
    onUpdate,
    onDelete,
    onChange,
  } = config;

  const existingChannel = activeChannels.get(channelName);
  if (existingChannel) {
    existingChannel.unsubscribe();
    activeChannels.delete(channelName);
  }

  const channelConfig: {
    event: ChangeEvent;
    schema: string;
    table: string;
    filter?: string;
  } = {
    event,
    schema,
    table,
  };

  if (filter) {
    channelConfig.filter = filter;
  }

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes' as const,
      channelConfig,
      (payload: RealtimePostgresChangesPayload<T>) => {
        onChange?.(payload);

        switch (payload.eventType) {
          case 'INSERT':
            onInsert?.(payload.new as T);
            break;
          case 'UPDATE':
            onUpdate?.({
              new: payload.new as T,
              old: payload.old as T,
            });
            break;
          case 'DELETE':
            onDelete?.(payload.old as T);
            break;
        }
      },
    )
    .subscribe();

  activeChannels.set(channelName, channel);
  return channel;
}

export function unsubscribeFromChannel(channelName: string): void {
  const channel = activeChannels.get(channelName);
  if (channel) {
    channel.unsubscribe();
    activeChannels.delete(channelName);
  }
}

export function unsubscribeAll(): void {
  for (const [name, channel] of activeChannels) {
    channel.unsubscribe();
    activeChannels.delete(name);
  }
}

export function subscribeToChatMessages(
  coupleId: string,
  callbacks: {
    onNewMessage?: (message: Record<string, unknown>) => void;
    onMessageUpdate?: (payload: { new: Record<string, unknown>; old: Record<string, unknown> }) => void;
  },
): RealtimeChannel {
  return subscribeToChannel({
    channelName: `chat:${coupleId}`,
    table: 'chat_messages',
    filter: `couple_id=eq.${coupleId}`,
    onInsert: callbacks.onNewMessage,
    onUpdate: callbacks.onMessageUpdate,
  });
}

export function subscribeToCouple(
  coupleId: string,
  onChange: (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => void,
): RealtimeChannel {
  return subscribeToChannel({
    channelName: `couple:${coupleId}`,
    table: 'couples',
    filter: `id=eq.${coupleId}`,
    onChange,
  });
}
