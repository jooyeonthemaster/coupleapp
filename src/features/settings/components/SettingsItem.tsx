import React, { useCallback } from 'react';
import {
  View,
  Switch,
  StyleSheet,
  Pressable,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@components/ui/Text';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { animationConfig } from '@theme/animations';

type SettingsItemVariant = 'navigation' | 'toggle' | 'value' | 'action';

interface SettingsItemBaseProps {
  /** Icon name from Ionicons */
  icon?: string;
  /** Icon background color */
  iconColor?: string;
  /** Label text */
  label: string;
  /** Optional description below the label */
  description?: string;
  /** Whether to show a divider below this item */
  showDivider?: boolean;
  /** Additional container style */
  style?: ViewStyle;
}

interface NavigationItemProps extends SettingsItemBaseProps {
  variant?: 'navigation';
  /** Display value on the right side */
  value?: string;
  /** Called when the row is pressed */
  onPress: () => void;
}

interface ToggleItemProps extends SettingsItemBaseProps {
  variant: 'toggle';
  /** Current toggle value */
  value: boolean;
  /** Called when toggle changes */
  onValueChange: (value: boolean) => void;
}

interface ValueItemProps extends SettingsItemBaseProps {
  variant: 'value';
  /** Display value on the right side */
  value: string;
}

interface ActionItemProps extends SettingsItemBaseProps {
  variant: 'action';
  /** Called when the row is pressed */
  onPress: () => void;
  /** Whether this is a destructive action (shows red text) */
  destructive?: boolean;
}

type SettingsItemProps =
  | NavigationItemProps
  | ToggleItemProps
  | ValueItemProps
  | ActionItemProps;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SettingsItem(props: SettingsItemProps) {
  const {
    icon,
    iconColor = colors.accent.gold,
    label,
    description,
    showDivider = true,
    style,
    variant = 'navigation',
  } = props;

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (variant === 'navigation' || variant === 'action') {
      scale.value = withSpring(0.98, animationConfig.spring.stiff);
    }
  }, [variant, scale]);

  const handlePressOut = useCallback(() => {
    if (variant === 'navigation' || variant === 'action') {
      scale.value = withSpring(1, animationConfig.spring.gentle);
    }
  }, [variant, scale]);

  const isDestructive =
    variant === 'action' && (props as ActionItemProps).destructive;

  const labelColor = isDestructive
    ? colors.semantic.error
    : colors.neutral.cream;

  const onPress =
    variant === 'navigation'
      ? (props as NavigationItemProps).onPress
      : variant === 'action'
        ? (props as ActionItemProps).onPress
        : undefined;

  const content = (
    <View style={[styles.row, style]}>
      {icon ? (
        <View style={[styles.iconContainer, { backgroundColor: iconColor }]}>
          <Ionicons
            name={icon as any}
            size={18}
            color={colors.neutral.white}
          />
        </View>
      ) : null}

      <View style={styles.labelContainer}>
        <Text
          variant="body"
          color={labelColor}
          weight={isDestructive ? 'semiBold' : undefined}
        >
          {label}
        </Text>
        {description ? (
          <Text
            variant="caption"
            color={colors.neutral.gray400}
            style={styles.description}
          >
            {description}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightContainer}>
        {variant === 'toggle' ? (
          <Switch
            value={(props as ToggleItemProps).value}
            onValueChange={(props as ToggleItemProps).onValueChange}
            trackColor={{
              false: colors.neutral.gray600,
              true: colors.accent.gold,
            }}
            thumbColor={colors.neutral.white}
            ios_backgroundColor={colors.neutral.gray600}
          />
        ) : variant === 'value' ? (
          <Text variant="bodySmall" color={colors.neutral.gray300}>
            {(props as ValueItemProps).value}
          </Text>
        ) : variant === 'navigation' ? (
          <View style={styles.navigationRight}>
            {(props as NavigationItemProps).value ? (
              <Text
                variant="bodySmall"
                color={colors.neutral.gray300}
                style={styles.navValue}
              >
                {(props as NavigationItemProps).value}
              </Text>
            ) : null}
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.neutral.gray400}
            />
          </View>
        ) : null}
      </View>

      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );

  if (variant === 'toggle' || variant === 'value') {
    return content;
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={animatedStyle}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  labelContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  description: {
    marginTop: 2,
  },
  rightContainer: {
    marginLeft: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  navigationRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navValue: {
    marginRight: spacing.xs,
  },
  divider: {
    position: 'absolute',
    bottom: 0,
    left: spacing.base + 32 + spacing.md, // icon offset
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.neutral.gray600,
  },
});
