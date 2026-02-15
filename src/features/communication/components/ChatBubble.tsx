import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
  FadeInUp,
} from 'react-native-reanimated';
import { Text } from '@components/ui/Text';
import { Avatar } from '@components/ui/Avatar';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';

interface ChatBubbleProps {
  message: {
    id: string;
    content: string;
    sender_id: string;
    message_type: string;
    is_read: boolean;
    created_at: string;
  };
  isCurrentUser: boolean;
  isPetMessage?: boolean;
  showReadReceipt?: boolean;
  timestamp?: string;
  petName?: string;
  partnerName?: string;
  partnerAvatar?: string | null;
}

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

export function ChatBubble({
  message,
  isCurrentUser,
  isPetMessage = false,
  showReadReceipt = false,
  petName = 'Mochi',
  partnerName,
  partnerAvatar,
}: ChatBubbleProps) {
  const timeDisplay = useMemo(
    () => formatTime(message.created_at),
    [message.created_at],
  );

  // Pet interjection message: centered, special styling
  if (isPetMessage) {
    return (
      <Animated.View
        entering={FadeInUp.duration(400).springify()}
        style={styles.petContainer}
      >
        <View style={styles.petAvatarRow}>
          <Avatar name={petName} size="sm" borderColor={colors.accent.jade} showBorder />
        </View>
        <View style={styles.petBubble}>
          <Text
            variant="bodySmall"
            color={colors.accent.jade}
            style={styles.petText}
          >
            {message.content}
          </Text>
        </View>
        <Text
          variant="caption"
          color={colors.neutral.gray400}
          align="center"
          style={styles.petTimestamp}
        >
          {petName} -- {timeDisplay}
        </Text>
      </Animated.View>
    );
  }

  // Current user message: right-aligned, warm gold tones
  if (isCurrentUser) {
    return (
      <Animated.View
        entering={FadeInRight.duration(300).springify()}
        style={styles.currentUserRow}
      >
        <View style={styles.currentUserBubble}>
          <Text
            variant="body"
            color={colors.neutral.white}
            style={styles.messageText}
          >
            {message.content}
          </Text>
        </View>
        <View style={styles.metaRowRight}>
          {showReadReceipt && message.is_read && (
            <Text variant="caption" color={colors.accent.gold} style={styles.readReceipt}>
              {'\u2713\u2713'}
            </Text>
          )}
          {showReadReceipt && !message.is_read && (
            <Text variant="caption" color={colors.neutral.gray400} style={styles.readReceipt}>
              {'\u2713'}
            </Text>
          )}
          <Text variant="caption" color={colors.neutral.gray400}>
            {timeDisplay}
          </Text>
        </View>
      </Animated.View>
    );
  }

  // Partner message: left-aligned, dark navy tones
  return (
    <Animated.View
      entering={FadeInLeft.duration(300).springify()}
      style={styles.partnerRow}
    >
      <Avatar
        source={partnerAvatar ?? undefined}
        name={partnerName ?? 'Partner'}
        size="sm"
        style={styles.partnerAvatar}
      />
      <View style={styles.partnerBubbleColumn}>
        <View style={styles.partnerBubble}>
          <Text
            variant="body"
            color={colors.neutral.cream}
            style={styles.messageText}
          >
            {message.content}
          </Text>
        </View>
        <Text
          variant="caption"
          color={colors.neutral.gray400}
          style={styles.partnerTimestamp}
        >
          {timeDisplay}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Current user (right-aligned, gold)
  currentUserRow: {
    alignSelf: 'flex-end',
    maxWidth: '78%',
    marginBottom: spacing.sm,
    marginRight: spacing.md,
    marginLeft: spacing['3xl'],
  },
  currentUserBubble: {
    backgroundColor: colors.accent.gold,
    borderRadius: borders.radius.lg,
    borderBottomRightRadius: borders.radius.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    ...shadows.sm,
  },
  metaRowRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  readReceipt: {
    fontSize: typography.size.xs,
  },

  // Partner (left-aligned, navy)
  partnerRow: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    maxWidth: '78%',
    marginBottom: spacing.sm,
    marginLeft: spacing.md,
    marginRight: spacing['3xl'],
  },
  partnerAvatar: {
    marginTop: spacing.xs,
  },
  partnerBubbleColumn: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  partnerBubble: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    borderBottomLeftRadius: borders.radius.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderWidth: borders.width.thin,
    borderColor: `${colors.neutral.gray600}80`,
  },
  partnerTimestamp: {
    marginTop: spacing.xs,
  },

  // Pet message (centered)
  petContainer: {
    alignSelf: 'center',
    alignItems: 'center',
    maxWidth: '70%',
    marginVertical: spacing.md,
    paddingHorizontal: spacing.base,
  },
  petAvatarRow: {
    marginBottom: spacing.xs,
  },
  petBubble: {
    backgroundColor: `${colors.accent.jade}15`,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    borderColor: `${colors.accent.jade}40`,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderStyle: 'dashed' as ViewStyle['borderStyle'],
  },
  petText: {
    fontStyle: 'italic',
    textAlign: 'center',
  },
  petTimestamp: {
    marginTop: spacing.xs,
  },

  // Shared
  messageText: {
    lineHeight: typography.size.base * typography.lineHeight.normal,
  },
});
