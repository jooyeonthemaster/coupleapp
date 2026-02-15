import React, { useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@components/layout/Screen';
import { Text } from '@components/ui/Text';
import { Badge } from '@components/ui/Badge';
import { Skeleton } from '@components/ui/Skeleton';
import { FadeIn } from '@components/animated/FadeIn';
import { PressableScale } from '@components/animated/PressableScale';
import { PetCanvas } from '@features/pet/components/PetCanvas';
import { PetStatusBar } from '@features/pet/components/PetStatusBar';
import { usePetStore } from '@stores/petStore';
import { useCoupleStore } from '@stores/coupleStore';
import { usePetQuery } from '@queries/pet/usePetQuery';
import { useFeedPetMutation } from '@queries/pet/usePetMutations';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { lightImpact } from '@lib/utils/haptics';

interface ActionButtonProps {
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}

function ActionButton({ icon, label, color, onPress, disabled }: ActionButtonProps) {
  return (
    <PressableScale
      onPress={() => {
        lightImpact();
        onPress();
      }}
      activeScale={0.9}
      style={actionStyles.button}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
    >
      <View style={[actionStyles.iconCircle, { backgroundColor: color + '20', borderColor: color + '40' }]}>
        <Text style={actionStyles.icon}>{icon}</Text>
      </View>
      <Text variant="caption" color={colors.neutral.gray500} weight="medium">
        {label}
      </Text>
    </PressableScale>
  );
}

const actionStyles = StyleSheet.create({
  button: {
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  icon: {
    fontSize: 24,
  },
});

function PetLoadingSkeleton() {
  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Skeleton variant="circular" width={40} height={40} />
          <View style={{ flex: 1, alignItems: 'center', gap: spacing.xs }}>
            <Skeleton width={100} height={24} />
            <Skeleton width={160} height={16} />
          </View>
          <View style={{ width: 40 }} />
        </View>
        <Skeleton variant="rectangular" height={200} style={{ borderRadius: borders.radius.xl }} />
        <Skeleton variant="rectangular" height={140} style={{ borderRadius: borders.radius.xl }} />
        <Skeleton variant="rectangular" height={90} style={{ borderRadius: borders.radius.xl }} />
      </View>
    </Screen>
  );
}

export default function PetScreen() {
  const { setAnimation } = usePetStore();
  const couple = useCoupleStore((s) => s.couple);
  const coupleId = couple?.id;

  const { data: pet, isLoading } = usePetQuery(coupleId);
  const feedMutation = useFeedPetMutation(coupleId);

  const petName = pet?.name ?? 'Pet';
  const petSpecies = pet?.species ?? 'cat';
  const level = pet?.level ?? 1;
  const exp = pet?.exp ?? 0;
  const expToNext = pet?.exp_to_next_level ?? 100;

  const hunger = pet?.hunger ?? 0;
  const mood = pet?.mood ?? 'neutral';
  const moodValue = mood === 'happy' ? 90 : mood === 'excited' ? 95 : mood === 'sad' ? 30 : mood === 'angry' ? 20 : mood === 'sleepy' ? 40 : mood === 'hungry' ? 25 : 65;
  const affection = pet?.affection ?? 0;

  const expPercent = expToNext > 0 ? Math.min((exp / expToNext) * 100, 100) : 0;

  const handleFeed = useCallback(() => {
    setAnimation('eat');
    if (pet?.id) {
      feedMutation.mutate({ petId: pet.id });
    }
    setTimeout(() => setAnimation('idle'), 3000);
  }, [setAnimation, pet?.id, feedMutation]);

  const handlePlay = useCallback(() => {
    setAnimation('play');
    setTimeout(() => setAnimation('idle'), 3000);
  }, [setAnimation]);

  const handleChat = useCallback(() => {
    router.push('/(main)/pet/chat');
  }, []);

  const handleShop = useCallback(() => {
    router.push('/(main)/pet/shop');
  }, []);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/(tabs)');
    }
  }, []);

  if (isLoading) {
    return <PetLoadingSkeleton />;
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Header */}
        <FadeIn delay={0}>
          <View style={styles.header}>
            <Pressable
              onPress={handleBack}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Text style={styles.backArrow}>{'\u2190'}</Text>
            </Pressable>

            <View style={styles.headerCenter}>
              <Text variant="h3" color={colors.neutral.cream}>
                {petName}
              </Text>
              <View style={styles.levelRow}>
                <Badge variant="default">{`Lv.${level}`}</Badge>
                <View style={styles.expBarSmall}>
                  <View style={[styles.expFillSmall, { width: `${expPercent}%` }]} />
                </View>
                <Text variant="caption" color={colors.neutral.gray500}>
                  {exp}/{expToNext}
                </Text>
              </View>
            </View>

            <View style={styles.headerRight} />
          </View>
        </FadeIn>

        {/* Pet Canvas - main display area */}
        <FadeIn delay={150}>
          <PetCanvas species={petSpecies} size={160} />
        </FadeIn>

        {/* Status bars */}
        <FadeIn delay={300}>
          <View style={styles.statusSection}>
            <PetStatusBar
              label="Hunger"
              icon={'\uD83C\uDF56'}
              value={hunger}
            />
            <PetStatusBar
              label="Mood"
              icon={'\uD83D\uDE0A'}
              value={moodValue}
            />
            <PetStatusBar
              label="Affection"
              icon={'\u2764\uFE0F'}
              value={affection}
            />
          </View>
        </FadeIn>

        {/* Action buttons */}
        <FadeIn delay={450}>
          <View style={styles.actionsContainer}>
            <View style={styles.actionsRow}>
              <ActionButton
                icon={'\uD83C\uDF56'}
                label="Feed"
                color={colors.accent.gold}
                onPress={handleFeed}
                disabled={feedMutation.isPending}
              />
              <ActionButton
                icon={'\uD83C\uDFBE'}
                label="Play"
                color={colors.accent.jade}
                onPress={handlePlay}
              />
              <ActionButton
                icon={'\uD83D\uDCAC'}
                label="Chat"
                color={colors.accent.rose}
                onPress={handleChat}
              />
              <ActionButton
                icon={'\uD83D\uDECD\uFE0F'}
                label="Shop"
                color={colors.semantic.info}
                onPress={handleShop}
              />
            </View>
          </View>
        </FadeIn>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.navyMedium,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '60',
  },
  backArrow: {
    fontSize: 20,
    color: colors.neutral.gray500,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  expBarSmall: {
    width: 60,
    height: 4,
    backgroundColor: colors.neutral.gray300 + '80',
    borderRadius: 2,
    overflow: 'hidden',
  },
  expFillSmall: {
    height: '100%',
    backgroundColor: colors.accent.gold,
    borderRadius: 2,
  },
  headerRight: {
    width: 40,
  },
  statusSection: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    padding: spacing.lg,
    gap: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
    ...shadows.sm,
  },
  actionsContainer: {
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.neutral.gray300 + '50',
    ...shadows.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
});
