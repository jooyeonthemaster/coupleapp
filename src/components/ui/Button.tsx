import React, { useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { animationConfig } from '@theme/animations';
import { Text } from './Text';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  onPress: () => void;
  children: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const sizeConfig: Record<ButtonSize, { height: number; paddingH: number; fontSize: number; iconGap: number }> = {
  sm: { height: 36, paddingH: spacing.md, fontSize: typography.size.sm, iconGap: spacing.xs },
  md: { height: 48, paddingH: spacing.lg, fontSize: typography.size.base, iconGap: spacing.sm },
  lg: { height: 56, paddingH: spacing.xl, fontSize: typography.size.md, iconGap: spacing.sm },
};

const variantConfig: Record<ButtonVariant, { container: ViewStyle; text: TextStyle; loadingColor: string }> = {
  primary: {
    container: {
      backgroundColor: colors.accent.gold,
      ...shadows.glow,
    },
    text: {
      color: colors.neutral.white,
    },
    loadingColor: colors.neutral.white,
  },
  secondary: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: borders.width.base,
      borderColor: colors.accent.gold,
    },
    text: {
      color: colors.accent.gold,
    },
    loadingColor: colors.accent.gold,
  },
  ghost: {
    container: {
      backgroundColor: 'transparent',
    },
    text: {
      color: colors.accent.goldDark,
    },
    loadingColor: colors.accent.goldDark,
  },
  danger: {
    container: {
      backgroundColor: colors.semantic.error,
    },
    text: {
      color: colors.neutral.white,
    },
    loadingColor: colors.neutral.white,
  },
};

export function Button({
  onPress,
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
}: ButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.96, animationConfig.spring.stiff);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, animationConfig.spring.gentle);
  }, [scale]);

  const sizeStyles = sizeConfig[size];
  const variantStyles = variantConfig[variant];
  const isDisabled = disabled || loading;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      style={[
        styles.base,
        {
          height: sizeStyles.height,
          paddingHorizontal: sizeStyles.paddingH,
          borderRadius: borders.radius.lg,
        },
        variantStyles.container,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        animatedStyle,
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      accessibilityLabel={children}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variantStyles.loadingColor}
        />
      ) : (
        <View style={[styles.content, { gap: sizeStyles.iconGap }]}>
          {icon && iconPosition === 'left' && icon}
          <Text
            variant="body"
            weight="semiBold"
            style={[
              { fontSize: sizeStyles.fontSize },
              variantStyles.text,
            ]}
          >
            {children}
          </Text>
          {icon && iconPosition === 'right' && icon}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
});
