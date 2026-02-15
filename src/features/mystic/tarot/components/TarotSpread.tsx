import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@components/ui';
import { FadeIn } from '@components/animated';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import type { TarotCardData } from '../data/cards';
import { TarotCardComponent } from './TarotCard';

export type SpreadType = 'single' | 'three_card' | 'love';

interface DrawnCard extends TarotCardData {
  isReversed: boolean;
}

interface TarotSpreadProps {
  spreadType: SpreadType;
  cards: DrawnCard[];
  onCardPress?: (index: number) => void;
}

const SPREAD_LABELS: Record<SpreadType, string[]> = {
  single: ['Your Reading'],
  three_card: ['Past', 'Present', 'Future'],
  love: ['You', 'Partner', 'Together'],
};

export function TarotSpread({ spreadType, cards, onCardPress }: TarotSpreadProps) {
  const labels = SPREAD_LABELS[spreadType];

  if (spreadType === 'single') {
    const card = cards[0];
    if (!card) return null;

    return (
      <FadeIn style={styles.singleContainer}>
        <Text
          variant="caption"
          color={colors.accent.goldLight}
          align="center"
          style={styles.positionLabel}
        >
          {labels[0]}
        </Text>
        <TarotCardComponent
          card={card}
          isReversed={card.isReversed}
          size="lg"
          onPress={() => onCardPress?.(0)}
        />
      </FadeIn>
    );
  }

  return (
    <View style={styles.spreadContainer}>
      {cards.slice(0, labels.length).map((card, index) => (
        <FadeIn
          key={card.id}
          delay={index * 200}
          style={styles.cardSlot}
        >
          <Text
            variant="caption"
            color={colors.accent.goldLight}
            align="center"
            style={styles.positionLabel}
          >
            {labels[index]}
          </Text>
          <TarotCardComponent
            card={card}
            isReversed={card.isReversed}
            size={spreadType === 'love' ? 'sm' : 'md'}
            onPress={() => onCardPress?.(index)}
          />
        </FadeIn>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  singleContainer: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  spreadContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  cardSlot: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  positionLabel: {
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
});
