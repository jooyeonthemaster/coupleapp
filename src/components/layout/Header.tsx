import React from 'react';
import { View, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { Text } from '../ui/Text';

interface HeaderProps {
  /** Title text displayed in the center. */
  title: string;
  /** Called when the back arrow is pressed. Omit to hide the back button. */
  onBack?: () => void;
  /** Optional element rendered on the right side. */
  rightAction?: React.ReactNode;
  /** Use a transparent background instead of navy. */
  transparent?: boolean;
  /** Remove the bottom border. */
  borderless?: boolean;
  /** Additional style on the header container. */
  style?: ViewStyle;
}

const HEADER_HEIGHT = 56;
const BACK_ICON_SIZE = 24;

function BackIcon() {
  return (
    <Svg
      width={BACK_ICON_SIZE}
      height={BACK_ICON_SIZE}
      viewBox="0 0 24 24"
      fill="none"
    >
      <Path
        d="M15 18L9 12L15 6"
        stroke={colors.neutral.cream}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function Header({
  title,
  onBack,
  rightAction,
  transparent = false,
  borderless = false,
  style,
}: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        { paddingTop: insets.top },
        !transparent && styles.opaqueBackground,
        !borderless && styles.border,
        style,
      ]}
    >
      <View style={styles.container}>
        {/* Left slot: back button */}
        <View style={styles.side}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={12}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <BackIcon />
            </Pressable>
          ) : null}
        </View>

        {/* Center slot: title */}
        <View style={styles.titleContainer}>
          <Text
            variant="body"
            weight="semiBold"
            color={colors.neutral.cream}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>

        {/* Right slot: custom action */}
        <View style={[styles.side, styles.rightSide]}>
          {rightAction ?? null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    zIndex: 10,
  },
  opaqueBackground: {
    backgroundColor: colors.primary.navy,
  },
  border: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral.gray600,
  },
  container: {
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
  },
  side: {
    width: 48,
    justifyContent: 'center',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
  },
});
