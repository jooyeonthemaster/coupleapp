import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Image, ImageSource } from 'expo-image';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';
import { borders } from '@theme/borders';
import { Text } from './Text';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  source?: ImageSource | string;
  name?: string;
  size?: AvatarSize;
  borderColor?: string;
  showBorder?: boolean;
  style?: ViewStyle;
}

const sizeMap: Record<AvatarSize, { dimension: number; fontSize: number; borderWidth: number }> = {
  sm: { dimension: 32, fontSize: typography.size.xs, borderWidth: 1.5 },
  md: { dimension: 48, fontSize: typography.size.base, borderWidth: 2 },
  lg: { dimension: 64, fontSize: typography.size.lg, borderWidth: 2.5 },
  xl: { dimension: 96, fontSize: typography.size['2xl'], borderWidth: 3 },
};

// Deterministic color from name string
const fallbackColors = [
  colors.accent.gold,
  colors.accent.rose,
  colors.accent.jade,
  colors.accent.goldDark,
  colors.accent.roseDark,
  colors.accent.jadeDark,
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function getColorFromName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return fallbackColors[Math.abs(hash) % fallbackColors.length];
}

export function Avatar({
  source,
  name,
  size = 'md',
  borderColor = colors.accent.gold,
  showBorder = false,
  style,
}: AvatarProps) {
  const [imageError, setImageError] = useState(false);
  const config = sizeMap[size];

  const initials = useMemo(
    () => (name ? getInitials(name) : '?'),
    [name],
  );

  const bgColor = useMemo(
    () => (name ? getColorFromName(name) : colors.neutral.gray500),
    [name],
  );

  const resolvedSource = typeof source === 'string' ? { uri: source } : source;
  const showImage = resolvedSource && !imageError;

  return (
    <View
      style={[
        styles.container,
        {
          width: config.dimension,
          height: config.dimension,
          borderRadius: config.dimension / 2,
          backgroundColor: showImage ? colors.primary.navyMedium : bgColor,
        },
        showBorder && {
          borderWidth: config.borderWidth,
          borderColor,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={name ? `Avatar of ${name}` : 'Avatar'}
    >
      {showImage ? (
        <Image
          source={resolvedSource}
          style={{
            width: config.dimension - (showBorder ? config.borderWidth * 2 : 0),
            height: config.dimension - (showBorder ? config.borderWidth * 2 : 0),
            borderRadius: config.dimension / 2,
          }}
          contentFit="cover"
          transition={200}
          onError={() => setImageError(true)}
        />
      ) : (
        <Text
          variant="body"
          weight="semiBold"
          color={colors.neutral.white}
          style={{ fontSize: config.fontSize }}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
