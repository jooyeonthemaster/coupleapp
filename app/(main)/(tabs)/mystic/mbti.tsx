import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, Pressable, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  FadeIn as RNRFadeIn,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text, Button, Card } from '@components/ui';
import { PressableScale, FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';

// ---------------------------------------------------------------------------
// MBTI Data
// ---------------------------------------------------------------------------

const MBTI_TYPES = [
  'INTJ', 'INTP', 'ENTJ', 'ENTP',
  'INFJ', 'INFP', 'ENFJ', 'ENFP',
  'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
  'ISTP', 'ISFP', 'ESTP', 'ESFP',
];

const MBTI_NICKNAMES: Record<string, string> = {
  INTJ: 'The Architect', INTP: 'The Thinker', ENTJ: 'The Commander', ENTP: 'The Debater',
  INFJ: 'The Advocate', INFP: 'The Mediator', ENFJ: 'The Protagonist', ENFP: 'The Campaigner',
  ISTJ: 'The Inspector', ISFJ: 'The Defender', ESTJ: 'The Executive', ESFJ: 'The Consul',
  ISTP: 'The Virtuoso', ISFP: 'The Adventurer', ESTP: 'The Entrepreneur', ESFP: 'The Entertainer',
};

const MBTI_EMOJIS: Record<string, string> = {
  INTJ: '🏗', INTP: '💡', ENTJ: '👔', ENTP: '🎭',
  INFJ: '🦋', INFP: '🌸', ENFJ: '🌟', ENFP: '🎨',
  ISTJ: '📋', ISFJ: '🛡', ESTJ: '⚖️', ESFJ: '🤝',
  ISTP: '🔧', ISFP: '🎵', ESTP: '🏄', ESFP: '🎉',
};

// Simple compatibility scores
const COMPATIBILITY_MAP: Record<string, Record<string, number>> = {
  INTJ: { ENFP: 95, ENTP: 90, INFJ: 85, INTJ: 80, INFP: 88, ENTJ: 82, INTP: 85, ENFJ: 87 },
  INFJ: { ENTP: 92, ENFP: 90, INTJ: 85, INFJ: 80, INFP: 82, ENFJ: 88, INTP: 87, ENTJ: 83 },
  ENFP: { INTJ: 95, INFJ: 90, ENFP: 82, ENTP: 88, INFP: 85, ENFJ: 83, ENTJ: 87, INTP: 90 },
  ENTP: { INFJ: 92, INTJ: 90, ENFP: 88, ENTP: 80, INTP: 85, ENTJ: 82, INFP: 87, ENFJ: 85 },
};

function getCompatibility(a: string, b: string): number {
  return COMPATIBILITY_MAP[a]?.[b] ?? COMPATIBILITY_MAP[b]?.[a] ?? Math.floor(Math.random() * 20 + 65);
}

const LOVE_STYLES: Record<string, string> = {
  INTJ: 'Shows love through loyalty and problem-solving. Values intellectual connection and deep conversations.',
  INTP: 'Expresses love through curiosity about their partner. Needs space but is deeply caring once committed.',
  ENTJ: 'Loves through planning and building a future together. Takes charge in making the relationship thrive.',
  ENTP: 'Shows affection through playful banter and new experiences. Keeps the relationship exciting.',
  INFJ: 'Loves deeply and intuitively. Creates a safe space for emotional vulnerability and growth.',
  INFP: 'Expresses love through heartfelt gestures and emotional depth. Values authenticity above all.',
  ENFJ: 'Loves by nurturing and encouraging their partner to be their best self. Extremely devoted.',
  ENFP: 'Shows love through enthusiasm, spontaneity, and genuine interest in their partner\'s inner world.',
  ISTJ: 'Demonstrates love through reliability and consistent actions. Their word is their bond.',
  ISFJ: 'Loves through quiet acts of service and remembering every detail that matters to their partner.',
  ESTJ: 'Shows love by providing structure and stability. Values traditions and shared commitments.',
  ESFJ: 'Expresses love through warmth, care, and creating a harmonious home environment.',
  ISTP: 'Shows love by fixing things and being a calm, steady presence. Actions speak louder than words.',
  ISFP: 'Loves through artistic expression and shared sensory experiences. Deeply sensitive and caring.',
  ESTP: 'Shows affection through adventure and physical presence. Lives in the moment with their partner.',
  ESFP: 'Expresses love through fun, excitement, and making every day feel special.',
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ---------------------------------------------------------------------------
// Score Bar Component
// ---------------------------------------------------------------------------

function CompatBar({ score, delay }: { score: number; delay: number }) {
  const barWidth = useSharedValue(0);

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      barWidth.value = withTiming(score, { duration: 1000, easing: Easing.out(Easing.cubic) });
    }, delay);
    return () => clearTimeout(timeout);
  }, [barWidth, score, delay]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value}%`,
  }));

  const barColor = score >= 85 ? colors.accent.jade : score >= 70 ? colors.accent.gold : colors.accent.rose;

  return (
    <View style={styles.compatTrack}>
      <Animated.View style={[styles.compatFill, { backgroundColor: barColor }, animStyle]} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function MBTIScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const partner = useCoupleStore((s) => s.partner);

  const [userMbti, setUserMbti] = useState<string>(user?.mbti ?? '');
  const [partnerMbti, setPartnerMbti] = useState<string>(partner?.mbti ?? '');
  const [showAnalysis, setShowAnalysis] = useState(false);

  const hasUserMbti = userMbti.length === 4;
  const hasPartnerMbti = partnerMbti.length === 4;
  const hasBothMbti = hasUserMbti && hasPartnerMbti;

  const compatScore = useMemo(() => {
    if (!hasBothMbti) return 0;
    return getCompatibility(userMbti, partnerMbti);
  }, [userMbti, partnerMbti, hasBothMbti]);

  const handleAnalyze = useCallback(() => {
    setShowAnalysis(true);
  }, []);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>{t('mystic.mbtiCompatibility')}</Text>
        <View style={{ width: 24 }} />
      </View>

      {!showAnalysis ? (
        <>
          {/* User MBTI */}
          <FadeIn style={styles.selectionSection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
              {t('mystic.yourMbtiType')}
            </Text>
            <View style={styles.typeGrid}>
              {MBTI_TYPES.map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setUserMbti(type)}
                  style={[
                    styles.typeCell,
                    userMbti === type && styles.typeCellActive,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: userMbti === type }}
                  accessibilityLabel={`${type} - ${MBTI_NICKNAMES[type]}`}
                >
                  <Text
                    variant="bodySmall"
                    weight={userMbti === type ? 'bold' : 'regular'}
                    color={userMbti === type ? colors.accent.gold : colors.neutral.gray300}
                  >
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>
            {hasUserMbti && (
              <Animated.View entering={RNRFadeIn.duration(200)} style={styles.selectedPill}>
                <Text style={styles.selectedEmoji}>{MBTI_EMOJIS[userMbti] ?? '?'}</Text>
                <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                  {userMbti} - {MBTI_NICKNAMES[userMbti]}
                </Text>
              </Animated.View>
            )}
          </FadeIn>

          {/* Partner MBTI */}
          <FadeIn delay={200} style={styles.selectionSection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
              {t('mystic.partnerMbtiType')}
            </Text>
            <View style={styles.typeGrid}>
              {MBTI_TYPES.map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setPartnerMbti(type)}
                  style={[
                    styles.typeCell,
                    partnerMbti === type && styles.typeCellActive,
                    partnerMbti === type && styles.typeCellPartner,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: partnerMbti === type }}
                  accessibilityLabel={`${type} - ${MBTI_NICKNAMES[type]}`}
                >
                  <Text
                    variant="bodySmall"
                    weight={partnerMbti === type ? 'bold' : 'regular'}
                    color={partnerMbti === type ? colors.accent.rose : colors.neutral.gray300}
                  >
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>
            {hasPartnerMbti && (
              <Animated.View entering={RNRFadeIn.duration(200)} style={[styles.selectedPill, styles.selectedPillPartner]}>
                <Text style={styles.selectedEmoji}>{MBTI_EMOJIS[partnerMbti] ?? '?'}</Text>
                <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
                  {partnerMbti} - {MBTI_NICKNAMES[partnerMbti]}
                </Text>
              </Animated.View>
            )}
          </FadeIn>

          {hasBothMbti && (
            <FadeIn delay={400} style={styles.analyzeCta}>
              <Button onPress={handleAnalyze} variant="primary" size="lg" fullWidth>
                {t('mystic.analyzeCompatibility')}
              </Button>
            </FadeIn>
          )}
        </>
      ) : (
        <>
          {/* {t('mystic.compatibilityScore')} */}
          <FadeIn style={styles.scoreSection}>
            <View style={styles.vsRow}>
              <View style={styles.vsPartner}>
                <Text style={styles.vsEmoji}>{MBTI_EMOJIS[userMbti]}</Text>
                <Text variant="body" weight="bold" color={colors.accent.gold}>{userMbti}</Text>
              </View>
              <Text style={styles.vsHeart}>{'💕'}</Text>
              <View style={styles.vsPartner}>
                <Text style={styles.vsEmoji}>{MBTI_EMOJIS[partnerMbti]}</Text>
                <Text variant="body" weight="bold" color={colors.accent.rose}>{partnerMbti}</Text>
              </View>
            </View>
            <Text variant="h1" weight="bold" color={colors.accent.gold} align="center">
              {compatScore}%
            </Text>
            <Text variant="bodySmall" color={colors.neutral.gray400} align="center">
              {t('mystic.compatibilityScore')}
            </Text>
            <CompatBar score={compatScore} delay={300} />
          </FadeIn>

          {/* Love Styles */}
          <FadeIn delay={400}>
            <Card variant="filled" padding="base" style={styles.loveStyleCard}>
              <Text variant="bodySmall" weight="semiBold" color={colors.accent.goldLight}>
                {`${t('mystic.yourLoveStyle')} (${userMbti})`}
              </Text>
              <Text variant="bodySmall" color={colors.neutral.gray200} style={styles.loveStyleText}>
                {LOVE_STYLES[userMbti] ?? 'Unique and authentic love style.'}
              </Text>
            </Card>
          </FadeIn>

          <FadeIn delay={500}>
            <Card variant="filled" padding="base" style={styles.loveStyleCard}>
              <Text variant="bodySmall" weight="semiBold" color={colors.accent.roseLight}>
                {`${t('mystic.partnerLoveStyle')} (${partnerMbti})`}
              </Text>
              <Text variant="bodySmall" color={colors.neutral.gray200} style={styles.loveStyleText}>
                {LOVE_STYLES[partnerMbti] ?? 'Unique and authentic love style.'}
              </Text>
            </Card>
          </FadeIn>

          {/* Tips */}
          <FadeIn delay={600}>
            <Card variant="outlined" padding="base" style={styles.tipsCard}>
              <View style={styles.tipsHeader}>
                <Ionicons name="bulb" size={18} color={colors.accent.gold} />
                <Text variant="body" weight="semiBold" color={colors.accent.goldLight}>
                  {t('mystic.relationshipTips')}
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent.jade} />
                <Text variant="bodySmall" color={colors.neutral.gray200}>
                  Respect each other's energy preferences (introvert/extrovert boundaries)
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent.jade} />
                <Text variant="bodySmall" color={colors.neutral.gray200}>
                  Communicate in each other's preferred style
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent.jade} />
                <Text variant="bodySmall" color={colors.neutral.gray200}>
                  Celebrate your differences as complementary strengths
                </Text>
              </View>
            </Card>
          </FadeIn>

          <FadeIn delay={700} style={styles.resetSection}>
            <Button onPress={() => setShowAnalysis(false)} variant="secondary" size="md">
              {t('mystic.changeTypes')}
            </Button>
          </FadeIn>
        </>
      )}

      <FadeIn delay={800} style={styles.footer}>
        <Text variant="caption" color={colors.neutral.gray500} align="center">
          {t('mystic.mbtiDisclaimer')}
        </Text>
      </FadeIn>
    </Screen>
  );
}

const CELL_SIZE = (SCREEN_WIDTH - spacing.base * 2 - spacing.xs * 3) / 4;

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.base, paddingBottom: spacing['3xl'] },
  navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md },
  sectionLabel: { marginBottom: spacing.sm },
  selectionSection: { marginTop: spacing.lg },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  typeCell: {
    width: CELL_SIZE, height: 40, alignItems: 'center', justifyContent: 'center',
    borderRadius: borders.radius.md, backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.thin, borderColor: colors.neutral.gray600,
  },
  typeCellActive: { borderColor: colors.accent.gold, backgroundColor: `${colors.accent.gold}12` },
  typeCellPartner: { borderColor: colors.accent.rose, backgroundColor: `${colors.accent.rose}12` },
  selectedPill: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    marginTop: spacing.md, backgroundColor: `${colors.accent.gold}10`,
    borderRadius: borders.radius.full, paddingHorizontal: spacing.base, paddingVertical: spacing.sm,
  },
  selectedPillPartner: { backgroundColor: `${colors.accent.rose}10` },
  selectedEmoji: { fontSize: 24 },
  analyzeCta: { marginTop: spacing.xl },
  scoreSection: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  vsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  vsPartner: { alignItems: 'center', gap: spacing.xs },
  vsEmoji: { fontSize: 36 },
  vsHeart: { fontSize: 24 },
  compatTrack: { width: '80%', height: 8, backgroundColor: colors.primary.navyLight, borderRadius: 4, overflow: 'hidden', marginTop: spacing.sm },
  compatFill: { height: '100%', borderRadius: 4 },
  loveStyleCard: { marginBottom: spacing.md },
  loveStyleText: { marginTop: spacing.xs, lineHeight: 22 },
  tipsCard: { marginBottom: spacing.lg, borderColor: colors.accent.goldDark },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  tipItem: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginTop: spacing.sm },
  resetSection: { alignItems: 'center' },
  footer: { marginTop: spacing['2xl'] },
});
