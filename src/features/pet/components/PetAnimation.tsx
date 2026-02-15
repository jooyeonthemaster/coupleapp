import React, { useEffect, useCallback } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  cancelAnimation,
  interpolate,
} from 'react-native-reanimated';
import type { PetMood, PetAnimation as PetAnimationType } from '@lib/types/pet';
import { animationConfig } from '@theme/animations';

interface PetAnimationProps {
  mood: PetMood;
  animation: PetAnimationType;
  children: React.ReactNode;
  size?: number;
}

/**
 * PetAnimation controller wraps its children with mood-based and
 * action-based animated styles using Reanimated shared values.
 * Smooth transitions between idle, happy, sad, eating, sleeping states.
 */
export function PetAnimation({
  mood,
  animation,
  children,
  size = 160,
}: PetAnimationProps) {
  // Base animation values
  const floatY = useSharedValue(0);
  const floatRotate = useSharedValue(0);
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const opacity = useSharedValue(1);

  // Breathing / idle
  const breatheScale = useSharedValue(1);

  const startIdleAnimation = useCallback(() => {
    'worklet';
    // Gentle floating motion
    floatY.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(8, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );

    // Subtle breathing
    breatheScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.97, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    // Slight rotation sway
    floatRotate.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
        withTiming(2, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [floatY, breatheScale, floatRotate]);

  const startHappyAnimation = useCallback(() => {
    // Bouncy movement
    floatY.value = withRepeat(
      withSequence(
        withSpring(-14, animationConfig.spring.bouncy),
        withSpring(0, animationConfig.spring.bouncy),
      ),
      -1,
      false,
    );

    // Wiggle
    floatRotate.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 200 }),
        withTiming(5, { duration: 200 }),
        withTiming(0, { duration: 200 }),
      ),
      -1,
      false,
    );

    breatheScale.value = withRepeat(
      withSequence(
        withSpring(1.08, animationConfig.spring.bouncy),
        withSpring(1, animationConfig.spring.bouncy),
      ),
      -1,
      false,
    );
  }, [floatY, floatRotate, breatheScale]);

  const startSadAnimation = useCallback(() => {
    // Slow droopy movement
    floatY.value = withRepeat(
      withSequence(
        withTiming(4, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    floatRotate.value = withTiming(-3, { duration: 1000 });

    breatheScale.value = withRepeat(
      withSequence(
        withTiming(0.96, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [floatY, floatRotate, breatheScale]);

  const startEatingAnimation = useCallback(() => {
    // Chomping motion
    scaleY.value = withRepeat(
      withSequence(
        withTiming(0.92, { duration: 200 }),
        withTiming(1.05, { duration: 200 }),
        withTiming(1, { duration: 200 }),
      ),
      6,
      false,
    );

    floatY.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 200 }),
        withTiming(2, { duration: 200 }),
      ),
      6,
      true,
    );
  }, [scaleY, floatY]);

  const startSleepingAnimation = useCallback(() => {
    // Very slow breathing
    breatheScale.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.96, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    // Slow nod
    floatRotate.value = withTiming(-5, { duration: 2000 });

    floatY.value = withRepeat(
      withSequence(
        withTiming(2, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(-2, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    // Slightly transparent for sleeping effect
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 3000 }),
        withTiming(1, { duration: 3000 }),
      ),
      -1,
      true,
    );
  }, [breatheScale, floatRotate, floatY, opacity]);

  const resetAnimations = useCallback(() => {
    cancelAnimation(floatY);
    cancelAnimation(floatRotate);
    cancelAnimation(scaleX);
    cancelAnimation(scaleY);
    cancelAnimation(breatheScale);
    cancelAnimation(opacity);

    floatY.value = withTiming(0, { duration: 300 });
    floatRotate.value = withTiming(0, { duration: 300 });
    scaleX.value = withTiming(1, { duration: 300 });
    scaleY.value = withTiming(1, { duration: 300 });
    breatheScale.value = withTiming(1, { duration: 300 });
    opacity.value = withTiming(1, { duration: 300 });
  }, [floatY, floatRotate, scaleX, scaleY, breatheScale, opacity]);

  // Apply animation based on current state
  useEffect(() => {
    resetAnimations();

    const timer = setTimeout(() => {
      switch (animation) {
        case 'eat':
          startEatingAnimation();
          break;
        case 'sleep':
          startSleepingAnimation();
          break;
        case 'celebrate':
        case 'play':
          startHappyAnimation();
          break;
        case 'cry':
          startSadAnimation();
          break;
        case 'idle':
        case 'walk':
        case 'talk':
        default:
          // Map mood to idle variant
          if (mood === 'happy' || mood === 'excited') {
            startHappyAnimation();
          } else if (mood === 'sad' || mood === 'angry') {
            startSadAnimation();
          } else if (mood === 'sleepy') {
            startSleepingAnimation();
          } else {
            startIdleAnimation();
          }
          break;
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [
    mood,
    animation,
    resetAnimations,
    startIdleAnimation,
    startHappyAnimation,
    startSadAnimation,
    startEatingAnimation,
    startSleepingAnimation,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatY.value },
      { rotate: `${floatRotate.value}deg` },
      { scaleX: scaleX.value * breatheScale.value },
      { scaleY: scaleY.value * breatheScale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.container,
        { width: size, height: size },
        animatedStyle,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
