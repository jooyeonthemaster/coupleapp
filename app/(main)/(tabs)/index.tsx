import React, { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen } from '@components/layout/Screen';
import { TabScreenHeader } from '@components/layout/TabScreenHeader';
import { Skeleton } from '@components/ui/Skeleton';
import { SlimeHome } from '@features/home/components/SlimeHome';
import { SlimeCreation } from '@features/pet/components/SlimeCreation';
import { CouplePrompt } from '@features/home/components/CouplePrompt';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import { usePetQuery } from '@queries/pet/usePetQuery';
import { useCreatePetMutation } from '@queries/pet/usePetMutations';
import { useTranslation } from 'react-i18next';
import { useUIStore } from '@stores/uiStore';

export default function HomeScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const partner = useCoupleStore((s) => s.partner);

  const showToast = useUIStore((s) => s.showToast);
  const coupleId = couple?.id;
  const { data: pet, isLoading: petLoading } = usePetQuery(coupleId);
  const createPetMutation = useCreatePetMutation(coupleId);

  const userName = user?.nickname || user?.name || '';
  const partnerName = partner?.nickname || partner?.name;
  const titleText = partnerName
    ? `${userName} & ${partnerName}`
    : userName || t('tabs.home');

  const hour = new Date().getHours();
  const greeting =
    hour < 6
      ? t('home.goodNight')
      : hour < 12
        ? t('home.goodMorning')
        : hour < 18
          ? t('home.goodAfternoon')
          : t('home.goodEvening');

  const handleCreatePet = useCallback(
    (name: string, colorId: string) => {
      if (!coupleId) {
        showToast(t('errors.noCoupleId', '커플 연결이 필요합니다'), 'error');
        return;
      }
      createPetMutation.mutate(
        { name, species: `slime_${colorId}` },
        {
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : t('errors.generic', '슬라임 생성에 실패했어요'),
              'error',
            );
          },
        },
      );
    },
    [coupleId, createPetMutation, showToast, t],
  );

  // Loading state
  if (petLoading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <Skeleton variant="circular" width={200} height={200} />
          <Skeleton width={120} height={24} />
          <Skeleton width={80} height={16} />
        </View>
      </Screen>
    );
  }

  // No couple — guide user to connect first
  if (!coupleId) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <CouplePrompt />
      </Screen>
    );
  }

  // No pet — show creation flow
  if (!pet) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <SlimeCreation
          onComplete={handleCreatePet}
          loading={createPetMutation.isPending}
        />
      </Screen>
    );
  }

  // Has pet — show slime home
  return (
    <Screen
      edges={['top', 'left', 'right']}
      stickyHeader={
        <TabScreenHeader
          title={titleText}
          subtitle={greeting}
          accentColor={colors.accent.jade}
        />
      }
    >
      <SlimeHome
        petName={pet.name}
        petLevel={pet.level}
        petMood={pet.mood}
        petExp={pet.exp}
        petExpToNext={pet.exp_to_next_level}
        petSpecies={pet.species}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
});
