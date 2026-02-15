import React, { useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import { usePetStore } from '@stores/petStore';
import { lightImpact, mediumImpact } from '@lib/utils/haptics';
import { animationConfig } from '@theme/animations';
import type { SlimeTouchGesture, SlimeTouchZone } from '@lib/types/pet';
import {
  TOUCH_EXPRESSION_MAP,
  TAP_ESCALATION,
  getTouchZone,
} from '../engine/SlimeEmotionEngine';
import type { SlimeDeformationState } from '../hooks/useSlimeDeformation';

interface PetInteractionProps {
  children: React.ReactNode;
  onTap?: () => void;
  onLongPress?: () => void;
  onSwipe?: (direction: string) => void;
  onDoubleTap?: () => void;
  disabled?: boolean;
  slimeSize?: number;
  /** When provided, pan/pinch gestures drive soft-body deformation */
  deformation?: SlimeDeformationState;
}

// ─── Swipe threshold ────────────────────────────────────────────
const SWIPE_THRESHOLD = 40;
const SWIPE_VELOCITY_THRESHOLD = 300;

export function PetInteraction({
  children,
  onTap,
  onLongPress,
  onSwipe,
  onDoubleTap,
  disabled = false,
  slimeSize = 200,
  deformation,
}: PetInteractionProps) {
  const addExp = usePetStore((s) => s.addExp);
  const setInteracting = usePetStore((s) => s.setInteracting);
  const setExpression = usePetStore((s) => s.setExpression);
  const pushEmotion = usePetStore((s) => s.pushEmotion);
  const recordTouch = usePetStore((s) => s.recordTouch);
  const incrementConsecutiveTaps = usePetStore((s) => s.incrementConsecutiveTaps);
  const resetConsecutiveTaps = usePetStore((s) => s.resetConsecutiveTaps);

  const tapCount = useRef(0);
  const consecutiveTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const petScale = useSharedValue(1);
  const petRotate = useSharedValue(0);
  const petTranslateX = useSharedValue(0);
  const petTranslateY = useSharedValue(0);

  // ─── SVG coordinate conversion ─────────────────────────────
  // The SVG viewBox is 200x220, rendered at slimeSize x (slimeSize+20).
  // Gestures report coords in the Animated.View's local frame.
  const viewSize = 200;

  // ─── Expression resolver ──────────────────────────────────────
  const resolveAndSetExpression = useCallback((gesture: SlimeTouchGesture, zone: SlimeTouchZone) => {
    const key = `${gesture}_${zone}`;
    const fallbackKey = gesture;
    const candidates = TOUCH_EXPRESSION_MAP[key] ?? TOUCH_EXPRESSION_MAP[fallbackKey] ?? ['content'];
    const selected = candidates[Math.floor(Math.random() * candidates.length)];

    setExpression(selected);
    pushEmotion(selected);
    recordTouch(gesture, zone);
  }, [setExpression, pushEmotion, recordTouch]);

  // ─── Tap escalation tracker ───────────────────────────────────
  const handleTapEscalation = useCallback(() => {
    tapCount.current += 1;
    incrementConsecutiveTaps();

    const thresholds = Object.keys(TAP_ESCALATION)
      .map(Number)
      .sort((a, b) => b - a);

    for (const threshold of thresholds) {
      if (tapCount.current >= threshold) {
        setExpression(TAP_ESCALATION[threshold]);
        break;
      }
    }

    if (consecutiveTapTimer.current) {
      clearTimeout(consecutiveTapTimer.current);
    }
    consecutiveTapTimer.current = setTimeout(() => {
      tapCount.current = 0;
      resetConsecutiveTaps();
    }, 2000);
  }, [incrementConsecutiveTaps, resetConsecutiveTaps, setExpression]);

  // ─── Gesture: TAP ─────────────────────────────────────────────
  const handleTapJS = useCallback(
    (x: number, y: number) => {
      lightImpact();
      const zone = getTouchZone(x, y, slimeSize);
      addExp(5);
      resolveAndSetExpression('tap', zone);
      handleTapEscalation();
      onTap?.();
    },
    [addExp, resolveAndSetExpression, handleTapEscalation, onTap, slimeSize],
  );

  // ─── Gesture: DOUBLE TAP ─────────────────────────────────────
  const handleDoubleTapJS = useCallback(
    (x: number, y: number) => {
      lightImpact();
      const zone = getTouchZone(x, y, slimeSize);
      addExp(10);
      resolveAndSetExpression('double_tap', zone);
      onDoubleTap?.();
    },
    [addExp, resolveAndSetExpression, onDoubleTap, slimeSize],
  );

  // ─── Gesture: LONG PRESS ─────────────────────────────────────
  const handleLongPressJS = useCallback(
    (x: number, y: number) => {
      mediumImpact();
      const zone = getTouchZone(x, y, slimeSize);
      setInteracting(true);
      addExp(15);

      if (zone === 'head') {
        resolveAndSetExpression('pat', zone);
      } else if (zone === 'belly') {
        resolveAndSetExpression('long_press', 'belly');
      } else if (zone === 'cheek') {
        resolveAndSetExpression('long_press', 'cheek');
      } else {
        resolveAndSetExpression('long_press', zone);
      }

      onLongPress?.();

      setTimeout(() => {
        setInteracting(false);
      }, 2500);
    },
    [setInteracting, addExp, resolveAndSetExpression, onLongPress, slimeSize],
  );

  // ─── Gesture: SWIPE (only triggered for large/fast swipes without deformation) ──
  const handleSwipeJS = useCallback(
    (direction: 'up' | 'down' | 'left' | 'right', x: number, y: number) => {
      lightImpact();
      const gesture: SlimeTouchGesture = `swipe_${direction}`;
      const zone = getTouchZone(x, y, slimeSize);
      addExp(8);
      resolveAndSetExpression(gesture, zone);
      onSwipe?.(direction);
    },
    [addExp, resolveAndSetExpression, onSwipe, slimeSize],
  );

  // ─── Gesture Definitions ─────────────────────────────────────

  const tapGesture = Gesture.Tap()
    .enabled(!disabled)
    .maxDuration(250)
    .onStart((event) => {
      petScale.value = withSequence(
        withSpring(0.9, animationConfig.spring.stiff),
        withSpring(1.08, animationConfig.spring.bouncy),
        withSpring(1, animationConfig.spring.gentle),
      );
      runOnJS(handleTapJS)(event.x, event.y);
    });

  const doubleTapGesture = Gesture.Tap()
    .enabled(!disabled)
    .numberOfTaps(2)
    .maxDuration(300)
    .onStart((event) => {
      petScale.value = withSequence(
        withSpring(0.85, animationConfig.spring.stiff),
        withSpring(1.15, animationConfig.spring.bouncy),
        withSpring(0.95, animationConfig.spring.bouncy),
        withSpring(1, animationConfig.spring.gentle),
      );
      petRotate.value = withSequence(
        withTiming(-8, { duration: 80 }),
        withTiming(8, { duration: 80 }),
        withTiming(-4, { duration: 80 }),
        withTiming(0, { duration: 100 }),
      );
      runOnJS(handleDoubleTapJS)(event.x, event.y);
    });

  const longPressGesture = Gesture.LongPress()
    .enabled(!disabled)
    .minDuration(500)
    .onStart((event) => {
      petScale.value = withSequence(
        withSpring(1.12, { damping: 8, stiffness: 100 }),
        withSpring(1.05, { damping: 15, stiffness: 150 }),
      );
      petRotate.value = withTiming(3, { duration: 400 });
      runOnJS(handleLongPressJS)(event.x, event.y);
    })
    .onEnd(() => {
      petScale.value = withSpring(1, animationConfig.spring.gentle);
      petRotate.value = withSpring(0, animationConfig.spring.gentle);
    });

  // ─── Pan gesture: deformation OR legacy swipe ─────────────────
  const panGesture = Gesture.Pan()
    .enabled(!disabled)
    .minDistance(8) // lower threshold for responsive deformation
    .onStart((event) => {
      'worklet';
      if (deformation) {
        // Convert gesture coords → SVG coords
        const scaleToSvg = viewSize / slimeSize;
        const svgX = event.x * scaleToSvg;
        const svgY = event.y * scaleToSvg;

        deformation.dragStartX.value = svgX;
        deformation.dragStartY.value = svgY;
        deformation.dragX.value = svgX;
        deformation.dragY.value = svgY;
        deformation.dragActive.value = 1;

        // Find the closest control node to the touch point
        const restNodes = deformation.restNodes;
        let closestIdx = 0;
        let closestDist = 999999;
        for (let i = 0; i < deformation.count; i++) {
          const dx = restNodes[i].restX - svgX;
          const dy = restNodes[i].restY - svgY;
          const dist = dx * dx + dy * dy;
          if (dist < closestDist) {
            closestDist = dist;
            closestIdx = i;
          }
        }
        deformation.grabNodeIdx.value = closestIdx;
      }
    })
    .onUpdate((event) => {
      'worklet';
      if (deformation) {
        const scaleToSvg = viewSize / slimeSize;
        deformation.dragX.value = (event.x) * scaleToSvg;
        deformation.dragY.value = (event.y) * scaleToSvg;
      }
    })
    .onEnd((event) => {
      'worklet';
      if (deformation) {
        deformation.dragActive.value = 0;
        deformation.grabNodeIdx.value = -1;

        // Also trigger swipe expression for large/fast movements
        const { translationX, translationY, velocityX, velocityY } = event;
        const absX = Math.abs(translationX);
        const absY = Math.abs(translationY);

        if (absX > SWIPE_THRESHOLD * 2 || Math.abs(velocityX) > SWIPE_VELOCITY_THRESHOLD * 1.5 ||
            absY > SWIPE_THRESHOLD * 2 || Math.abs(velocityY) > SWIPE_VELOCITY_THRESHOLD * 1.5) {
          if (absX > absY) {
            const dir = translationX > 0 ? 'right' : 'left';
            runOnJS(handleSwipeJS)(dir as 'right' | 'left', event.x, event.y);
          } else {
            const dir = translationY > 0 ? 'down' : 'up';
            runOnJS(handleSwipeJS)(dir as 'down' | 'up', event.x, event.y);
          }
        }
      } else {
        // Legacy swipe-only behavior when no deformation
        const { translationX, translationY, velocityX, velocityY } = event;
        const absX = Math.abs(translationX);
        const absY = Math.abs(translationY);

        if (absX > absY && (absX > SWIPE_THRESHOLD || Math.abs(velocityX) > SWIPE_VELOCITY_THRESHOLD)) {
          const direction = translationX > 0 ? 'right' : 'left';
          petTranslateX.value = withSequence(
            withTiming(translationX > 0 ? 15 : -15, { duration: 100 }),
            withSpring(0, animationConfig.spring.bouncy),
          );
          petRotate.value = withSequence(
            withTiming(translationX > 0 ? 10 : -10, { duration: 100 }),
            withSpring(0, animationConfig.spring.bouncy),
          );
          runOnJS(handleSwipeJS)(direction as 'right' | 'left', event.x, event.y);
        } else if (absY > absX && (absY > SWIPE_THRESHOLD || Math.abs(velocityY) > SWIPE_VELOCITY_THRESHOLD)) {
          const direction = translationY > 0 ? 'down' : 'up';
          petTranslateY.value = withSequence(
            withTiming(translationY > 0 ? 15 : -20, { duration: 100 }),
            withSpring(0, animationConfig.spring.bouncy),
          );
          if (direction === 'up') {
            petScale.value = withSequence(
              withSpring(0.85, animationConfig.spring.stiff),
              withSpring(1.15, animationConfig.spring.bouncy),
              withSpring(1, animationConfig.spring.gentle),
            );
          } else {
            petScale.value = withSequence(
              withSpring(1.1, animationConfig.spring.stiff),
              withSpring(0.92, animationConfig.spring.bouncy),
              withSpring(1, animationConfig.spring.gentle),
            );
          }
          runOnJS(handleSwipeJS)(direction as 'down' | 'up', event.x, event.y);
        }
      }
    });

  // ─── Pinch gesture: two-finger stretch/squash ─────────────────
  const pinchGesture = Gesture.Pinch()
    .enabled(!disabled && !!deformation)
    .onStart((event) => {
      'worklet';
      if (!deformation) return;
      const scaleToSvg = viewSize / slimeSize;
      deformation.pinchCenterX.value = event.focalX * scaleToSvg;
      deformation.pinchCenterY.value = event.focalY * scaleToSvg;
      deformation.pinchScale.value = 1;
      deformation.pinchActive.value = 1;
    })
    .onUpdate((event) => {
      'worklet';
      if (!deformation) return;
      // Clamp scale between 0.5 and 2.0 for reasonable deformation
      const clampedScale = Math.max(0.5, Math.min(2.0, event.scale));
      deformation.pinchScale.value = clampedScale;
      const scaleToSvg = viewSize / slimeSize;
      deformation.pinchCenterX.value = event.focalX * scaleToSvg;
      deformation.pinchCenterY.value = event.focalY * scaleToSvg;
    })
    .onEnd(() => {
      'worklet';
      if (!deformation) return;
      deformation.pinchActive.value = 0;
      deformation.pinchScale.value = 1;
    });

  // ─── Compose gestures ─────────────────────────────────────────
  const tapComposed = Gesture.Exclusive(doubleTapGesture, tapGesture);

  // When deformation is enabled: pan and pinch run simultaneously,
  // taps/longpress are exclusive (highest priority)
  const allGestures = deformation
    ? Gesture.Race(
        longPressGesture,
        Gesture.Simultaneous(
          tapComposed,
          panGesture,
          pinchGesture,
        ),
      )
    : Gesture.Exclusive(longPressGesture, Gesture.Simultaneous(tapComposed, panGesture));

  const petAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: petScale.value },
      { rotate: `${petRotate.value}deg` },
      { translateX: petTranslateX.value },
      { translateY: petTranslateY.value },
    ],
  }));

  return (
    <GestureDetector gesture={allGestures}>
      <Animated.View style={[styles.container, petAnimatedStyle]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
