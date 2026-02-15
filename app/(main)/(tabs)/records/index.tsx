import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { typography } from '@theme/typography';
import { Text, Card } from '@components/ui';
import { Screen, TabScreenHeader } from '@components/layout';
import { PressableScale, FadeIn } from '@components/animated';
import { useCoupleStore } from '@stores/coupleStore';
import { getDiaries, getPhotos, getBucketList } from '@services/api/recordsApi';
import { useTranslation } from 'react-i18next';

interface FeatureItem {
  key: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  bgColor: string;
  route: string;
  count?: number;
}

function FeatureCard({
  item,
  index,
  onPress,
}: {
  item: FeatureItem;
  index: number;
  onPress: () => void;
}) {
  return (
    <FadeIn delay={100 + index * 80} translateY={16}>
      <PressableScale
        onPress={onPress}
        style={styles.featureCard}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}: ${item.description}`}
      >
        <View style={[styles.featureIconWrap, { backgroundColor: item.bgColor }]}>
          <Ionicons name={item.icon} size={28} color={item.iconColor} />
        </View>
        <View style={styles.featureContent}>
          <Text variant="body" weight="semiBold" color={colors.neutral.cream}>
            {item.title}
          </Text>
          <Text variant="bodySmall" color={colors.neutral.gray400}>
            {item.description}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.neutral.gray500} />
      </PressableScale>
    </FadeIn>
  );
}

interface RecordStats { entries: number|null; streak: number|null; photos: number|null; goals: number|null; }

export default function RecordsHubScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const couple = useCoupleStore((s) => s.couple);
  const [stats, setStats] = useState<{entries:number|null,streak:number|null,photos:number|null,goals:number|null}>({entries:null,streak:null,photos:null,goals:null});
  const [statsLoading, setStatsLoading] = useState(true);

  const features: FeatureItem[] = useMemo(() => [
    {
      key: 'diary',
      title: t('records.diary'),
      description: t('records.dailyThoughts'),
      icon: 'book',
      iconColor: colors.accent.gold,
      bgColor: `${colors.accent.gold}15`,
      route: '/records/diary',
    },
    {
      key: 'calendar',
      title: t('records.calendar'),
      description: t('records.eventsAndAnniversaries'),
      icon: 'calendar',
      iconColor: colors.accent.rose,
      bgColor: `${colors.accent.rose}15`,
      route: '/records/calendar',
    },
    {
      key: 'photos',
      title: t('records.photos'),
      description: t('records.ourPhotoAlbum'),
      icon: 'images',
      iconColor: colors.accent.jade,
      bgColor: `${colors.accent.jade}15`,
      route: '/records/photos',
    },
    {
      key: 'time-capsule',
      title: t('records.timeCapsule'),
      description: t('records.messagesForFuture'),
      icon: 'gift',
      iconColor: colors.semantic.info,
      bgColor: `${colors.semantic.info}15`,
      route: '/records/time-capsule',
    },
    {
      key: 'bucket-list',
      title: t('records.bucketList'),
      description: t('records.dreamsToAccomplish'),
      icon: 'checkbox',
      iconColor: colors.semantic.warning,
      bgColor: `${colors.semantic.warning}15`,
      route: '/records/bucket-list',
    },
  ], [t]);

  useEffect(() => { async function loadStats() { if (!couple?.id) { setStatsLoading(false); return; } try { const [dr, pr, br] = await Promise.all([getDiaries(couple.id, {page:1,pageSize:1}), getPhotos(couple.id, {page:1,pageSize:1}), getBucketList(couple.id)]); setStats({entries:dr.data?.count??0, streak:null, photos:pr.data?.count??0, goals:br.data?.length??0}); } catch {} finally { setStatsLoading(false); } } loadStats(); }, [couple?.id]);

  const navigateTo = useCallback(
    (route: string) => {
      router.push(route as any);
    },
    [router],
  );

  return (
    <Screen
      edges={['top', 'left', 'right']}
      stickyHeader={
        <TabScreenHeader
          title={t('records.ourRecords')}
          subtitle={t('records.allInOnePlace')}
          accentColor={colors.accent.gold}
        />
      }
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        <FadeIn delay={60} translateY={12}>
          <View style={styles.statsBar}>
            <StatItem
              icon="book-outline"
              label={t('records.entries')}
              value={statsLoading?null:String(stats.entries??0)}
              color={colors.accent.gold}
              loading={statsLoading}
            />
            <View style={styles.statDivider} />
            <StatItem
              icon="flame-outline"
              label={t('records.streak')}
              value={statsLoading?null:String(stats.streak??0)}
              color={colors.accent.rose}
              loading={statsLoading}
            />
            <View style={styles.statDivider} />
            <StatItem
              icon="images-outline"
              label={t('records.photos')}
              value={statsLoading?null:String(stats.photos??0)}
              color={colors.accent.jade}
              loading={statsLoading}
            />
            <View style={styles.statDivider} />
            <StatItem
              icon="checkbox-outline"
              label={t('records.goals')}
              value={statsLoading?null:String(stats.goals??0)}
              color={colors.semantic.warning}
              loading={statsLoading}
            />
          </View>
        </FadeIn>

        <View style={styles.featureList}>
          {features.map((item, index) => (
            <FeatureCard
              key={item.key}
              item={item}
              index={index}
              onPress={() => navigateTo(item.route)}
            />
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

function StatItem({
  icon,
  label,
  value,
  color,
  loading = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | null;
  color: string;
  loading?: boolean;
}) {
  return (
    <View style={styles.statItem} accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={18} color={color} />
      {loading ? <ActivityIndicator size="small" color={color} /> : <Text variant="body" weight="bold" color={colors.neutral.cream}>{value ?? "0"}</Text>}
      <Text variant="caption" color={colors.neutral.gray400}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.base,
    paddingBottom: spacing['5xl'],
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary.navyLight,
    marginHorizontal: spacing.base,
    borderRadius: borders.radius.lg,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.md,
    ...shadows.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.neutral.gray600,
  },
  featureList: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    gap: spacing.base,
    ...shadows.md,
  },
  featureIconWrap: {
    width: 52,
    height: 52,
    borderRadius: borders.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureContent: {
    flex: 1,
    gap: 2,
  },
});
