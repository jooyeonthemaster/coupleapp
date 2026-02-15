import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, Image, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/layout/Screen';
import { Text, Button, Card } from '@components/ui';
import { PressableScale, FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useUsageLimit } from '@features/shop/hooks/useUsageLimit';
import { UpgradePrompt } from '@features/shop/components/UpgradePrompt';
import { UsageLimitBanner } from '@features/shop/components/UsageLimitBanner';

const LINE_COLORS: Record<string, string> = {
  heart: colors.accent.rose,
  head: colors.accent.jade,
  life: colors.accent.gold,
  fate: colors.semantic.info,
};

function LineReading({ lineType, title, content, delay }: { lineType: string; title: string; content: string; delay: number }) {
  const lineColor = LINE_COLORS[lineType] ?? colors.neutral.gray400;
  return (
    <FadeIn delay={delay}>
      <View style={styles.lineCard}>
        <View style={[styles.lineIndicator, { backgroundColor: lineColor }]} />
        <View style={styles.lineContent}>
          <Text variant="body" weight="semiBold" color={lineColor}>
            {title}
          </Text>
          <Text variant="bodySmall" color={colors.neutral.gray200} style={styles.lineText}>
            {content}
          </Text>
        </View>
      </View>
    </FadeIn>
  );
}

export default function PalmReadingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const { checkLimit, incrementUsage } = useUsageLimit();

  const [handType, setHandType] = useState<'left' | 'right'>('right');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState<Record<string, any> | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const usageInfo = checkLimit('palm_reading');

  const handleCapture = useCallback(async () => {
    if (!usageInfo.allowed) {
      setShowUpgrade(true);
      return;
    }

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('mystic.permissionNeeded'), t('mystic.cameraRequired'));
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets[0]) return;

    setImageUri(result.assets[0].uri);
    await analyzePalm(result.assets[0].base64 ?? '');
  }, [usageInfo]);

  const handlePickFromGallery = useCallback(async () => {
    if (!usageInfo.allowed) {
      setShowUpgrade(true);
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('mystic.permissionNeeded'), t('mystic.photoLibraryRequired'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets[0]) return;

    setImageUri(result.assets[0].uri);
    await analyzePalm(result.assets[0].base64 ?? '');
  }, [usageInfo]);

  const analyzePalm = useCallback(async (imageBase64: string) => {
    setLoading(true);
    try {
      await incrementUsage('palm_reading');

      const { data, error } = await supabase.functions.invoke('palm-reading', {
        body: { userId: user?.id, coupleId: couple?.id, imageBase64, handType },
      });

      if (!error && data) {
        setReading(data);
      } else {
        Alert.alert(t('mystic.analysisFailed'), t('mystic.analysisFailedDesc'));
      }
    } catch {
      Alert.alert(t('common.error'), t('mystic.fortuneError'));
    } finally {
      setLoading(false);
    }
  }, [user, couple, handType, incrementUsage]);

  const handleReset = useCallback(() => {
    setImageUri(null);
    setReading(null);
  }, []);

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.navHeader}>
        <PressableScale onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.accent.gold} />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>{t('mystic.palmReading')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <UsageLimitBanner feature="palm_reading" usage={usageInfo} />

      {!imageUri && !reading && (
        <>
          <FadeIn style={styles.heroSection}>
            <Text style={styles.heroEmoji}>{'🤚'}</Text>
            <Text variant="h2" weight="bold" color={colors.neutral.cream} align="center">
              {t('mystic.readYourPalm')}
            </Text>
            <Text variant="body" color={colors.neutral.gray300} align="center" style={styles.heroSubtext}>
              {t('mystic.palmReadingDesc')}
            </Text>
          </FadeIn>

          {/* Hand selection */}
          <FadeIn delay={200} style={styles.handSection}>
            <Text variant="label" color={colors.neutral.gray300} style={styles.sectionLabel}>
              {t('mystic.selectHand')}
            </Text>
            <View style={styles.handRow}>
              <Pressable
                onPress={() => setHandType('left')}
                style={[styles.handOption, handType === 'left' && styles.handOptionActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: handType === 'left' }}
              >
                <Text style={[styles.handEmoji, { transform: [{ scaleX: -1 }] }]}>{'🤚'}</Text>
                <Text variant="bodySmall" weight={handType === 'left' ? 'bold' : 'regular'} color={handType === 'left' ? colors.accent.gold : colors.neutral.gray400}>
                  {t('mystic.leftHand')}
                </Text>
                <Text variant="caption" color={colors.neutral.gray500}>
                  {t('mystic.innateTraits')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setHandType('right')}
                style={[styles.handOption, handType === 'right' && styles.handOptionActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: handType === 'right' }}
              >
                <Text style={styles.handEmoji}>{'🤚'}</Text>
                <Text variant="bodySmall" weight={handType === 'right' ? 'bold' : 'regular'} color={handType === 'right' ? colors.accent.gold : colors.neutral.gray400}>
                  {t('mystic.rightHand')}
                </Text>
                <Text variant="caption" color={colors.neutral.gray500}>
                  {t('mystic.currentPath')}
                </Text>
              </Pressable>
            </View>
          </FadeIn>

          <FadeIn delay={400} style={styles.actionSection}>
            <Button
              onPress={handleCapture}
              variant="primary"
              size="lg"
              fullWidth
              icon={<Ionicons name="camera" size={20} color={colors.neutral.white} />}
            >
              {t('mystic.capturePalm')}
            </Button>
            <Button
              onPress={handlePickFromGallery}
              variant="secondary"
              size="lg"
              fullWidth
              icon={<Ionicons name="images" size={20} color={colors.accent.gold} />}
            >
              {t('mystic.chooseFromGallery')}
            </Button>
          </FadeIn>

          {/* Line Legend */}
          <FadeIn delay={600}>
            <Card variant="filled" padding="base" style={styles.legendCard}>
              <Text variant="bodySmall" weight="semiBold" color={colors.neutral.gray200} style={styles.legendTitle}>
                {t('mystic.palmLinesGuide')}
              </Text>
              {[
                { label: t('mystic.heartLine'), color: colors.accent.rose, desc: t('mystic.loveAndEmotions') },
                { label: t('mystic.headLine'), color: colors.accent.jade, desc: t('mystic.intellectAndDecisions') },
                { label: t('mystic.lifeLine'), color: colors.accent.gold, desc: t('mystic.vitalityAndEnergy') },
                { label: t('mystic.fateLine'), color: colors.semantic.info, desc: t('mystic.destinyAndCareer') },
              ].map((line) => (
                <View key={line.label} style={styles.legendRow}>
                  <View style={[styles.legendDot, { backgroundColor: line.color }]} />
                  <Text variant="caption" color={colors.neutral.gray300}>
                    {line.label} - {line.desc}
                  </Text>
                </View>
              ))}
            </Card>
          </FadeIn>
        </>
      )}

      {loading && (
        <FadeIn style={styles.loadingSection}>
          <Text style={styles.loadingEmoji}>{'🔍'}</Text>
          <Text variant="body" color={colors.neutral.gray300}>
            {t('mystic.tracingLines')}
          </Text>
        </FadeIn>
      )}

      {reading && !loading && (
        <>
          {imageUri && (
            <FadeIn style={styles.imagePreview}>
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            </FadeIn>
          )}

          <FadeIn delay={100}>
            <Card variant="filled" padding="lg" style={styles.overallCard}>
              <Text variant="body" color={colors.neutral.cream} style={styles.overallText}>
                {reading.overall_reading}
              </Text>
            </Card>
          </FadeIn>

          <LineReading lineType="heart" title={t('mystic.heartLine')} content={reading.heart_line} delay={200} />
          <LineReading lineType="head" title={t('mystic.headLine')} content={reading.head_line} delay={300} />
          <LineReading lineType="life" title={t('mystic.lifeLine')} content={reading.life_line} delay={400} />
          {reading.fate_line && (
            <LineReading lineType="fate" title={t('mystic.fateLine')} content={reading.fate_line} delay={500} />
          )}

          {reading.love_prediction && (
            <FadeIn delay={600}>
              <Card variant="outlined" padding="base" style={styles.loveCard}>
                <View style={styles.loveHeader}>
                  <Text style={{ fontSize: 20 }}>{'💕'}</Text>
                  <Text variant="body" weight="semiBold" color={colors.accent.rose}>
                    {t('mystic.loveForecast')}
                  </Text>
                </View>
                <Text variant="bodySmall" color={colors.neutral.gray200}>
                  {reading.love_prediction}
                </Text>
              </Card>
            </FadeIn>
          )}

          {reading.special_markings && (
            <FadeIn delay={700}>
              <Card variant="outlined" padding="base" style={styles.specialCard}>
                <View style={styles.loveHeader}>
                  <Ionicons name="star" size={18} color={colors.accent.gold} />
                  <Text variant="body" weight="semiBold" color={colors.accent.goldLight}>
                    {t('mystic.specialMarkings')}
                  </Text>
                </View>
                <Text variant="bodySmall" color={colors.neutral.gray200}>
                  {reading.special_markings}
                </Text>
              </Card>
            </FadeIn>
          )}

          <FadeIn delay={800} style={styles.resetSection}>
            <Button onPress={handleReset} variant="secondary" size="md">
              {t('mystic.newReading')}
            </Button>
          </FadeIn>
        </>
      )}

      <FadeIn delay={900} style={styles.footer}>
        <Text variant="caption" color={colors.neutral.gray500} align="center">
          {t('mystic.photoDisclaimer')}
        </Text>
      </FadeIn>

      <UpgradePrompt
        visible={showUpgrade}
        feature="palm_reading"
        onDismiss={() => setShowUpgrade(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.base, paddingBottom: spacing['3xl'] },
  navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md },
  heroSection: { alignItems: 'center', paddingTop: spacing.xl, paddingBottom: spacing.lg, gap: spacing.sm },
  heroEmoji: { fontSize: 56 },
  heroSubtext: { paddingHorizontal: spacing.lg },
  sectionLabel: { marginBottom: spacing.sm },
  handSection: { marginBottom: spacing.xl },
  handRow: { flexDirection: 'row', gap: spacing.md },
  handOption: {
    flex: 1, alignItems: 'center', gap: 4, paddingVertical: spacing.base,
    borderRadius: borders.radius.lg, backgroundColor: colors.primary.navyLight,
    borderWidth: borders.width.thin, borderColor: colors.neutral.gray600,
  },
  handOptionActive: { borderColor: colors.accent.gold, backgroundColor: `${colors.accent.gold}12` },
  handEmoji: { fontSize: 32 },
  actionSection: { gap: spacing.md, marginBottom: spacing.xl },
  legendCard: { marginBottom: spacing.lg },
  legendTitle: { marginBottom: spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  loadingSection: { alignItems: 'center', paddingTop: spacing['3xl'], gap: spacing.md },
  loadingEmoji: { fontSize: 48 },
  imagePreview: { alignItems: 'center', marginVertical: spacing.lg },
  previewImage: { width: 120, height: 160, borderRadius: borders.radius.lg, borderWidth: borders.width.base, borderColor: colors.accent.gold },
  overallCard: { marginBottom: spacing.lg },
  overallText: { lineHeight: 24 },
  lineCard: {
    flexDirection: 'row', backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg, marginBottom: spacing.md, overflow: 'hidden',
  },
  lineIndicator: { width: 4 },
  lineContent: { flex: 1, padding: spacing.base, gap: spacing.xs },
  lineText: { lineHeight: 22 },
  loveCard: { marginBottom: spacing.md, borderColor: colors.accent.roseDark },
  loveHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  specialCard: { marginBottom: spacing.md, borderColor: colors.accent.goldDark },
  resetSection: { marginTop: spacing.lg, alignItems: 'center' },
  footer: { marginTop: spacing['2xl'] },
});
