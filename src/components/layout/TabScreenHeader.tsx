import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../ui/Text';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';

interface TabScreenHeaderProps {
  /** Main title displayed in the header bar. */
  title: string;
  /** Optional subtitle shown to the right of the title as a small tag. */
  subtitle?: string;
  /** Optional element rendered on the right side (e.g. avatar, icon button). */
  rightAction?: React.ReactNode;
  /** Optional left icon element (defaults to none). */
  leftIcon?: React.ReactNode;
  /** Accent color for the title indicator dot. Defaults to gold. */
  accentColor?: string;
  /** Additional style on the container. */
  style?: ViewStyle;
}

function BellIcon({ color = colors.neutral.gray400, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.73 21a2 2 0 0 1-3.46 0"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * App-style navigation bar for main tab screens.
 * Visually distinct from content with background tint, accent indicator, and action slots.
 */
export function TabScreenHeader({
  title,
  subtitle,
  rightAction,
  leftIcon,
  accentColor = colors.accent.gold,
  style,
}: TabScreenHeaderProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.bar}>
        {/* Left: optional icon + title */}
        <View style={styles.leftSection}>
          {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
          <View style={styles.titleRow}>
            <View style={[styles.titleDot, { backgroundColor: accentColor }]} />
            <Text
              variant="body"
              weight="bold"
              color={colors.neutral.cream}
              style={styles.titleText}
              numberOfLines={1}
            >
              {title}
            </Text>
          </View>
          {subtitle ? (
            <View style={styles.subtitleBadge}>
              <Text variant="caption" color={colors.neutral.gray400} style={styles.subtitleText}>
                {subtitle}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Right: action slot or default bell */}
        <View style={styles.rightSection}>
          {rightAction ?? (
            <Pressable style={styles.iconButton} hitSlop={8}>
              <BellIcon />
            </Pressable>
          )}
        </View>
      </View>
      <View style={styles.separator} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary.navy,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    paddingHorizontal: spacing.base,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  leftIcon: {
    marginRight: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  titleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  titleText: {
    fontSize: 17,
    letterSpacing: -0.3,
  },
  subtitleBadge: {
    backgroundColor: colors.primary.navyLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borders.radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.neutral.gray600,
  },
  subtitleText: {
    fontSize: 11,
    lineHeight: 15,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginLeft: spacing.md,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.neutral.gray600,
  },
});
