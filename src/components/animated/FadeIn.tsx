import React, { useEffect } from 'react';
import { ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { animationConfig } from '@theme/animations';

interface FadeInProps {
  children: React.ReactNode;
  /** Animation duration in ms. Defaults to normal (300ms). */
  duration?: number;
  /** Delay before animation starts in ms. */
  delay?: number;
  /** Initial vertical offset for a slide-up effect. 0 for pure fade. */
  translateY?: number;
  /** Initial horizontal offset for a slide effect. */
  translateX?: number;
  style?: ViewStyle;
}

export function FadeIn({
  children,
  duration = animationConfig.duration.normal,
  delay = 0,
  translateY = 12,
  translateX = 0,
  style,
}: FadeInProps) {
  const opacity = useSharedValue(0);
  const offsetY = useSharedValue(translateY);
  const offsetX = useSharedValue(translateX);

  useEffect(() => {
    const timingConfig = {
      duration,
      easing: Easing.out(Easing.cubic),
    };

    opacity.value = withDelay(delay, withTiming(1, timingConfig));
    offsetY.value = withDelay(delay, withTiming(0, timingConfig));
    offsetX.value = withDelay(delay, withTiming(0, timingConfig));
  }, [opacity, offsetY, offsetX, duration, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: offsetY.value },
      { translateX: offsetX.value },
    ],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}
