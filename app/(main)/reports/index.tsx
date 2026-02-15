import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Path, Circle } from 'react-native-svg';
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, addMonths, subMonths } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { Screen } from '@components/layout/Screen';
import { Container } from '@components/layout/Container';
import { Text } from '@components/ui/Text';
import { Card } from '@components/ui/Card';
import { Skeleton } from '@components/ui/Skeleton';
import { EmptyState } from '@components/feedback/EmptyState';
import { FadeIn } from '@components/animated/FadeIn';
import { StatCard } from '@features/reports/components/StatCard';
import { ActivityHeatmap } from '@features/reports/components/ActivityHeatmap';
import { InsightCard } from '@features/reports/components/InsightCard';
import { getWeeklyReport, getMonthlyReport } from '@services/api/reportsApi';
import { useCoupleStore } from '@stores/coupleStore';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import type { WeeklyReport, MonthlyReport } from '@lib/types/communication';

type TabKey = 'weekly' | 'monthly';

// -- Inline SVG icons (react-native-svg) --
const ChevronLeft = ({ color = colors.neutral.cream, size = 22 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronRight = ({ color = colors.neutral.cream, size = 22 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ReportIcon = ({ color = colors.neutral.gray400, size = 48 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    <Path d="M9 5a2 2 0 012-2h2a2 2 0 012 2v0a2 2 0 01-2 2h-2a2 2 0 01-2-2z" stroke={color} strokeWidth={1.5} />
    <Path d="M9 12h6M9 16h4" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);
const PetIcon = () => (
  <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={colors.accent.rose} strokeWidth={1.5} />
    <Circle cx="9" cy="10" r="1.2" fill={colors.accent.rose} />
    <Circle cx="15" cy="10" r="1.2" fill={colors.accent.rose} />
    <Path d="M9.5 14.5c1 1.5 4 1.5 5 0" stroke={colors.accent.rose} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

// -- Date helpers --
const weekStart = (d: Date) => format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd');
const weekLabel = (d: Date) => {
  const ws = startOfWeek(d, { weekStartsOn: 1 });
  return `${format(ws, 'MMM d')} - ${format(endOfWeek(d, { weekStartsOn: 1 }), 'MMM d, yyyy')}`;
};
const monthKey = (d: Date) => format(d, 'yyyy-MM');
const monthLabel = (d: Date) => format(d, 'MMMM yyyy');

// -- Tab Selector --
function TabSelector({ active, onChange, labels }: {
  active: TabKey; onChange: (t: TabKey) => void; labels: Record<TabKey, string>;
}) {
  const pos = useSharedValue(active === 'weekly' ? 0 : 1);
  useEffect(() => {
    pos.value = withTiming(active === 'weekly' ? 0 : 1, { duration: 250, easing: Easing.out(Easing.cubic) });
  }, [active, pos]);
  const indicatorStyle = useAnimatedStyle(() => ({ left: `${pos.value * 50}%` as unknown as number }));

  return (
    <View style={s.tabWrap}>
      <Animated.View style={[s.tabIndicator, indicatorStyle]} />
      {(['weekly', 'monthly'] as const).map((tab) => (
        <Pressable key={tab} style={s.tab} onPress={() => onChange(tab)}
          accessibilityRole="tab" accessibilityState={{ selected: active === tab }}>
          <Text variant="bodySmall" weight={active === tab ? 'bold' : 'medium'}
            color={active === tab ? colors.accent.gold : colors.neutral.gray400}>
            {labels[tab]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// -- Period Navigator --
function PeriodNav({ label, onPrev, onNext, disableNext }: {
  label: string; onPrev: () => void; onNext: () => void; disableNext: boolean;
}) {
  return (
    <View style={s.navRow}>
      <Pressable onPress={onPrev} style={s.navArrow} hitSlop={12}
        accessibilityRole="button" accessibilityLabel="Previous period">
        <ChevronLeft />
      </Pressable>
      <Text variant="body" weight="semiBold" color={colors.neutral.cream} style={s.navLabel}>
        {label}
      </Text>
      <Pressable onPress={onNext} style={[s.navArrow, disableNext && s.navDisabled]}
        hitSlop={12} disabled={disableNext}
        accessibilityRole="button" accessibilityLabel="Next period">
        <ChevronRight color={disableNext ? colors.neutral.gray600 : colors.neutral.cream} />
      </Pressable>
    </View>
  );
}

// -- Loading Skeleton --
function LoadingSkeleton() {
  return (
    <View style={s.skelWrap}>
      {[0, 1].map((r) => (
        <View key={r} style={s.skelRow}>
          <Skeleton variant="rectangular" height={110} style={s.skelHalf} />
          <Skeleton variant="rectangular" height={110} style={s.skelHalf} />
        </View>
      ))}
      <Skeleton variant="rectangular" height={180} />
      <Skeleton variant="rectangular" height={120} />
      <Skeleton variant="rectangular" height={80} />
    </View>
  );
}

// -- Shared Love Score Card --
function LoveScoreCard({ score, label }: { score: number; label: string }) {
  return (
    <Card variant="elevated">
      <View style={s.loveRow}>
        <Text variant="overline" color={colors.neutral.gray400}>{label}</Text>
        <Text variant="h1" weight="bold" color={colors.accent.gold}>{score}</Text>
        <View style={s.loveBar}>
          <View style={[s.loveBarFill, { width: `${Math.min(score, 100)}%` }]} />
        </View>
      </View>
    </Card>
  );
}

// -- Pet Comment --
function PetComment({ comment }: { comment: string }) {
  return (
    <FadeIn delay={500}>
      <View style={s.petBox}>
        <View style={s.petHeader}>
          <PetIcon />
          <Text variant="bodySmall" weight="semiBold" color={colors.accent.rose}>Pet's Thoughts</Text>
        </View>
        <Text variant="bodySmall" color={colors.neutral.gray200} style={s.petText}>{comment}</Text>
      </View>
    </FadeIn>
  );
}

// -- Insight list helper --
function InsightList({ items, titlePrefix, icon, suggestion }: {
  items: string[]; titlePrefix: string; icon: string; suggestion?: boolean;
}) {
  return (
    <>
      {items.map((item, i) => (
        <InsightCard key={`${titlePrefix}-${i}`} title={`${titlePrefix} ${i + 1}`}
          description={item} icon={icon as any} suggestion={suggestion ? item : undefined} />
      ))}
    </>
  );
}

// -- Weekly Content --
function WeeklyContent({ report }: { report: WeeklyReport }) {
  const { t } = useTranslation();
  return (
    <>
      <FadeIn delay={0}>
        <View style={s.grid}>
          <View style={s.gridRow}>
            <StatCard value={report.chat_count} label={t('reports.chats', 'Chats')}
              icon="chatbubble-ellipses-outline" iconColor={colors.accent.gold} delay={0} />
            <StatCard value={report.diary_count} label={t('reports.diaries', 'Diaries')}
              icon="book-outline" iconColor={colors.accent.rose} delay={100} />
          </View>
          <View style={s.gridRow}>
            <StatCard value={report.event_count} label={t('reports.events', 'Events')}
              icon="calendar-outline" iconColor={colors.accent.jade} delay={200} />
            <StatCard value={report.pet_interactions} label={t('reports.petPlays', 'Pet Plays')}
              icon="paw-outline" iconColor={colors.accent.roseLight} delay={300} />
          </View>
        </View>
      </FadeIn>
      <FadeIn delay={150}>
        <LoveScoreCard score={report.love_score} label={t('reports.loveScore', 'LOVE SCORE')} />
      </FadeIn>
      {report.highlights.length > 0 && (
        <FadeIn delay={250}>
          <View style={s.section}>
            <Text variant="label" color={colors.neutral.gray300}>{t('reports.highlights', 'HIGHLIGHTS')}</Text>
            <InsightList items={report.highlights} titlePrefix="Highlight" icon="star-outline" />
          </View>
        </FadeIn>
      )}
      {report.suggestions.length > 0 && (
        <FadeIn delay={350}>
          <View style={s.section}>
            <Text variant="label" color={colors.neutral.gray300}>{t('reports.suggestions', 'SUGGESTIONS')}</Text>
            <InsightList items={report.suggestions} titlePrefix="Tip" icon="bulb-outline" suggestion />
          </View>
        </FadeIn>
      )}
    </>
  );
}

// -- Deterministic hash for heatmap --
function deterministicActivityLevel(coupleId: string, month: string, day: number): number {
  // Simple hash: combine coupleId, month, and day into a deterministic 0-4 value
  let hash = 0;
  const seed = `${coupleId}-${month}-${day}`;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return Math.abs(hash) % 5;
}

// -- Monthly Content --
function MonthlyContent({ report }: { report: MonthlyReport }) {
  const { t } = useTranslation();
  const coupleId = useCoupleStore((st) => st.couple?.id) ?? '';
  const [y, m] = report.month.split('-');
  const days = new Date(+y, +m, 0).getDate();
  const heatmap = React.useMemo(
    () => Array.from({ length: days }, (_, i) => deterministicActivityLevel(coupleId, report.month, i + 1)),
    [days, coupleId, report.month],
  );

  return (
    <>
      <FadeIn delay={0}>
        <View style={s.grid}>
          <View style={s.gridRow}>
            <StatCard value={report.total_chats} label={t('reports.chats', 'Chats')}
              icon="chatbubble-ellipses-outline" iconColor={colors.accent.gold} delay={0} />
            <StatCard value={report.total_diaries} label={t('reports.diaries', 'Diaries')}
              icon="book-outline" iconColor={colors.accent.rose} delay={100} />
          </View>
          <View style={s.gridRow}>
            <StatCard value={report.conflicts_resolved} label={t('reports.conflicts', 'Resolved')}
              icon="shield-checkmark-outline" iconColor={colors.accent.jade} delay={200} />
            <StatCard value={report.missions_completed} label={t('reports.missions', 'Missions')}
              icon="rocket-outline" iconColor={colors.accent.goldLight} delay={300} />
          </View>
        </View>
      </FadeIn>
      <FadeIn delay={150}>
        <LoveScoreCard score={report.average_love_score} label={t('reports.avgLoveScore', 'AVG LOVE SCORE')} />
      </FadeIn>
      <FadeIn delay={250}>
        <ActivityHeatmap month={report.month} data={heatmap} />
      </FadeIn>
      {report.growth_summary ? (
        <FadeIn delay={350}>
          <InsightCard title={t('reports.growth', 'Growth Summary')}
            description={report.growth_summary} icon="trending-up-outline" />
        </FadeIn>
      ) : null}
      {report.monthly_highlights.length > 0 && (
        <FadeIn delay={400}>
          <View style={s.section}>
            <Text variant="label" color={colors.neutral.gray300}>
              {t('reports.monthlyHighlights', 'MONTHLY HIGHLIGHTS')}
            </Text>
            <InsightList items={report.monthly_highlights} titlePrefix="Highlight" icon="star-outline" />
          </View>
        </FadeIn>
      )}
    </>
  );
}

// -- Main Screen --
export default function ReportsScreen() {
  const { t } = useTranslation();
  const coupleId = useCoupleStore((st) => st.couple?.id);
  const [tab, setTab] = useState<TabKey>('weekly');
  const [date, setDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [weekly, setWeekly] = useState<WeeklyReport | null>(null);
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => () => { mounted.current = false; }, []);

  const fetchReport = useCallback(async (d: Date, t: TabKey, refresh = false) => {
    if (!coupleId) return;
    if (!refresh) setLoading(true);
    setError(null);
    try {
      if (t === 'weekly') {
        const { data, error: e } = await getWeeklyReport(coupleId, weekStart(d));
        if (!mounted.current) return;
        e ? setError(e.message) : setWeekly(data);
      } else {
        const { data, error: e } = await getMonthlyReport(coupleId, monthKey(d));
        if (!mounted.current) return;
        e ? setError(e.message) : setMonthly(data);
      }
    } catch { if (mounted.current) setError('Something went wrong'); }
    finally { if (mounted.current) { setLoading(false); setRefreshing(false); } }
  }, [coupleId]);

  useEffect(() => { fetchReport(date, tab); }, [date, tab, fetchReport]);

  const goPrev = useCallback(() => {
    setDate((p) => tab === 'weekly' ? subWeeks(p, 1) : subMonths(p, 1));
  }, [tab]);
  const goNext = useCallback(() => {
    setDate((p) => tab === 'weekly' ? addWeeks(p, 1) : addMonths(p, 1));
  }, [tab]);
  const onTabChange = useCallback((t: TabKey) => { setTab(t); setDate(new Date()); }, []);
  const onRefresh = useCallback(() => { setRefreshing(true); fetchReport(date, tab, true); }, [date, tab, fetchReport]);

  const nextDisabled = tab === 'weekly'
    ? weekStart(addWeeks(date, 1)) > weekStart(new Date())
    : monthKey(addMonths(date, 1)) > monthKey(new Date());

  const period = tab === 'weekly' ? weekLabel(date) : monthLabel(date);
  const report = tab === 'weekly' ? weekly : monthly;
  const hasData = !loading && report !== null;
  const isEmpty = !loading && !report && !error;

  const petComment = tab === 'weekly' && weekly
    ? (weekly.highlights.length > 0
      ? `This week was wonderful! I noticed ${weekly.chat_count} conversations between you two. Keep that connection strong!`
      : 'I am still getting to know your week. Keep chatting and making memories together!')
    : monthly
      ? `What a month! ${monthly.missions_completed} missions completed together. You two are an amazing team!`
      : '';

  return (
    <Screen edges={['top', 'left', 'right']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh}
            tintColor={colors.accent.gold} colors={[colors.accent.gold]}
            progressBackgroundColor={colors.primary.navyLight} />
        }>
        <Container paddingH="base" paddingV="base">
          <Text variant="h2" weight="bold" color={colors.neutral.cream}>
            {t('reports.title', 'Reports')}
          </Text>
          <View style={s.tabGap}>
            <TabSelector active={tab} onChange={onTabChange}
              labels={{ weekly: t('reports.weekly', 'Weekly'), monthly: t('reports.monthly', 'Monthly') }} />
          </View>
          <PeriodNav label={period} onPrev={goPrev} onNext={goNext} disableNext={nextDisabled} />
          <View style={s.content}>
            {loading && <LoadingSkeleton />}
            {isEmpty && (
              <EmptyState icon={<ReportIcon />} title={t('reports.noData', 'No report yet')}
                description={t('reports.noDataDesc', 'Keep using the app together and your report will appear here.')} />
            )}
            {error && (
              <EmptyState icon={<ReportIcon color={colors.semantic.error} />}
                title={t('reports.error', 'Could not load report')} description={error}
                actionLabel={t('common.retry', 'Retry')} onAction={() => fetchReport(date, tab)} />
            )}
            {hasData && tab === 'weekly' && weekly && <WeeklyContent report={weekly} />}
            {hasData && tab === 'monthly' && monthly && <MonthlyContent report={monthly} />}
            {hasData && petComment.length > 0 && <PetComment comment={petComment} />}
          </View>
        </Container>
      </ScrollView>
    </Screen>
  );
}

// -- Styles --
const s = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing['4xl'] },
  tabGap: { marginTop: spacing.lg },
  content: { marginTop: spacing.lg, gap: spacing.base },
  // Tab
  tabWrap: { flexDirection: 'row', backgroundColor: colors.primary.navyMedium, borderRadius: borders.radius.lg, padding: 3, position: 'relative', overflow: 'hidden' },
  tabIndicator: { position: 'absolute', top: 3, bottom: 3, width: '50%', backgroundColor: colors.primary.navyLight, borderRadius: borders.radius.lg - 2, borderWidth: borders.width.thin, borderColor: `${colors.accent.gold}30` },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm, zIndex: 1 },
  // Nav
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.base },
  navArrow: { width: 40, height: 40, borderRadius: borders.radius.full, backgroundColor: colors.primary.navyLight, alignItems: 'center', justifyContent: 'center' },
  navDisabled: { opacity: 0.35 },
  navLabel: { flex: 1, textAlign: 'center' },
  // Skeleton
  skelWrap: { gap: spacing.md },
  skelRow: { flexDirection: 'row', gap: spacing.md },
  skelHalf: { flex: 1, borderRadius: borders.radius.lg },
  // Content
  grid: { gap: spacing.md },
  gridRow: { flexDirection: 'row', gap: spacing.md },
  section: { gap: spacing.sm },
  loveRow: { alignItems: 'center', gap: spacing.sm },
  loveBar: { width: '100%', height: 6, borderRadius: 3, backgroundColor: colors.neutral.gray700, overflow: 'hidden' },
  loveBarFill: { height: '100%', borderRadius: 3, backgroundColor: colors.accent.gold },
  // Pet
  petBox: { backgroundColor: `${colors.accent.rose}12`, borderRadius: borders.radius.lg, padding: spacing.base, borderWidth: borders.width.thin, borderColor: `${colors.accent.rose}25`, gap: spacing.sm },
  petHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  petText: { lineHeight: 21 },
});
