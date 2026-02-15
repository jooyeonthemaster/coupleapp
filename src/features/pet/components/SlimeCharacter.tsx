import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Path,
  Defs,
  RadialGradient,
  Stop,
  Circle,
  Ellipse,
  Line,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import type { SlimeExpression } from '../config/slimeExpressions';
import { getExpressionById } from '../config/slimeExpressions';
import type { SlimeDeformationState } from '../hooks/useSlimeDeformation';
import {
  buildDeformedPathWorklet,
  buildDeformedPathWithTransformWorklet,
} from '../hooks/useSlimeDeformation';

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedPath = Animated.createAnimatedComponent(Path);

// ─── Slime color palette type ───────────────────────────────────────
export interface SlimePalette {
  body: string;
  bodyLight: string;
  bodyDark: string;
  bodyDeep: string;
  specular: string;
  cheek: string;
  eye: string;
  eyeWhite: string;
  eyeHighlight: string;
  innerGlow: string;
}

// ─── Color presets ──────────────────────────────────────────────────
export const SLIME_PALETTES: Record<string, SlimePalette> = {
  teal: {
    body: '#14B8A6',
    bodyLight: '#2DD4BF',
    bodyDark: '#0D9488',
    bodyDeep: '#0F766E',
    specular: '#5EEAD4',
    cheek: '#F0736E',
    eye: '#1A2E35',
    eyeWhite: '#F0FDFA',
    eyeHighlight: '#FFFFFF',
    innerGlow: '#2DD4BF',
  },
  rose: {
    body: '#FB7185',
    bodyLight: '#FDA4AF',
    bodyDark: '#E11D48',
    bodyDeep: '#BE123C',
    specular: '#FECDD3',
    cheek: '#FB7185',
    eye: '#1A2E35',
    eyeWhite: '#FFF1F2',
    eyeHighlight: '#FFFFFF',
    innerGlow: '#FDA4AF',
  },
  sky: {
    body: '#38BDF8',
    bodyLight: '#7DD3FC',
    bodyDark: '#0284C7',
    bodyDeep: '#0369A1',
    specular: '#BAE6FD',
    cheek: '#F0736E',
    eye: '#1A2E35',
    eyeWhite: '#F0F9FF',
    eyeHighlight: '#FFFFFF',
    innerGlow: '#7DD3FC',
  },
  lavender: {
    body: '#A78BFA',
    bodyLight: '#C4B5FD',
    bodyDark: '#7C3AED',
    bodyDeep: '#6D28D9',
    specular: '#DDD6FE',
    cheek: '#F0736E',
    eye: '#1A2E35',
    eyeWhite: '#F5F3FF',
    eyeHighlight: '#FFFFFF',
    innerGlow: '#C4B5FD',
  },
  peach: {
    body: '#FB923C',
    bodyLight: '#FDBA74',
    bodyDark: '#EA580C',
    bodyDeep: '#C2410C',
    specular: '#FED7AA',
    cheek: '#FB923C',
    eye: '#1A2E35',
    eyeWhite: '#FFFBEB',
    eyeHighlight: '#FFFFFF',
    innerGlow: '#FDBA74',
  },
};

const DEFAULT_PALETTE = SLIME_PALETTES.teal;

function resolvePalette(colorId?: string): SlimePalette {
  if (!colorId) return DEFAULT_PALETTE;
  return SLIME_PALETTES[colorId] ?? DEFAULT_PALETTE;
}

// ─── Static blob path (fallback when deformation is off) ────────
function buildStaticBlobPath(cx: number, cy: number, r: number): string {
  return [
    `M ${cx} ${cy - r * 0.95}`,
    `C ${cx + r * 0.62} ${cy - r * 0.95},`,
    `  ${cx + r * 1.02} ${cy - r * 0.42},`,
    `  ${cx + r * 1.0} ${cy + r * 0.05}`,
    `C ${cx + r * 0.98} ${cy + r * 0.52},`,
    `  ${cx + r * 0.6} ${cy + r * 0.78},`,
    `  ${cx} ${cy + r * 0.78}`,
    `C ${cx - r * 0.6} ${cy + r * 0.78},`,
    `  ${cx - r * 0.98} ${cy + r * 0.52},`,
    `  ${cx - r * 1.0} ${cy + r * 0.05}`,
    `C ${cx - r * 1.02} ${cy - r * 0.42},`,
    `  ${cx - r * 0.62} ${cy - r * 0.95},`,
    `  ${cx} ${cy - r * 0.95}`,
    'Z',
  ].join(' ');
}

// ─── Ambient particles ──────────────────────────────────────────
interface AmbientParticle {
  id: number;
  startX: number;
  startY: number;
  size: number;
  delay: number;
  duration: number;
}

function generateAmbientParticles(count: number, areaSize: number): AmbientParticle[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: i,
    startX: (Math.random() - 0.5) * areaSize * 1.4,
    startY: (Math.random() - 0.5) * areaSize * 1.2,
    size: 2 + Math.random() * 4,
    delay: Math.random() * 4000,
    duration: 3000 + Math.random() * 3000,
  }));
}

function FloatingParticle({ particle, glowColor }: { particle: AmbientParticle; glowColor: string }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      particle.delay,
      withRepeat(
        withSequence(
          withTiming(0.6, { duration: particle.duration * 0.4, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: particle.duration * 0.6, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
    translateY.value = withDelay(
      particle.delay,
      withRepeat(
        withTiming(-40 - Math.random() * 30, { duration: particle.duration, easing: Easing.out(Easing.ease) }),
        -1,
        false,
      ),
    );
  }, [opacity, translateY, particle]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: '50%',
          top: '50%',
          marginLeft: particle.startX,
          marginTop: particle.startY,
          width: particle.size,
          height: particle.size,
          borderRadius: particle.size / 2,
          backgroundColor: glowColor,
        },
        style,
      ]}
      pointerEvents="none"
    />
  );
}

// ─── Mouth path builders ────────────────────────────────────────
function buildMouthPath(
  cx: number,
  mouthY: number,
  expr: SlimeExpression,
): string {
  const { curve, width, openAmount, shape } = expr.mouth;
  const w = 9 * width;

  switch (shape) {
    case 'smile': {
      const curvature = 4 + curve * 6;
      if (openAmount > 0.3) {
        return `M ${cx - w} ${mouthY} Q ${cx} ${mouthY + curvature}, ${cx + w} ${mouthY} Q ${cx} ${mouthY + curvature * 0.4}, ${cx - w} ${mouthY}`;
      }
      return `M ${cx - w} ${mouthY} Q ${cx} ${mouthY + curvature}, ${cx + w} ${mouthY}`;
    }
    case 'frown': {
      const sadness = Math.abs(curve) * 6;
      return `M ${cx - w} ${mouthY} Q ${cx} ${mouthY - sadness}, ${cx + w} ${mouthY}`;
    }
    case 'o': {
      const ry = 3 + openAmount * 5;
      const rx = 3 + openAmount * 2;
      return `M ${cx - rx} ${mouthY} A ${rx} ${ry} 0 1 0 ${cx + rx} ${mouthY} A ${rx} ${ry} 0 1 0 ${cx - rx} ${mouthY}`;
    }
    case 'flat':
      return `M ${cx - w} ${mouthY} L ${cx + w} ${mouthY}`;
    case 'wavy':
      return `M ${cx - w} ${mouthY} Q ${cx - w / 2} ${mouthY - 3}, ${cx} ${mouthY} Q ${cx + w / 2} ${mouthY + 3}, ${cx + w} ${mouthY}`;
    case 'teeth': {
      const curvature2 = 3 + curve * 4;
      return `M ${cx - w} ${mouthY} Q ${cx} ${mouthY + curvature2}, ${cx + w} ${mouthY} M ${cx - w * 0.6} ${mouthY + 1} L ${cx - w * 0.3} ${mouthY + 3} L ${cx} ${mouthY + 1} L ${cx + w * 0.3} ${mouthY + 3} L ${cx + w * 0.6} ${mouthY + 1}`;
    }
    case 'tongue': {
      const curvature3 = 4 + curve * 5;
      return `M ${cx - w} ${mouthY} Q ${cx} ${mouthY + curvature3}, ${cx + w} ${mouthY} M ${cx - 2} ${mouthY + curvature3 * 0.7} Q ${cx} ${mouthY + curvature3 + 4}, ${cx + 2} ${mouthY + curvature3 * 0.7}`;
    }
    case 'pout':
      return `M ${cx - w * 0.6} ${mouthY} Q ${cx - w * 0.3} ${mouthY + 2}, ${cx} ${mouthY + 3} Q ${cx + w * 0.3} ${mouthY + 2}, ${cx + w * 0.6} ${mouthY}`;
    default:
      return `M ${cx - w} ${mouthY} Q ${cx} ${mouthY + 4}, ${cx + w} ${mouthY}`;
  }
}

// ─── Main SlimeCharacter component ──────────────────────────────
interface SlimeCharacterProps {
  size?: number;
  mood?: string;
  colorId?: string;
  isInteracting?: boolean;
  showParticles?: boolean;
  expressionId?: string;
  /** Pass deformation state to enable soft-body physics */
  deformation?: SlimeDeformationState;
}

export function SlimeCharacter({
  size = 200,
  mood = 'neutral',
  colorId,
  isInteracting = false,
  showParticles = true,
  expressionId,
  deformation,
}: SlimeCharacterProps) {
  const palette = resolvePalette(colorId);

  // Unique prefix for SVG gradient IDs to avoid collisions when
  // multiple SlimeCharacter instances coexist during navigation transitions.
  const gradientPrefix = useMemo(() => `slime_${Math.random().toString(36).slice(2, 8)}_`, []);

  // Resolve expression: use expressionId if provided, fallback to mood-based default
  const expression = useMemo(() => {
    const moodMap: Record<string, string> = {
      happy: 'joyful',
      neutral: 'content',
      sad: 'melancholy',
      excited: 'thrilled',
      sleepy: 'drowsy',
      hungry: 'peckish',
      angry: 'irritated',
    };
    const id = expressionId ?? moodMap[mood] ?? 'content';
    return getExpressionById(id) ?? getExpressionById('content')!;
  }, [expressionId, mood]);

  const particles = useMemo(() => generateAmbientParticles(8, size), [size]);

  // ─── Animation shared values ────────────────────────────
  const breathe = useSharedValue(0);
  const floatY = useSharedValue(0);
  const bodyRotate = useSharedValue(0);
  const wobbleX = useSharedValue(0);
  const eyeBlink = useSharedValue(1);
  const cheekPulse = useSharedValue(0);

  // ─── Expression-aware animation speeds ────────────────────
  const mods = expression.animationModifiers;

  useEffect(() => {
    const breatheDuration = 2200 / mods.breatheSpeed;

    breathe.value = withRepeat(
      withSequence(
        withTiming(1, { duration: breatheDuration, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: breatheDuration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );

    const floatDuration = 2500 / mods.floatSpeed;
    const floatRange = 6 * mods.floatRange;

    floatY.value = withRepeat(
      withSequence(
        withTiming(-floatRange, { duration: floatDuration, easing: Easing.inOut(Easing.sin) }),
        withTiming(floatRange, { duration: floatDuration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );

    bodyRotate.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(2, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );

    const wobbleRange = 3 * mods.wobbleIntensity;
    wobbleX.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(wobbleRange, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
          withTiming(-wobbleRange, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );

    // Blinking — rate controlled by expression
    const blinkInterval = 3500 / mods.blinkRate;
    eyeBlink.value = withRepeat(
      withSequence(
        withTiming(1, { duration: blinkInterval }),
        withTiming(0.1, { duration: 80, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 120, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 500 }),
      ),
      -1,
      false,
    );

    cheekPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [breathe, floatY, bodyRotate, wobbleX, eyeBlink, cheekPulse, mods]);

  // ─── SVG viewBox ─────────────────────────────────────────
  const viewSize = 200;
  const cx = viewSize / 2;
  const cy = viewSize / 2 + 5;
  const baseRadius = 70;

  // Static paths as fallback
  const staticBodyPath = buildStaticBlobPath(cx, cy, baseRadius);
  const staticShadowPath = buildStaticBlobPath(cx, cy + 4, baseRadius + 3);
  const staticInnerPath = buildStaticBlobPath(cx - 3, cy - 8, baseRadius * 0.65);

  // ─── Deformation: animated paths ──────────────────────────
  const hasDeformation = !!deformation;

  // Cache rest positions for worklet access
  const restXArr = useMemo(
    () => (deformation ? deformation.restNodes.map((n) => n.restX) : []),
    [deformation],
  );
  const restYArr = useMemo(
    () => (deformation ? deformation.restNodes.map((n) => n.restY) : []),
    [deformation],
  );

  // Animated body path
  const bodyPathProps = useAnimatedProps(() => {
    if (!hasDeformation) return { d: staticBodyPath };
    const ox = deformation!.nodesX.value;
    const oy = deformation!.nodesY.value;
    return {
      d: buildDeformedPathWorklet(restXArr, restYArr, ox, oy, 1),
    };
  });

  // Animated shadow path (offset down + slightly larger)
  const shadowPathProps = useAnimatedProps(() => {
    if (!hasDeformation) return { d: staticShadowPath };
    const ox = deformation!.nodesX.value;
    const oy = deformation!.nodesY.value;
    return {
      d: buildDeformedPathWithTransformWorklet(
        restXArr, restYArr, ox, oy, 1,
        0, 4,    // translate: 0 right, 4 down
        1.043,   // scale: (baseRadius+3)/baseRadius ≈ 1.043
        cx, cy,
      ),
    };
  });

  // Animated inner highlight path (offset up-left + smaller)
  const innerPathProps = useAnimatedProps(() => {
    if (!hasDeformation) return { d: staticInnerPath };
    const ox = deformation!.nodesX.value;
    const oy = deformation!.nodesY.value;
    return {
      d: buildDeformedPathWithTransformWorklet(
        restXArr, restYArr, ox, oy, 1,
        -3, -8,  // translate
        0.65,    // scale
        cx, cy,
      ),
    };
  });

  // ─── Container: breathing + floating + rotate ─────────────
  const containerStyle = useAnimatedStyle(() => {
    const intensity = mods.breatheIntensity;
    const scaleX = interpolate(breathe.value, [0, 1], [1.0, 1.0 + 0.04 * intensity]);
    const scaleY = interpolate(breathe.value, [0, 1], [1.0 - 0.03 * intensity, 1.0 + 0.02 * intensity]);
    const pulse = mods.bodyPulse > 0
      ? interpolate(breathe.value, [0, 0.5, 1], [1, 1 + mods.bodyPulse * 0.05, 1])
      : 1;
    return {
      transform: [
        { translateY: floatY.value },
        { translateX: wobbleX.value },
        { rotate: `${bodyRotate.value}deg` },
        { scaleX: scaleX * pulse },
        { scaleY: scaleY * pulse },
      ],
    };
  });

  // ─── Eyes — expression-driven ─────────────────────────────
  const eyeExpr = expression.eyes;
  const hasAsym = !!eyeExpr.asymmetric;

  const leftEyeScaleY = hasAsym
    ? (eyeExpr.asymmetric?.leftScaleY ?? eyeExpr.scaleY)
    : eyeExpr.scaleY;
  const rightEyeScaleY = hasAsym
    ? (eyeExpr.asymmetric?.rightScaleY ?? eyeExpr.scaleY)
    : eyeExpr.scaleY;
  const leftEyeOffsetY = hasAsym
    ? (eyeExpr.asymmetric?.leftOffsetY ?? eyeExpr.offsetY)
    : eyeExpr.offsetY;
  const rightEyeOffsetY = hasAsym
    ? (eyeExpr.asymmetric?.rightOffsetY ?? eyeExpr.offsetY)
    : eyeExpr.offsetY;

  const leftEyeProps = useAnimatedProps(() => ({
    ry: 5 * leftEyeScaleY * eyeBlink.value,
    cy: (cy - 8) + leftEyeOffsetY,
    rx: 5 * eyeExpr.pupilSize,
    cx: (cx - 15) + eyeExpr.pupilOffsetX * 3,
  }));

  const rightEyeProps = useAnimatedProps(() => ({
    ry: 5 * rightEyeScaleY * eyeBlink.value,
    cy: (cy - 8) + rightEyeOffsetY,
    rx: 5 * eyeExpr.pupilSize,
    cx: (cx + 15) + eyeExpr.pupilOffsetX * 3,
  }));

  // ─── Eye sparkle highlights ───────────────────────────────
  const showSparkle = eyeExpr.sparkle;

  // ─── Cheek blush — expression-driven ──────────────────────
  const cheekExpr = expression.cheeks;

  const leftCheekProps = useAnimatedProps(() => ({
    opacity: interpolate(cheekPulse.value, [0, 1], [
      cheekExpr.opacity * 0.5,
      cheekExpr.opacity,
    ]),
    rx: 10 * cheekExpr.scale,
    ry: 6 * cheekExpr.scale,
  }));

  const rightCheekProps = useAnimatedProps(() => ({
    opacity: interpolate(cheekPulse.value, [0, 1], [
      cheekExpr.opacity * 0.5,
      cheekExpr.opacity,
    ]),
    rx: 10 * cheekExpr.scale,
    ry: 6 * cheekExpr.scale,
  }));

  // ─── Mouth — built from expression ────────────────────────
  const mouthY = cy + 8;
  const mouthD = buildMouthPath(cx, mouthY, expression);

  // ─── Ground shadow ────────────────────────────────────────
  const groundShadowProps = useAnimatedProps(() => ({
    rx: interpolate(breathe.value, [0, 1], [52, 56]),
    ry: interpolate(breathe.value, [0, 1], [8, 6]),
  }));

  // ─── Blush lines (anime style) ────────────────────────────
  const showBlushLines = expression.effects.blushLines;

  const svgSize = size;

  return (
    <View style={[styles.container, { width: svgSize, height: svgSize + 20 }]}>
      {/* Ambient floating particles */}
      {showParticles &&
        particles.map((p) => <FloatingParticle key={p.id} particle={p} glowColor={palette.innerGlow} />)}

      <Animated.View style={containerStyle}>
        <Svg
          width={svgSize}
          height={svgSize + 20}
          viewBox={`0 0 ${viewSize} ${viewSize + 20}`}
        >
          <Defs>
            <RadialGradient id={`${gradientPrefix}bodyGradient`} cx="40%" cy="35%" rx="55%" ry="55%">
              <Stop offset="0%" stopColor={palette.bodyLight} stopOpacity="1" />
              <Stop offset="50%" stopColor={palette.body} stopOpacity="1" />
              <Stop offset="100%" stopColor={palette.bodyDark} stopOpacity="1" />
            </RadialGradient>

            <RadialGradient id={`${gradientPrefix}shadowGradient`} cx="50%" cy="60%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={palette.bodyDark} stopOpacity="0.4" />
              <Stop offset="100%" stopColor={palette.bodyDeep} stopOpacity="0.6" />
            </RadialGradient>

            <RadialGradient id={`${gradientPrefix}specularGradient`} cx="45%" cy="40%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={palette.specular} stopOpacity="0.7" />
              <Stop offset="60%" stopColor={palette.innerGlow} stopOpacity="0.3" />
              <Stop offset="100%" stopColor={palette.body} stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id={`${gradientPrefix}groundShadow`} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={palette.bodyDark} stopOpacity="0.35" />
              <Stop offset="100%" stopColor={palette.bodyDark} stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id={`${gradientPrefix}cheekGradient`} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={palette.cheek} stopOpacity="0.6" />
              <Stop offset="100%" stopColor={palette.cheek} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Ground shadow */}
          <AnimatedEllipse
            cx={cx}
            cy={viewSize + 8}
            fill={`url(#${gradientPrefix}groundShadow)`}
            animatedProps={groundShadowProps}
          />

          {/* Body shadow – deformable or static */}
          {hasDeformation ? (
            <AnimatedPath
              fill={`url(#${gradientPrefix}shadowGradient)`}
              animatedProps={shadowPathProps}
            />
          ) : (
            <Path d={staticShadowPath} fill={`url(#${gradientPrefix}shadowGradient)`} />
          )}

          {/* Main body – deformable or static */}
          {hasDeformation ? (
            <AnimatedPath
              fill={`url(#${gradientPrefix}bodyGradient)`}
              animatedProps={bodyPathProps}
            />
          ) : (
            <Path d={staticBodyPath} fill={`url(#${gradientPrefix}bodyGradient)`} />
          )}

          {/* Specular highlight – deformable or static */}
          {hasDeformation ? (
            <AnimatedPath
              fill={`url(#${gradientPrefix}specularGradient)`}
              animatedProps={innerPathProps}
            />
          ) : (
            <Path d={staticInnerPath} fill={`url(#${gradientPrefix}specularGradient)`} />
          )}

          {/* Glass highlights */}
          <Circle cx={cx - 15} cy={cy - 32} r={6} fill={palette.specular} opacity={0.5} />
          <Circle cx={cx - 8} cy={cy - 28} r={3} fill={palette.eyeHighlight} opacity={0.35} />

          {/* Eyes */}
          <AnimatedEllipse fill={palette.eye} animatedProps={leftEyeProps} />
          <AnimatedEllipse fill={palette.eye} animatedProps={rightEyeProps} />

          {/* Eye sparkle highlights */}
          {showSparkle && (
            <>
              <Circle cx={cx - 17} cy={cy - 11} r={1.8} fill={palette.eyeHighlight} opacity={0.9} />
              <Circle cx={cx + 13} cy={cy - 11} r={1.8} fill={palette.eyeHighlight} opacity={0.9} />
              <Circle cx={cx - 13} cy={cy - 8} r={1} fill={palette.eyeHighlight} opacity={0.6} />
              <Circle cx={cx + 17} cy={cy - 8} r={1} fill={palette.eyeHighlight} opacity={0.6} />
            </>
          )}

          {/* Anime-style blush lines */}
          {showBlushLines && (
            <>
              {/* Left cheek blush lines */}
              <Line x1={cx - 28} y1={cy + 1} x2={cx - 22} y2={cy + 3} stroke={palette.cheek} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
              <Line x1={cx - 29} y1={cy + 4} x2={cx - 23} y2={cy + 6} stroke={palette.cheek} strokeWidth={1.2} opacity={0.4} strokeLinecap="round" />
              <Line x1={cx - 27} y1={cy + 7} x2={cx - 21} y2={cy + 9} stroke={palette.cheek} strokeWidth={1.2} opacity={0.3} strokeLinecap="round" />
              {/* Right cheek blush lines */}
              <Line x1={cx + 22} y1={cy + 1} x2={cx + 28} y2={cy + 3} stroke={palette.cheek} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
              <Line x1={cx + 23} y1={cy + 4} x2={cx + 29} y2={cy + 6} stroke={palette.cheek} strokeWidth={1.2} opacity={0.4} strokeLinecap="round" />
              <Line x1={cx + 21} y1={cy + 7} x2={cx + 27} y2={cy + 9} stroke={palette.cheek} strokeWidth={1.2} opacity={0.3} strokeLinecap="round" />
            </>
          )}

          {/* Cheek blush */}
          <AnimatedEllipse cx={cx - 32} cy={cy + 2} fill={`url(#${gradientPrefix}cheekGradient)`} animatedProps={leftCheekProps} />
          <AnimatedEllipse cx={cx + 32} cy={cy + 2} fill={`url(#${gradientPrefix}cheekGradient)`} animatedProps={rightCheekProps} />

          {/* Mouth — expression-driven static path */}
          <Path
            d={mouthD}
            fill={expression.mouth.openAmount > 0.3 ? palette.bodyDark : 'none'}
            stroke={palette.eye}
            strokeWidth={2}
            strokeLinecap="round"
          />

          {/* Rim light */}
          <Path
            d={`M ${cx + 45} ${cy - 30} Q ${cx + 55} ${cy}, ${cx + 40} ${cy + 25}`}
            fill="none"
            stroke={palette.specular}
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.2}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});
