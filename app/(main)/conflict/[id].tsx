import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  FadeIn as RFadeIn,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { FadeIn } from '@components/animated/FadeIn';
import { ArgumentInput } from '@features/conflict/components/ArgumentInput';
import { VerdictDisplay } from '@features/conflict/components/VerdictDisplay';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import {
  getConflicts,
  submitArgument,
  getVerdict,
  requestRetrial,
} from '@services/api/conflictApi';
import type { Conflict } from '@lib/types/communication';

export default function ConflictDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const partner = useCoupleStore((s) => s.partner);

  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [retrialLoading, setRetrialLoading] = useState(false);
  const [requestingVerdict, setRequestingVerdict] = useState(false);

  const fetchConflict = useCallback(async () => {
    if (!couple?.id || !id) return;
    const { data } = await getConflicts(couple.id);
    const found = data.find((c) => c.id === id);
    if (found) setConflict(found);
    setLoading(false);
  }, [couple?.id, id]);

  useEffect(() => {
    fetchConflict();
  }, [fetchConflict]);

  const currentUserId = user?.id ?? '';
  const isPlaintiff = conflict?.plaintiff_id === currentUserId;
  const isDefendant = conflict?.defendant_id === currentUserId;
  const userName = user?.nickname ?? user?.name ?? 'You';
  const partnerName = partner?.nickname ?? partner?.name ?? 'Partner';
  const plaintiffName = isPlaintiff ? userName : partnerName;
  const defendantName = isDefendant ? userName : partnerName;

  const needsMyArgument =
    conflict?.status === 'open' &&
    isDefendant &&
    !conflict.defendant_argument;

  const bothSubmitted =
    conflict?.status === 'open' &&
    !!conflict.plaintiff_argument &&
    !!conflict.defendant_argument;

  const handleSubmitArgument = useCallback(
    async (text: string, _emotion: string) => {
      if (!conflict?.id) return;
      setSubmitting(true);
      const role = isPlaintiff ? 'plaintiff' : 'defendant';
      const { error } = await submitArgument(conflict.id, role, {
        argument: text,
      });
      if (error) {
        Alert.alert('Error', error.message ?? 'Failed to submit argument.');
      } else {
        await fetchConflict();
      }
      setSubmitting(false);
    },
    [conflict?.id, isPlaintiff, fetchConflict],
  );

  const handleRequestVerdict = useCallback(async () => {
    if (!conflict?.id) return;
    setRequestingVerdict(true);
    const { data, error } = await getVerdict(conflict.id);
    if (error) {
      Alert.alert('Error', error.message ?? 'Failed to get verdict.');
    } else if (data) {
      setConflict(data);
    }
    setRequestingVerdict(false);
  }, [conflict?.id]);

  const handleRetrial = useCallback(async () => {
    if (!conflict?.id) return;
    setRetrialLoading(true);
    const { data, error } = await requestRetrial(conflict.id);
    if (error) {
      Alert.alert('Error', error.message ?? 'Failed to request retrial.');
    } else if (data) {
      setConflict(data);
    }
    setRetrialLoading(false);
  }, [conflict?.id]);

  if (loading) {
    return (
      <Screen edges={['top']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent.gold} />
        </View>
      </Screen>
    );
  }

  if (!conflict) {
    return (
      <Screen edges={['top']}>
        <View style={styles.centered}>
          <Text variant="h3" color={colors.neutral.gray400}>
            Conflict not found
          </Text>
          <Button variant="secondary" onPress={() => router.back()}>
            Go Back
          </Button>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top']} scrollable>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path d="M15 18l-6-6 6-6" stroke={colors.neutral.cream} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Pressable>
          <Text variant="h3" weight="bold" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>
            {conflict.title}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Status: Resolved - Show Verdict */}
        {conflict.status === 'resolved' && (
          <VerdictDisplay
            conflict={conflict}
            plaintiffName={plaintiffName}
            defendantName={defendantName}
            currentUserId={currentUserId}
            onRetrial={handleRetrial}
            retrialLoading={retrialLoading}
          />
        )}

        {/* Status: Deliberating - AI Thinking */}
        {conflict.status === 'deliberating' && (
          <FadeIn>
            <JudgingAnimation />
          </FadeIn>
        )}

        {/* Status: Open - Show progress */}
        {conflict.status === 'open' && (
          <View style={styles.openSection}>
            {/* Submissions status */}
            <FadeIn delay={100}>
              <Card variant="filled" padding="lg">
                <Text
                  variant="label"
                  color={colors.neutral.gray300}
                  style={styles.sectionTitle}
                >
                  CASE PROGRESS
                </Text>

                <View style={styles.progressRow}>
                  <SubmissionIndicator
                    name={plaintiffName}
                    role="Plaintiff"
                    submitted={!!conflict.plaintiff_argument}
                    color={colors.accent.rose}
                  />
                  <View style={styles.vsContainer}>
                    <Text
                      variant="caption"
                      weight="bold"
                      color={colors.neutral.gray500}
                    >
                      VS
                    </Text>
                  </View>
                  <SubmissionIndicator
                    name={defendantName}
                    role="Defendant"
                    submitted={!!conflict.defendant_argument}
                    color={colors.accent.jade}
                  />
                </View>
              </Card>
            </FadeIn>

            {/* Show existing argument if plaintiff */}
            {isPlaintiff && conflict.plaintiff_argument && (
              <FadeIn delay={200}>
                <Card variant="outlined" padding="base">
                  <Text
                    variant="label"
                    color={colors.accent.rose}
                    style={styles.argumentLabel}
                  >
                    YOUR ARGUMENT
                  </Text>
                  <Text variant="body" color={colors.neutral.gray200}>
                    {conflict.plaintiff_argument}
                  </Text>
                </Card>
              </FadeIn>
            )}

            {/* Waiting for partner */}
            {isPlaintiff && !conflict.defendant_argument && (
              <FadeIn delay={300}>
                <Card variant="outlined" padding="lg" style={styles.waitingCard}>
                  <Svg width={32} height={32} viewBox="0 0 24 24">
                    <Path d="M6 2h12M6 22h12M6 2v6l4 4-4 4v6M18 2v6l-4 4 4 4v6" stroke={colors.accent.gold} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </Svg>
                  <Text
                    variant="body"
                    weight="semiBold"
                    color={colors.neutral.cream}
                    align="center"
                  >
                    Waiting for {partnerName}'s response...
                  </Text>
                  <Text
                    variant="bodySmall"
                    color={colors.neutral.gray400}
                    align="center"
                  >
                    They've been notified about this case.
                  </Text>
                </Card>
              </FadeIn>
            )}

            {/* Defendant needs to submit */}
            {needsMyArgument && (
              <FadeIn delay={200}>
                <Card variant="outlined" padding="base" style={styles.partnerArgCard}>
                  <Text
                    variant="label"
                    color={colors.accent.rose}
                    style={styles.argumentLabel}
                  >
                    {plaintiffName}'S ARGUMENT
                  </Text>
                  <Text variant="body" color={colors.neutral.gray200}>
                    {conflict.plaintiff_argument}
                  </Text>
                </Card>
                <View style={styles.defendantInputSection}>
                  <Text variant="h3" weight="semiBold" align="center">
                    Your Turn to Respond
                  </Text>
                  <ArgumentInput
                    onSubmit={handleSubmitArgument}
                    loading={submitting}
                    placeholder="Share your side of the story..."
                  />
                </View>
              </FadeIn>
            )}

            {/* Both submitted - request verdict */}
            {bothSubmitted && (
              <FadeIn delay={200}>
                <Card variant="filled" padding="lg" style={styles.readyCard}>
                  <Svg width={40} height={40} viewBox="0 0 24 24">
                    <Circle cx={12} cy={12} r={10} stroke={colors.accent.jade} strokeWidth={1.5} fill="none" />
                    <Path d="M8 12l3 3 5-5" stroke={colors.accent.jade} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </Svg>
                  <Text
                    variant="h3"
                    weight="semiBold"
                    color={colors.neutral.cream}
                    align="center"
                  >
                    Both Sides Submitted
                  </Text>
                  <Text
                    variant="bodySmall"
                    color={colors.neutral.gray300}
                    align="center"
                  >
                    The court is ready to deliberate.
                  </Text>
                  <Button
                    onPress={handleRequestVerdict}
                    loading={requestingVerdict}
                    fullWidth
                    size="lg"
                    icon={
                      <Svg width={20} height={20} viewBox="0 0 24 24">
                        <Path d="M12 3v18M3 7l9-4 9 4M3 7v2l9 4 9-4V7" stroke={colors.neutral.cream} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                      </Svg>
                    }
                  >
                    Request Verdict
                  </Button>
                </Card>
              </FadeIn>
            )}
          </View>
        )}

        {/* Status: Retrial */}
        {conflict.status === 'retrial' && (
          <FadeIn>
            <Card variant="filled" padding="lg" style={styles.retrialCard}>
              <Svg width={40} height={40} viewBox="0 0 24 24">
                <Circle cx={12} cy={12} r={10} stroke={colors.accent.gold} strokeWidth={1.5} fill="none" />
                <Path d="M16.5 8.5l-4 4-4-4M8.5 12.5a5.5 5.5 0 008 0" stroke={colors.accent.gold} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
              <Text
                variant="h3"
                weight="semiBold"
                color={colors.neutral.cream}
                align="center"
              >
                Retrial in Progress
              </Text>
              <Text
                variant="bodySmall"
                color={colors.neutral.gray300}
                align="center"
              >
                The AI judge is reconsidering this case.
              </Text>
              <Text
                variant="caption"
                color={colors.neutral.gray400}
                align="center"
              >
                Retrial #{conflict.retrial_count}
              </Text>
            </Card>
          </FadeIn>
        )}

        <View style={styles.bottomSpacer} />
      </View>
    </Screen>
  );
}

/** Submission status indicator for each party */
function SubmissionIndicator({
  name,
  role,
  submitted,
  color,
}: {
  name: string;
  role: string;
  submitted: boolean;
  color: string;
}) {
  return (
    <View style={indicatorStyles.container}>
      <Avatar name={name} size="sm" showBorder borderColor={color} />
      <Text variant="bodySmall" weight="semiBold" numberOfLines={1}>
        {name}
      </Text>
      <Text variant="caption" color={colors.neutral.gray400}>
        {role}
      </Text>
      <Badge variant={submitted ? 'success' : 'warning'} size="sm">
        {submitted ? 'Submitted' : 'Pending'}
      </Badge>
    </View>
  );
}

/** Dramatic AI judging animation */
function JudgingAnimation() {
  const scaleRotate = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    scaleRotate.value = withRepeat(
      withSequence(
        withTiming(15, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(-15, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1000 }),
        withTiming(1, { duration: 1000 }),
      ),
      -1,
      true,
    );
  }, [scaleRotate, pulse]);

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${scaleRotate.value}deg` }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={judgingStyles.container}>
      <Animated.View style={[judgingStyles.glowCircle, pulseStyle]}>
        <View style={judgingStyles.glowInner} />
      </Animated.View>
      <Animated.View style={rotateStyle}>
        <Svg width={80} height={80} viewBox="0 0 24 24">
          <Path d="M12 3v18M3 7l9-4 9 4M3 7v2l9 4 9-4V7" stroke={colors.accent.gold} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Animated.View>
      <Text variant="h2" weight="bold" color={colors.accent.gold} align="center">
        Deliberating...
      </Text>
      <Text
        variant="body"
        color={colors.neutral.gray300}
        align="center"
        style={judgingStyles.subtext}
      >
        The AI judge is carefully reviewing{'\n'}both sides of the argument.
      </Text>
      <View style={judgingStyles.dots}>
        {[0, 1, 2].map((i) => (
          <ThinkingDot key={i} delay={i * 300} />
        ))}
      </View>
    </View>
  );
}

function ThinkingDot({ delay }: { delay: number }) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 600 }),
        withTiming(0.3, { duration: 600 }),
      ),
      -1,
      true,
    );
  }, [opacity, delay]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[judgingStyles.dot, style]} />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.base,
    gap: spacing.sm,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.lg,
  },
  openSection: {
    gap: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vsContainer: {
    width: 40,
    alignItems: 'center',
  },
  argumentLabel: {
    marginBottom: spacing.sm,
  },
  waitingCard: {
    alignItems: 'center',
    gap: spacing.md,
    borderColor: `${colors.accent.gold}30`,
  },
  partnerArgCard: {
    borderColor: `${colors.accent.rose}30`,
    marginBottom: spacing.lg,
  },
  defendantInputSection: {
    gap: spacing.lg,
  },
  readyCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  retrialCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  bottomSpacer: {
    height: spacing['4xl'],
  },
});

const indicatorStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
});

const judgingStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['5xl'],
    gap: spacing.lg,
  },
  glowCircle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: spacing['4xl'],
  },
  glowInner: {
    flex: 1,
    borderRadius: 90,
    backgroundColor: `${colors.accent.gold}10`,
  },
  subtext: {
    marginTop: -spacing.sm,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent.gold,
  },
});
