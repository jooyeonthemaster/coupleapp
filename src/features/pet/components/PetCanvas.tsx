import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { usePetStore } from '@stores/petStore';
import { colors } from '@theme/colors';

import { SlimeCharacter } from './SlimeCharacter';
import { PetAnimation } from './PetAnimation';
import { PetInteraction } from './PetInteraction';
import { useSlimeDeformation } from '../hooks/useSlimeDeformation';

interface PetCanvasProps {
  species?: string;
  size?: number;
}

const SCREEN_WIDTH = Dimensions.get('window').width;

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

function generateStars(count: number, areaWidth: number, areaHeight: number): Star[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: i,
    x: Math.random() * areaWidth,
    y: Math.random() * areaHeight,
    size: 1 + Math.random() * 2,
    delay: Math.random() * 3000,
    duration: 2000 + Math.random() * 2000,
  }));
}

function StarField() {
  const stars = useMemo(
    () => generateStars(20, SCREEN_WIDTH, 320),
    [],
  );

  return (
    <View style={starStyles.container} pointerEvents="none">
      {stars.map((star) => (
        <StarParticle key={star.id} star={star} />
      ))}
    </View>
  );
}

function StarParticle({ star }: { star: Star }) {
  const opacity = useSharedValue(0.2);

  useEffect(() => {
    opacity.value = withDelay(
      star.delay,
      withRepeat(
        withTiming(0.7, {
          duration: star.duration,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true,
      ),
    );
  }, [opacity, star.delay, star.duration]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        starStyles.star,
        {
          left: star.x,
          top: star.y,
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
        },
        animatedStyle,
      ]}
    />
  );
}

const starStyles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  star: {
    position: 'absolute',
    backgroundColor: colors.accent.jade,
  },
});

export function PetCanvas({ species = 'cat', size = 160 }: PetCanvasProps) {
  const { mood, currentAnimation, emotion } = usePetStore();

  const isSlime = species.startsWith('slime');
  const colorId = isSlime ? species.replace('slime_', '') : undefined;
  const expressionId = emotion.currentExpressionId;

  // SVG coordinate system: viewBox is 200x220, cx=100, cy=105, baseRadius=70
  // These must match the values in SlimeCharacter
  const deformation = useSlimeDeformation({
    cx: 100,
    cy: 105,
    baseRadius: 70,
  });

  const slimeSize = size + 40;

  return (
    <View style={styles.container}>
      <StarField />

      <View style={styles.petArea}>
        <PetInteraction
          slimeSize={slimeSize}
          deformation={isSlime ? deformation : undefined}
        >
          {isSlime ? (
            <SlimeCharacter
              size={slimeSize}
              mood={mood}
              colorId={colorId}
              showParticles
              expressionId={expressionId}
              deformation={deformation}
            />
          ) : (
            <PetAnimation mood={mood} animation={currentAnimation} size={size}>
              <View style={[styles.petBody, { width: size, height: size }]}>
                <SlimeCharacter
                  size={size}
                  mood={mood}
                  colorId={colorId}
                  showParticles={false}
                  expressionId={expressionId}
                />
              </View>
            </PetAnimation>
          )}
        </PetInteraction>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 320,
    position: 'relative',
  },
  petArea: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  petBody: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
