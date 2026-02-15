import React from 'react';
import { ScrollView, StyleSheet, ViewStyle, StatusBar } from 'react-native';
import {
  SafeAreaView,
  Edge,
} from 'react-native-safe-area-context';
import { colors } from '@theme/colors';

interface ScreenProps {
  children: React.ReactNode;
  /** Background color of the screen. Defaults to primary navy. */
  backgroundColor?: string;
  /** SafeAreaView edges to apply. Defaults to all edges. */
  edges?: Edge[];
  /** Wrap content in a ScrollView. */
  scrollable?: boolean;
  /** StatusBar bar style. Defaults to dark-content for light backgrounds. */
  statusBarStyle?: 'light-content' | 'dark-content';
  /** Additional style on the SafeAreaView wrapper. */
  style?: ViewStyle;
  /** Additional style on the ScrollView content container. */
  contentContainerStyle?: ViewStyle;
  /** Keyboard should persist taps behavior for ScrollView. */
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  /** Element rendered above the ScrollView (fixed, non-scrolling). */
  stickyHeader?: React.ReactNode;
}

export function Screen({
  children,
  backgroundColor = colors.primary.navy,
  edges = ['top', 'bottom', 'left', 'right'],
  scrollable = false,
  statusBarStyle = 'dark-content',
  style,
  contentContainerStyle,
  keyboardShouldPersistTaps = 'handled',
  stickyHeader,
}: ScreenProps) {
  return (
    <SafeAreaView
      edges={edges}
      style={[styles.container, { backgroundColor }, style]}
    >
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor={backgroundColor}
        translucent={false}
      />
      {stickyHeader}
      {scrollable ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            contentContainerStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          bounces
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
