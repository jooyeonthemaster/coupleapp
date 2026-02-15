import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, StyleSheet, TextInput, Alert, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  FadeIn as RNRFadeIn,
  FadeInDown,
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
import { shadows } from '@theme/shadows';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useUsageLimit } from '@features/shop/hooks/useUsageLimit';
import { UpgradePrompt } from '@features/shop/components/UpgradePrompt';

// ---------------------------------------------------------------------------
// Tarot Deck (Major Arcana)
// ---------------------------------------------------------------------------

const MAJOR_ARCANA = [
  'The Fool', 'The Magician', 'The High Priestess', 'The Empress', 'The Emperor',
  'The Hierophant', 'The Lovers', 'The Chariot', 'Strength', 'The Hermit',
  'Wheel of Fortune', 'Justice', 'The Hanged Man', 'Death', 'Temperance',
  'The Devil', 'The Tower', 'The Star', 'The Moon', 'The Sun',
  'Judgement', 'The World',
];

const CARD_BACKS = ['🂠', '🎴', '🃏'];
const CARD_EMOJIS: Record<string, string> = {
  'The Fool': '🌟', 'The Magician': '✨', 'The High Priestess': '🌙',
  'The Empress': '👑', 'The Emperor': '🏛', 'The Hierophant': '📿',
  'The Lovers': '💕', 'The Chariot': '🏇', 'Strength': '🦁',
  'The Hermit': '🏔', 'Wheel of Fortune': '🎡', 'Justice': '⚖️',
  'The Hanged Man': '🔮', 'Death': '🦋', 'Temperance': '☯️',
  'The Devil': '🔥', 'The Tower': '⚡', 'The Star': '⭐',
  'The Moon': '🌕', 'The Sun': '☀️', 'Judgement': '📯', 'The World': '🌍',
};

type SpreadType = 'single' | 'three_card' | 'love';

// SPREAD_INFO moved inside component for i18n

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ---------------------------------------------------------------------------
// Card Component
// ---------------------------------------------------------------------------

function TarotCardView({
  card,
  position,
  isRevealed,
  onFlip,
  index,
}: {
  card: { name: string; reversed: boolean } | null;
  position: string;
  isRevealed: boolean;
  onFlip: () => void;
  index: number;
}) {
  const { t } = useTranslation();
  const rotation = useSharedValue(0);

  const handleFlip = useCallback(() => {
    rotation.value = withSequence(
      withTiming(-10, { duration: 100 }),
      withSpring(0, { damping: 8, stiffness: 100 }),
    );
    onFlip();
  }, [rotation, onFlip]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 150).duration(300)}>
      <PressableScale
        onPress={!isRevealed ? handleFlip : undefined}
        disabled={isRevealed}
        style={styles.tarotCardContainer}
      >
        <Animated.View style={[styles.tarotCard, isRevealed && styles.tarotCardRevealed, animatedStyle]}>
          {isRevealed && card ? (
            <View style={styles.cardFace}>
              <Text style={[styles.cardEmoji, card.reversed && styles.cardReversed]}>
                {CARD_EMOJIS[card.name] ?? '🎴'}
              </Text>
              <Text
                variant="bodySmall"
                weight="bold"
                color={colors.neutral.cream}
                align="center"
                numberOfLines={2}
              >
                {card.name}
              </Text>
              {card.reversed && (
                <Text variant="caption" color={colors.semantic.warning}>
                  {t('mystic.reversed')}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.cardBack}>
              <Text style={styles.cardBackEmoji}>{'🂠'}</Text>
              <Text variant="caption" color={colors.accent.goldLight}>
                {t('mystic.tapToReveal')}
              </Text>
            </View>
          )}
        </Animated.View>
        <Text variant="caption" weight="semiBold" color={colors.neutral.gray400}>
          {position}
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function TarotScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { checkLimit, incrementUsage } = useUsageLimit();

  const SPREAD_INFO: Record<SpreadType, { label: string; count: number; positions: string[] }> = {
    single: { label: t('mystic.singleCard'), count: 1, positions: [t('mystic.guidance')] },
    three_card: { label: t('mystic.threeCards'), count: 3, positions: [t('mystic.past'), t('mystic.present'), t('mystic.future')] },
    love: { label: t('mystic.loveSpread'), count: 3, positions: [t('mystic.you'), t('mystic.theBond'), t('mystic.partner')] },
  };

  const [spread, setSpread] = useState<SpreadType>('three_card');
  const [question, setQuestion] = useState('');
  const [drawnCards, setDrawnCards] = useState<Array<{ name: string; reversed: boolean }>>([]);
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set());
  const [reading, setReading] = useState<{
    individualReadings: Array<{ card: string; position: string; interpretation: string }>;
    overallReading: string;
    coupleAdvice: string;
  } | null>(null);
  const [readingLoading, setReadingLoading] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [phase, setPhase] = useState<'setup' | 'draw' | 'reading'>('setup');

  const usageInfo = checkLimit('tarot');

  const drawCards = useCallback(() => {
    if (!usageInfo.allowed) {
      setShowUpgrade(true);
      return;
    }

    const count = SPREAD_INFO[spread].count;
    const shuffled = [...MAJOR_ARCANA].sort(() => Math.random() - 0.5);
    const drawn = shuffled.slice(0, count).map((name) => ({
      name,
      reversed: Math.random() < 0.3,
    }));

    setDrawnCards(drawn);
    setRevealedIndices(new Set());
    setReading(null);
    setPhase('draw');
  }, [spread, usageInfo]);

  const handleReveal = useCallback((index: number) => {
    setRevealedIndices((prev) => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }, []);

  const allRevealed = drawnCards.length > 0 && revealedIndices.size === drawnCards.length;

  const handleGetReading = useCallback(async () => {
    setReadingLoading(true);
    try {
      await incrementUsage('tarot');

      const cards = drawnCards.map((c, i) => ({
        name: c.name,
        reversed: c.reversed,
        position: SPREAD_INFO[spread].positions[i],
      }));

      const { data, error } = await supabase.functions.invoke('tarot-reading', {
        body: { userId: user?.id, spreadType: spread, cards, question },
      });

      if (!error && data) {
        setReading({
          individualReadings: data.individual_readings ?? [],
          overallReading: data.overall_reading ?? '',
          coupleAdvice: data.couple_advice ?? '',
        });
      } else {
        setReading({
          overallReading: 'The cards hold wisdom for you today. Reflect on their positions and trust your intuition.',
          individualReadings: [],
          coupleAdvice: '',
        });
      }
      setPhase('reading');
    } catch {
      Alert.alert(t('common.error'), t('mystic.fortuneError'));
    } finally {
      setReadingLoading(false);
    }
  }, [drawnCards, spread, question, user, incrementUsage]);

  const handleReset = useCallback(() => {
    setPhase('setup');
    setDrawnCards([]);
    setRevealedIndices(new Set());
    setReading(null);
    setQuestion('');
  }, []);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>{t('mystic.tarotReading')}</Text>
        <View style={{ width: 24 }} />
      </View>

      {phase === 'setup' && (
        <>
          {/* Spread Selection */}
          <FadeIn style={styles.spreadSection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
              {t('mystic.chooseSpread')}
            </Text>
            <View style={styles.spreadRow}>
              {(Object.entries(SPREAD_INFO) as [SpreadType, typeof SPREAD_INFO[SpreadType]][]).map(([key, info]) => (
                <PressableScale
                  key={key}
                  onPress={() => setSpread(key)}
                  style={StyleSheet.flatten([styles.spreadOption, spread === key && styles.spreadOptionActive])}
                >
                  <Text variant="bodySmall" weight={spread === key ? 'bold' : 'regular'} color={spread === key ? colors.accent.gold : colors.neutral.gray400}>
                    {info.label}
                  </Text>
                  <Text variant="caption" color={colors.neutral.gray500}>
                    {info.count} card{info.count > 1 ? 's' : ''}
                  </Text>
                </PressableScale>
              ))}
            </View>
          </FadeIn>

          {/* Question Input */}
          <FadeIn delay={200} style={styles.questionSection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
              {t('mystic.questionOptional')}
            </Text>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder={t('mystic.seekingGuidance')}
              placeholderTextColor={colors.neutral.gray500}
              style={styles.questionInput}
              maxLength={200}
              multiline
              accessibilityLabel="Enter your tarot question"
            />
          </FadeIn>

          {/* Draw Button */}
          <FadeIn delay={400} style={styles.drawSection}>
            <Button onPress={drawCards} variant="primary" size="lg" fullWidth>
              {`Draw ${SPREAD_INFO[spread].label}`}
            </Button>
          </FadeIn>
        </>
      )}

      {phase === 'draw' && (
        <>
          <FadeIn style={styles.cardsContainer}>
            <View style={styles.cardsRow}>
              {drawnCards.map((card, index) => (
                <TarotCardView
                  key={index}
                  card={revealedIndices.has(index) ? card : null}
                  position={SPREAD_INFO[spread].positions[index]}
                  isRevealed={revealedIndices.has(index)}
                  onFlip={() => handleReveal(index)}
                  index={index}
                />
              ))}
            </View>
          </FadeIn>

          {allRevealed && (
            <FadeIn delay={300} style={styles.readingCta}>
              <Button onPress={handleGetReading} variant="primary" size="lg" fullWidth disabled={readingLoading}>
                {readingLoading ? t('mystic.interpreting') : t('mystic.getInterpretation')}
              </Button>
            </FadeIn>
          )}

          {!allRevealed && (
            <FadeIn delay={500}>
              <Text variant="bodySmall" color={colors.neutral.gray400} align="center">
                {t('mystic.tapToRevealAll')}
              </Text>
            </FadeIn>
          )}
        </>
      )}

      {phase === 'reading' && reading && (
        <>
          {/* Cards summary */}
          <View style={styles.cardsRow}>
            {drawnCards.map((card, index) => (
              <View key={index} style={styles.miniCard}>
                <Text style={[styles.miniEmoji, card.reversed && styles.cardReversed]}>
                  {CARD_EMOJIS[card.name] ?? '🎴'}
                </Text>
                <Text variant="caption" weight="semiBold" color={colors.neutral.cream} numberOfLines={1}>
                  {card.name}
                </Text>
              </View>
            ))}
          </View>

          {reading.individualReadings.length > 0 && reading.individualReadings.map((item, i) => (
            <FadeIn key={i} delay={200 + i * 150}>
              <Card variant="filled" padding="base" style={styles.readingCard}>
                <Text variant="bodySmall" weight="semiBold" color={colors.accent.goldLight}>
                  {item.position}: {item.card}
                </Text>
                <Text variant="body" color={colors.neutral.cream} style={styles.readingText}>
                  {item.interpretation}
                </Text>
              </Card>
            </FadeIn>
          ))}

          {!!reading.overallReading && (
            <FadeIn delay={200 + reading.individualReadings.length * 150}>
              <Card variant="filled" padding="lg" style={styles.readingCard}>
                <Text variant="bodySmall" weight="semiBold" color={colors.accent.goldLight} style={{ marginBottom: spacing.xs }}>
                  {t('mystic.overallReading')}
                </Text>
                <Text variant="body" color={colors.neutral.cream} style={styles.readingText}>
                  {reading.overallReading}
                </Text>
              </Card>
            </FadeIn>
          )}

          {!!reading.coupleAdvice && (
            <FadeIn delay={200 + (reading.individualReadings.length + 1) * 150}>
              <Card variant="outlined" padding="base" style={styles.readingCard}>
                <Text variant="bodySmall" weight="semiBold" color={colors.accent.rose}>
                  {t('mystic.coupleAdvice')}
                </Text>
                <Text variant="body" color={colors.neutral.cream} style={styles.readingText}>
                  {reading.coupleAdvice}
                </Text>
              </Card>
            </FadeIn>
          )}

          <FadeIn delay={400} style={styles.resetSection}>
            <Button onPress={handleReset} variant="secondary" size="md">
              {t('mystic.newReading')}
            </Button>
          </FadeIn>
        </>
      )}

      <FadeIn delay={600} style={styles.footer}>
        <Text variant="caption" color={colors.neutral.gray500} align="center">
          {t('mystic.tarotDisclaimer')}
        </Text>
      </FadeIn>

      <UpgradePrompt
        visible={showUpgrade}
        feature="tarot"
        onDismiss={() => setShowUpgrade(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
  },
  spreadSection: {
    marginTop: spacing.lg,
  },
  spreadRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  spreadOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: borders.radius.lg,
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
    gap: 2,
  },
  spreadOptionActive: {
    borderColor: colors.accent.gold,
    backgroundColor: `${colors.accent.gold}12`,
  },
  questionSection: {
    marginTop: spacing.xl,
  },
  questionInput: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    color: colors.neutral.cream,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
  },
  drawSection: {
    marginTop: spacing.xl,
  },
  cardsContainer: {
    marginTop: spacing.xl,
  },
  cardsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  tarotCardContainer: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  tarotCard: {
    width: (SCREEN_WIDTH - spacing.base * 2 - spacing.md * 4) / 3,
    height: ((SCREEN_WIDTH - spacing.base * 2 - spacing.md * 4) / 3) * 1.5,
    borderRadius: borders.radius.lg,
    backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.base,
    borderColor: colors.accent.goldDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  tarotCardRevealed: {
    borderColor: colors.accent.gold,
    backgroundColor: colors.primary.navyMedium,
  },
  cardFace: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
  },
  cardEmoji: {
    fontSize: 36,
  },
  cardReversed: {
    transform: [{ rotate: '180deg' }],
  },
  cardBack: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardBackEmoji: {
    fontSize: 40,
  },
  miniCard: {
    alignItems: 'center',
    gap: 4,
    width: 80,
  },
  miniEmoji: {
    fontSize: 28,
  },
  readingCta: {
    marginTop: spacing.xl,
  },
  readingCard: {
    marginTop: spacing.lg,
  },
  readingText: {
    lineHeight: 24,
  },
  resetSection: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  footer: {
    marginTop: spacing['2xl'],
  },
});
