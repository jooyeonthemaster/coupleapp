import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { Text } from '@components/ui';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import type { ElementBalance } from '../bazi/types';
import { ELEMENT_COLORS, ELEMENT_EMOJI } from '../bazi/types';
import { ELEMENT_ORDER } from '../bazi/elements';

interface ElementWheelProps {
  balance: ElementBalance;
  /** Render as horizontal bars instead of the circular layout. */
  variant?: 'bars' | 'circle';
}

function ElementBar({
  element,
  value,
  maxValue,
  index,
}: {
  element: keyof ElementBalance;
  value: number;
  maxValue: number;
  index: number;
}) {
  const widthAnim = useSharedValue(0);

  useEffect(() => {
    widthAnim.value = withDelay(
      index * 100,
      withTiming(value / maxValue, {
        duration: 800,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [value, maxValue, index, widthAnim]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${widthAnim.value * 100}%` as unknown as number,
  }));

  const color = ELEMENT_COLORS[element];

  return (
    <View style={styles.barRow}>
      <View style={styles.barLabel}>
        <Text variant="bodySmall" color={color}>
          {ELEMENT_EMOJI[element]}
        </Text>
        <Text variant="caption" color={color} style={styles.elementName}>
          {element.charAt(0).toUpperCase() + element.slice(1)}
        </Text>
      </View>
      <View style={styles.barTrack}>
        <Animated.View
          style={[styles.barFill, { backgroundColor: color }, barStyle]}
        />
      </View>
      <Text variant="caption" color={colors.neutral.gray300} style={styles.barValue}>
        {value.toFixed(1)}
      </Text>
    </View>
  );
}

function CircleNode({
  element,
  value,
  angle,
  radius,
  index,
}: {
  element: keyof ElementBalance;
  value: number;
  angle: number;
  radius: number;
  index: number;
}) {
  const scale = useSharedValue(0);

  useEffect(() => {
    scale.value = withDelay(
      index * 150,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.back(1.5)) }),
    );
  }, [index, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const x = radius * Math.cos(angle) + radius;
  const y = radius * Math.sin(angle) + radius;
  const color = ELEMENT_COLORS[element];
  const nodeSize = Math.max(32, Math.min(52, value * 10));

  return (
    <Animated.View
      style={[
        styles.circleNode,
        {
          left: x - nodeSize / 2,
          top: y - nodeSize / 2,
          width: nodeSize,
          height: nodeSize,
          borderRadius: nodeSize / 2,
          borderColor: color,
          backgroundColor: `${color}20`,
        },
        animStyle,
      ]}
    >
      <Text style={{ fontSize: 14, lineHeight: 18 }}>{ELEMENT_EMOJI[element]}</Text>
      <Text variant="caption" color={color} style={{ fontSize: 9, lineHeight: 11 }}>
        {value.toFixed(1)}
      </Text>
    </Animated.View>
  );
}

export function ElementWheel({ balance, variant = 'bars' }: ElementWheelProps) {
  const maxValue = Math.max(
    ...ELEMENT_ORDER.map((el) => balance[el]),
    1,
  );

  if (variant === 'bars') {
    return (
      <View style={styles.barsContainer}>
        <Text
          variant="label"
          color={colors.accent.gold}
          align="center"
          style={styles.sectionTitle}
        >
          Element Balance
        </Text>
        {ELEMENT_ORDER.map((el, i) => (
          <ElementBar
            key={el}
            element={el}
            value={balance[el]}
            maxValue={maxValue}
            index={i}
          />
        ))}
      </View>
    );
  }

  // Circle layout
  const circleRadius = 80;
  const containerSize = circleRadius * 2 + 60;

  return (
    <View style={[styles.circleContainer, { width: containerSize, height: containerSize }]}>
      {ELEMENT_ORDER.map((el, i) => {
        const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return (
          <CircleNode
            key={el}
            element={el}
            value={balance[el]}
            angle={angle}
            radius={circleRadius}
            index={i}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barsContainer: {
    paddingVertical: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  barLabel: {
    width: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  elementName: {
    textTransform: 'capitalize',
  },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: colors.primary.navyMedium,
    borderRadius: borders.radius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: borders.radius.full,
    minWidth: 4,
  },
  barValue: {
    width: 30,
    textAlign: 'right',
  },
  circleContainer: {
    alignSelf: 'center',
    position: 'relative',
  },
  circleNode: {
    position: 'absolute',
    borderWidth: borders.width.thick,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
