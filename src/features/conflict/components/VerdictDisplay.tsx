import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
  Easing,
  interpolate,
  FadeIn as RFadeIn,
  SlideInDown,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Button } from '@components/ui/Button';
import type { Conflict } from '@lib/types/communication';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface VerdictDisplayProps {
  conflict: Conflict;
  plaintiffName: string;
  defendantName: string;
  plaintiffAvatar?: string;
  defendantAvatar?: string;
  currentUserId: string;
  onRetrial?: () => void;
  retrialLoading?: boolean;
}

function parseVerdict(verdict: string | null): {
  summary: string;
  plaintiffAnalysis: string;
  defendantAnalysis: string;
  resolution: string;
} {
  if (!verdict) {
    return {
      summary: 'No verdict available.',
      plaintiffAnalysis: '',
      defendantAnalysis: '',
      resolution: '',
    };
  }

  // Try to parse JSON verdict from API
  try {
    const parsed = JSON.parse(verdict);
    return {
      summary: parsed.summary ?? verdict,
      plaintiffAnalysis: parsed.plaintiff_analysis ?? '',
      defendantAnalysis: parsed.defendant_analysis ?? '',
      resolution: parsed.resolution ?? '',
    };
  } catch {
    // Plain text verdict - split into sections heuristically
    const lines = verdict.split('\n').filter(Boolean);
    return {
      summary: lines[0] ?? verdict,
      plaintiffAnalysis: lines[1] ?? '',
      defendantAnalysis: lines[2] ?? '',
      resolution: lines[3] ?? '',
    };
  }
}

function getWinnerLabel(
  winnerId: string | null,
  currentUserId: string,
  plaintiffId: string,
  defendantId: string,
  plaintiffName: string,
  defendantName: string,
): { label: string; color: string; icon: keyof typeof Ionicons.glyphMap } {
  if (!winnerId) {
    return {
      label: 'Undecided',
      color: colors.neutral.gray300,
      icon: 'help-circle-outline',
    };
  }
  if (winnerId === 'both') {
    return {
      label: 'Both Have Valid Points',
      color: colors.accent.gold,
      icon: 'ribbon-outline',
    };
  }
  if (winnerId === 'neither') {
    return {
      label: 'Neither Side Prevails',
      color: colors.neutral.gray300,
      icon: 'close-circle-outline',
    };
  }
  const isPlaintiffWinner = winnerId === plaintiffId;
  const winnerName = isPlaintiffWinner ? plaintiffName : defendantName;
  const isCurrentUser = winnerId === currentUserId;
  return {
    label: isCurrentUser ? `You Win, ${winnerName}!` : `${winnerName} Wins`,
    color: isCurrentUser ? colors.accent.jade : colors.accent.rose,
    icon: 'trophy',
  };
}

export function VerdictDisplay({
  conflict,
  plaintiffName,
  defendantName,
  plaintiffAvatar,
  defendantAvatar,
  currentUserId,
  onRetrial,
  retrialLoading = false,
}: VerdictDisplayProps) {
  const [revealed, setRevealed] = useState(false);
  const curtainLeft = useSharedValue(0);
  const curtainRight = useSharedValue(0);
  const scaleGlow = useSharedValue(0);
  const scalesRotation = useSharedValue(0);

  const verdict = parseVerdict(conflict.verdict);
  const winner = getWinnerLabel(
    conflict.verdict_winner_id,
    currentUserId,
    conflict.plaintiff_id,
    conflict.defendant_id,
    plaintiffName,
    defendantName,
  );

  useEffect(() => {
    // Dramatic reveal sequence
    // 1. Scales deliberate by rocking back and forth
    scalesRotation.value = withSequence(
      withTiming(15, { duration: 400, easing: Easing.inOut(Easing.ease) }),
      withTiming(-15, { duration: 400, easing: Easing.inOut(Easing.ease) }),
      withTiming(10, { duration: 300, easing: Easing.inOut(Easing.ease) }),
      withTiming(-10, { duration: 300, easing: Easing.inOut(Easing.ease) }),
      withTiming(0, { duration: 300, easing: Easing.out(Easing.ease) }),
    );

    // 2. Curtains open
    curtainLeft.value = withDelay(
      1400,
      withTiming(-SCREEN_WIDTH / 2, {
        duration: 800,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
    );
    curtainRight.value = withDelay(
      1400,
      withTiming(SCREEN_WIDTH / 2, {
        duration: 800,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
    );

    // 3. Glow effect appears
    scaleGlow.value = withDelay(
      2000,
      withSpring(1, { damping: 8, stiffness: 100 }),
    );

    const timer = setTimeout(() => setRevealed(true), 2200);
    return () => clearTimeout(timer);
  }, [curtainLeft, curtainRight, scaleGlow, scalesRotation]);

  const leftCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: curtainLeft.value }],
  }));

  const rightCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: curtainRight.value }],
  }));

  const scalesStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${scalesRotation.value}deg` }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scaleGlow.value, [0, 1], [0, 1]),
    transform: [{ scale: scaleGlow.value }],
  }));

  return (
    <View style={styles.container}>
      {/* Scales of Justice animation */}
      <Animated.View style={[styles.scalesContainer, scalesStyle]}>
        <Ionicons
          name="scale-outline"
          size={64}
          color={colors.accent.gold}
        />
      </Animated.View>

      {/* Curtain overlay */}
      {!revealed && (
        <View style={styles.curtainContainer} pointerEvents="none">
          <Animated.View style={[styles.curtainLeft, leftCurtainStyle]} />
          <Animated.View style={[styles.curtainRight, rightCurtainStyle]} />
        </View>
      )}

      {/* Glow ring behind winner */}
      <Animated.View style={[styles.glowRing, glowStyle]}>
        <View
          style={[styles.glowInner, { backgroundColor: `${winner.color}20` }]}
        />
      </Animated.View>

      {/* Winner announcement */}
      {revealed && (
        <Animated.View
          entering={RFadeIn.duration(600).delay(0)}
          style={styles.winnerSection}
        >
          <Ionicons name={winner.icon} size={40} color={winner.color} />
          <Text
            variant="h2"
            weight="bold"
            color={winner.color}
            align="center"
          >
            {winner.label}
          </Text>
        </Animated.View>
      )}

      {/* Verdict summary */}
      {revealed && (
        <Animated.View entering={SlideInDown.duration(500).delay(200)}>
          <Card variant="filled" padding="lg" style={styles.summaryCard}>
            <Text
              variant="h3"
              weight="semiBold"
              color={colors.neutral.cream}
              align="center"
            >
              {verdict.summary}
            </Text>
          </Card>
        </Animated.View>
      )}

      {/* Analysis sections */}
      {revealed && verdict.plaintiffAnalysis ? (
        <Animated.View entering={SlideInDown.duration(500).delay(400)}>
          <View style={styles.analysisSection}>
            <View style={styles.analysisHeader}>
              <Avatar
                source={plaintiffAvatar}
                name={plaintiffName}
                size="sm"
                showBorder
                borderColor={colors.accent.rose}
              />
              <Text variant="body" weight="semiBold" color={colors.accent.rose}>
                {plaintiffName}'s Side
              </Text>
            </View>
            <Text
              variant="bodySmall"
              color={colors.neutral.gray200}
              style={styles.analysisText}
            >
              {verdict.plaintiffAnalysis}
            </Text>
          </View>
        </Animated.View>
      ) : null}

      {revealed && verdict.defendantAnalysis ? (
        <Animated.View entering={SlideInDown.duration(500).delay(600)}>
          <View style={styles.analysisSection}>
            <View style={styles.analysisHeader}>
              <Avatar
                source={defendantAvatar}
                name={defendantName}
                size="sm"
                showBorder
                borderColor={colors.accent.jade}
              />
              <Text variant="body" weight="semiBold" color={colors.accent.jade}>
                {defendantName}'s Side
              </Text>
            </View>
            <Text
              variant="bodySmall"
              color={colors.neutral.gray200}
              style={styles.analysisText}
            >
              {verdict.defendantAnalysis}
            </Text>
          </View>
        </Animated.View>
      ) : null}

      {/* Resolution suggestion */}
      {revealed && verdict.resolution ? (
        <Animated.View entering={SlideInDown.duration(500).delay(800)}>
          <Card variant="outlined" padding="base" style={styles.resolutionCard}>
            <View style={styles.resolutionHeader}>
              <Ionicons
                name="bulb-outline"
                size={20}
                color={colors.accent.gold}
              />
              <Text
                variant="label"
                color={colors.accent.gold}
              >
                RESOLUTION SUGGESTION
              </Text>
            </View>
            <Text
              variant="body"
              color={colors.neutral.gray200}
              style={styles.resolutionText}
            >
              {verdict.resolution}
            </Text>
          </Card>
        </Animated.View>
      ) : null}

      {/* Retrial button */}
      {revealed && onRetrial && (
        <Animated.View entering={RFadeIn.duration(400).delay(1000)}>
          <Button
            variant="ghost"
            onPress={onRetrial}
            loading={retrialLoading}
            icon={
              <Ionicons
                name="refresh-outline"
                size={18}
                color={colors.accent.goldLight}
              />
            }
          >
            Request Retrial
          </Button>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  scalesContainer: {
    marginBottom: spacing.sm,
  },
  curtainContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 10,
  },
  curtainLeft: {
    flex: 1,
    backgroundColor: colors.primary.navy,
    borderRightWidth: 2,
    borderRightColor: colors.accent.gold,
  },
  curtainRight: {
    flex: 1,
    backgroundColor: colors.primary.navy,
    borderLeftWidth: 2,
    borderLeftColor: colors.accent.gold,
  },
  glowRing: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    width: 200,
    height: 200,
    borderRadius: 100,
    zIndex: 0,
  },
  glowInner: {
    flex: 1,
    borderRadius: 100,
  },
  winnerSection: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.lg,
    zIndex: 1,
  },
  summaryCard: {
    width: SCREEN_WIDTH - spacing['2xl'] * 2,
    ...shadows.lg,
  },
  analysisSection: {
    width: SCREEN_WIDTH - spacing['2xl'] * 2,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.sm,
  },
  analysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  analysisText: {
    lineHeight: 22,
  },
  resolutionCard: {
    width: SCREEN_WIDTH - spacing['2xl'] * 2,
    borderColor: `${colors.accent.gold}40`,
  },
  resolutionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  resolutionText: {
    lineHeight: 22,
  },
});
