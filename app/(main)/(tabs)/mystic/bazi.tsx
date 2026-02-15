import React, { useMemo, useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text, Button } from '@components/ui';
import { FadeIn, PressableScale } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import {
  calculateBaZi,
  calculateElementBalance,
  calculateCompatibility,
  getDominantAndDeficient,
  ELEMENT_EMOJI,
} from '@features/mystic/bazi';
import { BaZiChartDisplay } from '@features/mystic/components/BaZiChart';
import { ElementWheel } from '@features/mystic/components/ElementWheel';
import { CompatibilityMeter } from '@features/mystic/components/CompatibilityMeter';
import { ReadingSection, ReadingSectionList } from '@features/mystic/components/ReadingSection';
import { getDestinyReading } from '@services/api/mysticApi';

export default function BaZiScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const partner = useCoupleStore((s) => s.partner);

  const [aiReading, setAiReading] = useState<{
    personality: string;
    relationship: string;
    guidance: string;
  } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // Calculate BaZi chart from user birth date
  const userChart = useMemo(() => {
    if (!user?.birth_date) return null;
    const birthDate = new Date(user.birth_date);
    return calculateBaZi(birthDate, user.birth_time ?? null);
  }, [user?.birth_date, user?.birth_time]);

  const partnerChart = useMemo(() => {
    if (!partner?.birth_date) return null;
    const birthDate = new Date(partner.birth_date);
    return calculateBaZi(birthDate, null);
  }, [partner?.birth_date]);

  const elementBalance = useMemo(() => {
    if (!userChart) return null;
    return calculateElementBalance(userChart);
  }, [userChart]);

  const dominantDeficient = useMemo(() => {
    if (!elementBalance) return null;
    return getDominantAndDeficient(elementBalance);
  }, [elementBalance]);

  const compatibility = useMemo(() => {
    if (!userChart || !partnerChart) return null;
    return calculateCompatibility(userChart, partnerChart);
  }, [userChart, partnerChart]);

  // Load AI reading
  useEffect(() => {
    if (!user?.id || !couple?.id) return;
    setLoadingAi(true);
    getDestinyReading(user.id, couple.id)
      .then(({ data }) => {
        if (data) {
          setAiReading({
            personality: data.personality_summary,
            relationship: data.relationship_guidance,
            guidance: data.health_guidance,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingAi(false));
  }, [user?.id]);

  if (!user?.birth_date) {
    return (
      <Screen scrollable>
        <View style={styles.emptyContainer}>
          <FadeIn>
            <Text style={styles.emptyIcon}>{'\u{1F3DB}'}</Text>
            <Text variant="h3" color={colors.neutral.cream} align="center">
              {t('mystic.setBirthDate')}
            </Text>
            <Text
              variant="body"
              color={colors.neutral.gray300}
              align="center"
              style={styles.emptyText}
            >
              {t('mystic.birthDateNeeded')}
            </Text>
            <Button
              onPress={() => router.back()}
              variant="secondary"
              style={styles.emptyButton}
            >
              {t('actions.back')}
            </Button>
          </FadeIn>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      {/* Back header */}
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>
          {t('mystic.destinyReading')}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* BaZi Chart */}
      {userChart && (
        <FadeIn>
          <BaZiChartDisplay chart={userChart} />
        </FadeIn>
      )}

      {/* Element Balance */}
      {elementBalance && (
        <FadeIn delay={200}>
          <ElementWheel balance={elementBalance} variant="bars" />
          {dominantDeficient && (
            <View style={styles.dominantRow}>
              <Text variant="bodySmall" color={colors.neutral.gray300}>
                {t('mystic.dominant')}{ELEMENT_EMOJI[dominantDeficient.dominant]}{' '}
                {dominantDeficient.dominant}
              </Text>
              <Text variant="bodySmall" color={colors.neutral.gray300}>
                {' '}  {t('mystic.needs')}{ELEMENT_EMOJI[dominantDeficient.deficient]}{' '}
                {dominantDeficient.deficient}
              </Text>
            </View>
          )}
        </FadeIn>
      )}

      {/* Compatibility */}
      {compatibility && (
        <FadeIn delay={400}>
          <View style={styles.section}>
            <CompatibilityMeter score={compatibility.score} />

            <ReadingSectionList
              title={t('mystic.strengths')}
              items={compatibility.strengths}
              icon="💪"
              delay={500}
              itemColor={colors.accent.jade}
            />

            <ReadingSectionList
              title={t('mystic.growthAreas')}
              items={compatibility.challenges}
              icon="🌱"
              delay={600}
              itemColor={colors.accent.rose}
            />
          </View>
        </FadeIn>
      )}

      {!compatibility && partnerChart === null && (
        <FadeIn delay={400}>
          <View style={styles.noPartnerCard}>
            <Text variant="bodySmall" color={colors.neutral.gray400} align="center">
              {t('mystic.connectPartner')}
            </Text>
          </View>
        </FadeIn>
      )}

      {/* AI Reading */}
      {loadingAi && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.accent.gold} />
          <Text variant="bodySmall" color={colors.neutral.gray400}>
            {t('mystic.generatingReading')}
          </Text>
        </View>
      )}

      {aiReading && (
        <View style={styles.section}>
          <ReadingSection
            title={t('mystic.personality')}
            content={aiReading.personality}
            icon="✨"
            delay={700}
            variant="highlighted"
          />
          <ReadingSection
            title={t('mystic.relationshipGuidance')}
            content={aiReading.relationship}
            icon="💕"
            delay={800}
          />
          <ReadingSection
            title={t('mystic.wellBeing')}
            content={aiReading.guidance}
            icon="🍃"
            delay={900}
          />
        </View>
      )}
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
  section: {
    marginTop: spacing.lg,
  },
  dominantRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.base,
    marginTop: spacing.sm,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
    gap: spacing.md,
  },
  emptyIcon: {
    fontSize: 64,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  emptyText: {
    marginTop: spacing.sm,
  },
  emptyButton: {
    marginTop: spacing.lg,
    alignSelf: 'center',
  },
  noPartnerCard: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.lg,
    marginTop: spacing.lg,
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray600,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
});
