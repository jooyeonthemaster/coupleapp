import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, Image } from 'react-native';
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
import { shadows } from '@theme/shadows';
import { supabase } from '@services/supabase/client';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { useUsageLimit } from '@features/shop/hooks/useUsageLimit';
import { UpgradePrompt } from '@features/shop/components/UpgradePrompt';
import { UsageLimitBanner } from '@features/shop/components/UsageLimitBanner';

function ReadingBlock({ icon, title, content, delay }: { icon: string; title: string; content: string; delay: number }) {
  return (
    <FadeIn delay={delay}>
      <Card variant="filled" padding="base" style={styles.readingBlock}>
        <View style={styles.readingBlockHeader}>
          <Text style={styles.readingBlockIcon}>{icon}</Text>
          <Text variant="body" weight="semiBold" color={colors.accent.goldLight}>
            {title}
          </Text>
        </View>
        <Text variant="bodySmall" color={colors.neutral.gray200} style={styles.readingBlockText}>
          {content}
        </Text>
      </Card>
    </FadeIn>
  );
}

export default function FaceReadingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const { checkLimit, incrementUsage } = useUsageLimit();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState<Record<string, any> | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const usageInfo = checkLimit('face_reading');

  const handlePickImage = useCallback(async (source: 'camera' | 'library') => {
    if (!usageInfo.allowed) {
      setShowUpgrade(true);
      return;
    }

    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('mystic.permissionNeeded'), t('mystic.cameraRequired'));
        return;
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('mystic.permissionNeeded'), t('mystic.photoLibraryRequired'));
        return;
      }
    }

    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [3, 4],
          quality: 0.7,
          base64: true,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [3, 4],
          quality: 0.7,
          base64: true,
        });

    if (result.canceled || !result.assets[0]) return;

    setImageUri(result.assets[0].uri);
    await analyzeImage(result.assets[0].base64 ?? '');
  }, [usageInfo]);

  const analyzeImage = useCallback(async (imageBase64: string) => {
    setLoading(true);
    try {
      await incrementUsage('face_reading');

      const { data, error } = await supabase.functions.invoke('face-reading', {
        body: { userId: user?.id, coupleId: couple?.id, imageBase64 },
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
  }, [user, couple, incrementUsage]);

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
        <Text variant="h3" color={colors.neutral.cream}>{t('mystic.faceReading')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <UsageLimitBanner feature="face_reading" usage={usageInfo} />

      {!imageUri && !reading && (
        <>
          <FadeIn style={styles.heroSection}>
            <Text style={styles.heroEmoji}>{'👤'}</Text>
            <Text variant="h2" weight="bold" color={colors.neutral.cream} align="center">
              {t('mystic.aiPhysiognomy')}
            </Text>
            <Text variant="body" color={colors.neutral.gray300} align="center" style={styles.heroSubtext}>
              {t('mystic.faceReadingDesc')}
            </Text>
          </FadeIn>

          <FadeIn delay={200} style={styles.actionSection}>
            <Button
              onPress={() => handlePickImage('camera')}
              variant="primary"
              size="lg"
              fullWidth
              icon={<Ionicons name="camera" size={20} color={colors.neutral.white} />}
            >
              {t('mystic.takePhoto')}
            </Button>
            <Button
              onPress={() => handlePickImage('library')}
              variant="secondary"
              size="lg"
              fullWidth
              icon={<Ionicons name="images" size={20} color={colors.accent.gold} />}
            >
              {t('mystic.chooseFromGallery')}
            </Button>
          </FadeIn>

          <FadeIn delay={400}>
            <View style={styles.tipsCard}>
              <Text variant="bodySmall" weight="semiBold" color={colors.accent.goldLight}>
                {t('mystic.tipsTitle')}
              </Text>
              <View style={styles.tipRow}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent.jade} />
                <Text variant="caption" color={colors.neutral.gray300}>{t('mystic.tipFaceCamera')}</Text>
              </View>
              <View style={styles.tipRow}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent.jade} />
                <Text variant="caption" color={colors.neutral.gray300}>{t('mystic.tipGoodLighting')}</Text>
              </View>
              <View style={styles.tipRow}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accent.jade} />
                <Text variant="caption" color={colors.neutral.gray300}>{t('mystic.tipNeutralExpression')}</Text>
              </View>
            </View>
          </FadeIn>
        </>
      )}

      {loading && (
        <FadeIn style={styles.loadingSection}>
          <Text style={styles.loadingEmoji}>{'🔍'}</Text>
          <Text variant="body" color={colors.neutral.gray300}>
            {t('mystic.analyzingFeatures')}
          </Text>
          <Text variant="caption" color={colors.neutral.gray500}>
            {t('mystic.thisMayTakeMoment')}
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

          {reading.personality_traits && (
            <FadeIn delay={100} style={styles.traitsRow}>
              {reading.personality_traits.map((trait: string, i: number) => (
                <View key={trait} style={styles.traitPill}>
                  <Text variant="caption" weight="semiBold" color={colors.accent.goldLight}>
                    {trait}
                  </Text>
                </View>
              ))}
            </FadeIn>
          )}

          <ReadingBlock icon="🔷" title={t('mystic.faceShape')} content={reading.face_shape} delay={200} />
          <ReadingBlock icon="👁" title="Eyes" content={reading.eye_analysis} delay={300} />
          <ReadingBlock icon="👃" title="Nose" content={reading.nose_analysis} delay={400} />
          <ReadingBlock icon="👄" title="Mouth" content={reading.mouth_analysis} delay={500} />
          <ReadingBlock icon="💫" title={t('mystic.overallFortune')} content={reading.overall_fortune} delay={600} />
          <ReadingBlock icon="💕" title={t('mystic.relationshipStyle')} content={reading.relationship_style} delay={700} />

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
        feature="face_reading"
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
  heroSection: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  heroEmoji: { fontSize: 56 },
  heroSubtext: { paddingHorizontal: spacing.lg },
  actionSection: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  tipsCard: {
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.sm,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingSection: {
    alignItems: 'center',
    paddingTop: spacing['3xl'],
    gap: spacing.md,
  },
  loadingEmoji: { fontSize: 48 },
  imagePreview: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  previewImage: {
    width: 120,
    height: 160,
    borderRadius: borders.radius.lg,
    borderWidth: borders.width.base,
    borderColor: colors.accent.gold,
  },
  traitsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  traitPill: {
    backgroundColor: `${colors.accent.gold}15`,
    borderRadius: borders.radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: borders.width.thin,
    borderColor: colors.accent.goldDark,
  },
  readingBlock: {
    marginBottom: spacing.md,
  },
  readingBlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  readingBlockIcon: { fontSize: 20 },
  readingBlockText: { lineHeight: 22 },
  resetSection: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  footer: {
    marginTop: spacing['2xl'],
  },
});
