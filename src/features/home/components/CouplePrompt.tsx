import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { FadeInDown, Easing } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Text } from '@components/ui/Text';
import { Button } from '@components/ui/Button';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { lightImpact } from '@lib/utils/haptics';

function HeartLinkIcon() {
  return (
    <Svg width={80} height={80} viewBox="0 0 24 24" fill="none">
      <Circle
        cx={8}
        cy={9}
        r={3}
        stroke={colors.accent.gold}
        strokeWidth={1.5}
        fill="none"
      />
      <Circle
        cx={16}
        cy={9}
        r={3}
        stroke={colors.accent.rose}
        strokeWidth={1.5}
        fill="none"
      />
      <Path
        d="M2 19c0-3.5 3-6 6-6h8c3 0 6 2.5 6 6"
        stroke={colors.accent.jade}
        strokeWidth={1.5}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M12 14l-1.5 1.5a1.5 1.5 0 0 0 0 2.12L12 19.12l1.5-1.5a1.5 1.5 0 0 0 0-2.12L12 14z"
        fill={colors.accent.rose}
        opacity={0.6}
      />
    </Svg>
  );
}

export function CouplePrompt() {
  const { t } = useTranslation();
  const router = useRouter();

  const handleConnect = () => {
    lightImpact();
    router.push('/(onboarding)/couple-link');
  };

  return (
    <View style={styles.container}>
      <Animated.View
        entering={FadeInDown.duration(500).easing(Easing.out(Easing.ease))}
        style={styles.content}
      >
        <View style={styles.iconArea}>
          <HeartLinkIcon />
        </View>

        <View style={styles.textArea}>
          <Text variant="h2" color={colors.neutral.cream} align="center">
            {t('onboarding.coupleLink')}
          </Text>
          <Text
            variant="body"
            color={colors.neutral.gray300}
            align="center"
            style={styles.desc}
          >
            {t('home.couplePromptDesc', '파트너와 연결하면 함께 키우는 슬라임을 만들 수 있어요')}
          </Text>
        </View>

        <View style={styles.actions}>
          <Button onPress={handleConnect} size="lg" fullWidth>
            {t('onboarding.coupleLink')}
          </Button>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: {
    alignItems: 'center',
  },
  iconArea: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
    borderWidth: borders.width.thin,
    borderColor: colors.neutral.gray700,
  },
  textArea: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  desc: {
    lineHeight: 22,
  },
  actions: {
    width: '100%',
    paddingHorizontal: spacing.xl,
  },
});
