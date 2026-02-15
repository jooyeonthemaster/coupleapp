import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  FadeIn as ReanimatedFadeIn,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { PressableScale } from '@components/animated/PressableScale';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { typography } from '@theme/typography';
import { shadows } from '@theme/shadows';
import { lightImpact } from '@lib/utils/haptics';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useTranslation } from 'react-i18next';

interface PetChatMessage {
  id: string;
  sender: 'user' | 'pet';
  text: string;
  timestamp: Date;
}

const FALLBACK_RESPONSES = [
  'That sounds wonderful! I can feel the love between you two \uD83D\uDC96',
  'Meow~ You know what would be nice? A little date night! \u2728',
  'I think your partner would love to hear that! Tell them! \uD83D\uDE3A',
  'Purrrr... I love when you share your feelings with me \uD83E\uDE77',
  'Hmm, have you tried talking about it together? Communication is key! \uD83D\uDCAC',
];

function TypingIndicator() {
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    dot1.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 300 }),
        withTiming(0, { duration: 300 }),
      ),
      -1,
      false,
    );
    dot2.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 150 }),
        withTiming(-4, { duration: 300 }),
        withTiming(0, { duration: 300 }),
      ),
      -1,
      false,
    );
    dot3.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 300 }),
        withTiming(-4, { duration: 300 }),
        withTiming(0, { duration: 300 }),
      ),
      -1,
      false,
    );
  }, [dot1, dot2, dot3]);

  const d1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: dot1.value }],
  }));
  const d2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: dot2.value }],
  }));
  const d3Style = useAnimatedStyle(() => ({
    transform: [{ translateY: dot3.value }],
  }));

  return (
    <View style={typingStyles.container}>
      <View style={typingStyles.avatar}>
        <Text style={typingStyles.avatarEmoji}>{'\uD83D\uDC31'}</Text>
      </View>
      <View style={typingStyles.bubble}>
        <View style={typingStyles.dots}>
          <Animated.View style={[typingStyles.dot, d1Style]} />
          <Animated.View style={[typingStyles.dot, d2Style]} />
          <Animated.View style={[typingStyles.dot, d3Style]} />
        </View>
      </View>
    </View>
  );
}

const typingStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 18,
  },
  bubble: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    borderBottomLeftRadius: borders.radius.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.neutral.gray400,
  },
});

function MessageBubble({ message }: { message: PetChatMessage }) {
  const isUser = message.sender === 'user';

  return (
    <Animated.View
      entering={ReanimatedFadeIn.duration(300)}
      style={[
        bubbleStyles.row,
        isUser ? bubbleStyles.rowUser : bubbleStyles.rowPet,
      ]}
    >
      {!isUser && (
        <View style={bubbleStyles.avatar}>
          <Text style={bubbleStyles.avatarEmoji}>{'\uD83D\uDC31'}</Text>
        </View>
      )}

      <View
        style={[
          bubbleStyles.bubble,
          isUser ? bubbleStyles.bubbleUser : bubbleStyles.bubblePet,
        ]}
      >
        <Text
          variant="body"
          color={isUser ? colors.neutral.white : colors.neutral.cream}
          style={bubbleStyles.messageText}
        >
          {message.text}
        </Text>
        <Text
          variant="caption"
          color={isUser ? colors.neutral.white + 'AA' : colors.neutral.gray400}
          style={bubbleStyles.time}
        >
          {message.timestamp.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
    </Animated.View>
  );
}

const bubbleStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    marginBottom: spacing.sm,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowPet: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 18,
  },
  bubble: {
    maxWidth: '75%',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderRadius: borders.radius.lg,
  },
  bubbleUser: {
    backgroundColor: colors.accent.gold,
    borderBottomRightRadius: borders.radius.sm,
  },
  bubblePet: {
    backgroundColor: colors.primary.navyMedium,
    borderBottomLeftRadius: borders.radius.sm,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
  },
  messageText: {
    lineHeight: 22,
  },
  time: {
    marginTop: spacing.xs,
    textAlign: 'right',
  },
});

export default function PetChatScreen() {
  const { t } = useTranslation();
  const session = useAuthStore((s) => s.session);
  const couple = useCoupleStore((s) => s.couple);
  const userId = session?.user?.id ?? '';
  const coupleId = couple?.id ?? '';

  const [messages, setMessages] = useState<PetChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID?.() ?? `session-${Date.now()}`);
  const flatListRef = useRef<FlatList>(null);
  const chatHistoryRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);

  // Load recent conversation history on mount
  useEffect(() => {
    if (!coupleId) return;
    (async () => {
      const { data } = await supabase
        .from('pet_conversations')
        .select('role, content, created_at')
        .eq('couple_id', coupleId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (data && data.length > 0) {
        const history = data.reverse().map((msg) => ({
          id: msg.created_at,
          sender: msg.role === 'user' ? 'user' as const : 'pet' as const,
          text: msg.content,
          timestamp: new Date(msg.created_at),
        }));
        setMessages(history);
        chatHistoryRef.current = data.reverse().map((msg) => ({
          role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
          content: msg.content,
        }));
      } else {
        // First visit greeting
        setMessages([{
          id: 'greeting',
          sender: 'pet',
          text: t('pet.greetingMessage', 'Meow! I missed you! How are you today? \uD83D\uDE3A'),
          timestamp: new Date(),
        }]);
      }
    })();
  }, [coupleId, t]);

  const handleSend = useCallback(async () => {
    if (!inputText.trim()) return;

    lightImpact();
    const userText = inputText.trim();

    const userMsg: PetChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Update chat history for context
    chatHistoryRef.current.push({ role: 'user', content: userText });

    try {
      // Call the pet-chat Edge Function
      const { data, error } = await supabase.functions.invoke('pet-chat', {
        body: {
          coupleId,
          userId,
          sessionId,
          message: userText,
          language: t('common.langCode', 'en'),
          history: chatHistoryRef.current.slice(-8),
        },
      });

      setIsTyping(false);

      const responseText = error
        ? FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)]
        : data?.content ?? data?.message ?? FALLBACK_RESPONSES[0];

      chatHistoryRef.current.push({ role: 'assistant', content: responseText });

      const petResponse: PetChatMessage = {
        id: `pet-${Date.now()}`,
        sender: 'pet',
        text: responseText,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, petResponse]);
    } catch {
      setIsTyping(false);
      const fallback = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
      chatHistoryRef.current.push({ role: 'assistant', content: fallback });
      setMessages((prev) => [...prev, {
        id: `pet-${Date.now()}`,
        sender: 'pet',
        text: fallback,
        timestamp: new Date(),
      }]);
    }
  }, [inputText, coupleId, userId, sessionId, t]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/(tabs)');
    }
  }, []);

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backArrow}>{'\u2190'}</Text>
          </Pressable>
          <View style={styles.headerInfo}>
            <Text style={styles.headerEmoji}>{'\uD83D\uDC31'}</Text>
            <View>
              <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                Mochi
              </Text>
              <Text variant="caption" color={colors.accent.jade}>
                Online
              </Text>
            </View>
          </View>
          <View style={styles.headerRight} />
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          onLayout={() =>
            flatListRef.current?.scrollToEnd({ animated: false })
          }
          ListFooterComponent={isTyping ? <TypingIndicator /> : null}
          showsVerticalScrollIndicator={false}
        />

        {/* Input */}
        <View style={styles.inputContainer}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Talk to Mochi..."
              placeholderTextColor={colors.neutral.gray400}
              selectionColor={colors.accent.gold}
              cursorColor={colors.accent.gold}
              multiline
              maxLength={500}
              returnKeyType="default"
              accessibilityLabel="Message input"
            />
            <PressableScale
              onPress={handleSend}
              disabled={!inputText.trim()}
              style={StyleSheet.flatten([
                styles.sendButton,
                !inputText.trim() && styles.sendButtonDisabled,
              ]) as ViewStyle}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Text style={styles.sendIcon}>{'\u2191'}</Text>
            </PressableScale>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray300 + '50',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '60',
  },
  backArrow: {
    fontSize: 20,
    color: colors.neutral.gray500,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginLeft: spacing.md,
  },
  headerEmoji: {
    fontSize: 28,
  },
  headerRight: {
    width: 40,
  },
  messageList: {
    paddingVertical: spacing.base,
  },
  inputContainer: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.gray300 + '50',
    backgroundColor: colors.primary.navy,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
  },
  textInput: {
    flex: 1,
    color: colors.neutral.cream,
    fontSize: typography.size.base,
    fontFamily: typography.fontFamily.regular,
    maxHeight: 100,
    paddingVertical: spacing.sm,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.neutral.gray300,
  },
  sendIcon: {
    fontSize: 18,
    color: colors.neutral.white,
    fontWeight: '700',
  },
});
