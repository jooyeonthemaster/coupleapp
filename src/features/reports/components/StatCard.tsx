import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from '@components/ui/Text';

interface StatCardProps {
  value: number;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  comparison?: number; // percentage change from previous period
  delay?: number;
}

/** Animated number that counts up */
function AnimatedNumber({
  value,
  delay = 0,
}: {
  value: number;
  delay: number;
}) {
  const animValue = useSharedValue(0);
  const [display, setDisplay] = React.useState(0);

  useEffect(() => {
    animValue.value = withTiming(value, {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });

    // Use a JS interval for the display value since we can't use
    // reanimated text props in standard Text components
    const startTime = Date.now() + delay;
    const duration = 1200;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed < 0) return;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // cubic ease out
      setDisplay(Math.round(eased * value));
      if (progress >= 1) clearInterval(interval);
    }, 16);

    return () => clearInterval(interval);
  }, [value, animValue, delay]);

  return (
    <Text variant="h1" weight="bold" color={colors.neutral.cream}>
      {display.toLocaleString()}
    </Text>
  );
}

export function StatCard({
  value,
  label,
  icon,
  iconColor = colors.accent.gold,
  comparison,
  delay = 0,
}: StatCardProps) {
  const hasComparison = comparison !== undefined && comparison !== 0;
  const isPositive = (comparison ?? 0) > 0;

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <AnimatedNumber value={value} delay={delay} />
      <Text variant="bodySmall" color={colors.neutral.gray400}>
        {label}
      </Text>
      {hasComparison && (
        <View style={styles.comparisonRow}>
          <Ionicons
            name={isPositive ? 'arrow-up' : 'arrow-down'}
            size={12}
            color={
              isPositive ? colors.semantic.success : colors.semantic.error
            }
          />
          <Text
            variant="caption"
            weight="semiBold"
            color={
              isPositive ? colors.semantic.success : colors.semantic.error
            }
          >
            {Math.abs(comparison!)}%
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary.navyLight,
    borderRadius: borders.radius.lg,
    padding: spacing.base,
    alignItems: 'center',
    gap: 4,
    minWidth: 100,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
});
