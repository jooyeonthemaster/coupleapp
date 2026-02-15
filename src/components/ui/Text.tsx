import React from 'react';
import {
  Text as RNText,
  TextProps as RNTextProps,
  TextStyle,
  StyleSheet,
} from 'react-native';
import { colors } from '@theme/colors';
import { typography } from '@theme/typography';

type TextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodySmall'
  | 'caption'
  | 'label'
  | 'overline';

type TextWeight = 'regular' | 'medium' | 'semiBold' | 'bold';

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  weight?: TextWeight;
  children: React.ReactNode;
}

const variantStyles: Record<TextVariant, TextStyle> = {
  h1: {
    fontSize: typography.size['3xl'],
    lineHeight: typography.size['3xl'] * typography.lineHeight.tight,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: typography.letterSpacing.tight,
  },
  h2: {
    fontSize: typography.size['2xl'],
    lineHeight: typography.size['2xl'] * typography.lineHeight.tight,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: typography.letterSpacing.tight,
  },
  h3: {
    fontSize: typography.size.xl,
    lineHeight: typography.size.xl * typography.lineHeight.tight,
    fontWeight: typography.fontWeight.semiBold,
    letterSpacing: typography.letterSpacing.normal,
  },
  body: {
    fontSize: typography.size.base,
    lineHeight: typography.size.base * typography.lineHeight.normal,
    fontWeight: typography.fontWeight.regular,
    letterSpacing: typography.letterSpacing.normal,
  },
  bodySmall: {
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: typography.fontWeight.regular,
    letterSpacing: typography.letterSpacing.normal,
  },
  caption: {
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: typography.fontWeight.regular,
    letterSpacing: typography.letterSpacing.wide,
  },
  label: {
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.tight,
    fontWeight: typography.fontWeight.semiBold,
    letterSpacing: typography.letterSpacing.wide,
    textTransform: 'uppercase',
  },
  overline: {
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.tight,
    fontWeight: typography.fontWeight.medium,
    letterSpacing: typography.letterSpacing.wider,
    textTransform: 'uppercase',
  },
};

const weightStyles: Record<TextWeight, TextStyle> = {
  regular: { fontWeight: typography.fontWeight.regular },
  medium: { fontWeight: typography.fontWeight.medium },
  semiBold: { fontWeight: typography.fontWeight.semiBold },
  bold: { fontWeight: typography.fontWeight.bold },
};

export function Text({
  variant = 'body',
  color,
  align,
  weight,
  style,
  children,
  ...rest
}: TextProps) {
  const computedStyle: TextStyle[] = [
    styles.base,
    variantStyles[variant],
    weight ? weightStyles[weight] : undefined,
    color ? { color } : undefined,
    align ? { textAlign: align } : undefined,
    style as TextStyle,
  ].filter(Boolean) as TextStyle[];

  return (
    <RNText style={computedStyle} {...rest}>
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  base: {
    color: colors.neutral.cream,
    fontFamily: typography.fontFamily.regular,
  },
});
