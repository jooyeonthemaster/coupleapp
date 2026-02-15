/**
 * useSlimeDeformation – soft-body physics for SVG blob deformation
 *
 * Architecture
 * ────────────
 * The slime outline is driven by N "control nodes" arranged around an elliptical
 * rest shape.  Each node has:
 *   • rest position  (rx, ry) – on the ellipse/blob outline
 *   • offset         (dx, dy) – current displacement from rest  (shared values)
 *   • velocity       (vx, vy) – current velocity                (shared values)
 *
 * Every frame (via useFrameCallback) we run a Verlet-style spring simulation:
 *   1. Spring-to-rest:  each node is pulled back toward its rest position
 *   2. Neighbour springs: adjacent nodes resist being pulled apart (structural)
 *   3. Pressure / volume: approximate area-preservation pushes nodes outward when
 *      the blob is squeezed
 *   4. Damping: velocity is scaled down each frame for jelly-like decay
 *
 * Gesture integration
 * ───────────────────
 * The hook returns shared values that the gesture handler writes into:
 *   • dragX, dragY        – current finger position in SVG coords
 *   • dragActive          – 1 while dragging, 0 when released
 *   • pinchScale          – pinch scale factor
 *   • pinchCenterX/Y      – center of pinch
 *   • pinchAngle          – rotation angle of pinch axis
 *
 * During drag, the closest node(s) are pulled toward the finger with a gaussian
 * falloff so that the deformation is smooth and localised.
 *
 * The hook also returns a worklet function `buildDeformedPath` that can be called
 * inside useAnimatedProps to build the SVG `d` string.
 */

import { useMemo } from 'react';
import {
  useSharedValue,
  useFrameCallback,
  type SharedValue,
} from 'react-native-reanimated';

// ─── Types ─────────────────────────────────────────────────────
export interface DeformNode {
  /** rest position x (SVG coords) */
  restX: number;
  /** rest position y (SVG coords) */
  restY: number;
}

export interface SlimeDeformationState {
  /** Per-node x offset from rest */
  nodesX: SharedValue<number[]>;
  /** Per-node y offset from rest */
  nodesY: SharedValue<number[]>;
  /** Per-node x velocity */
  velX: SharedValue<number[]>;
  /** Per-node y velocity */
  velY: SharedValue<number[]>;

  /** Gesture input: finger position X in SVG coords */
  dragX: SharedValue<number>;
  /** Gesture input: finger position Y in SVG coords */
  dragY: SharedValue<number>;
  /** 1 = finger down, 0 = released */
  dragActive: SharedValue<number>;
  /** Finger position at gesture start (SVG coords) */
  dragStartX: SharedValue<number>;
  dragStartY: SharedValue<number>;
  /** Index of the "grabbed" node (closest at start) */
  grabNodeIdx: SharedValue<number>;

  /** Pinch scale factor (1 = no pinch) */
  pinchScale: SharedValue<number>;
  /** Pinch center in SVG coords */
  pinchCenterX: SharedValue<number>;
  pinchCenterY: SharedValue<number>;
  /** Whether pinch is active */
  pinchActive: SharedValue<number>;

  /** Rest nodes (constant after mount) */
  restNodes: DeformNode[];
  /** Number of nodes */
  count: number;

  /** SVG center coords */
  cx: number;
  cy: number;
}

// ─── Constants ─────────────────────────────────────────────────
const NUM_NODES = 20;

/** Physics tuning */
const SPRING_REST = 0.06;       // spring-to-rest stiffness (soft return)
const SPRING_NEIGHBOUR = 0.025; // structural spring between neighbours (soft structure)
const DAMPING = 0.92;           // velocity damping per frame while dragging (high = fluid)
const DRAG_FORCE = 0.4;         // how strongly finger pulls nearest nodes
const DRAG_RADIUS = 0.45;       // gaussian falloff radius (fraction of blob size)
const PRESSURE_STRENGTH = 0.02; // area-preservation pressure
const MAX_OFFSET = 55;          // clamp max displacement
const WOBBLE_AFTER_RELEASE = 0.94; // damping after release (high = long jelly wobble)

// ─── Helpers ───────────────────────────────────────────────────

/** Generate rest positions matching the slime blob shape */
function generateRestNodes(
  cx: number,
  cy: number,
  baseRadius: number,
): DeformNode[] {
  const nodes: DeformNode[] = [];
  for (let i = 0; i < NUM_NODES; i++) {
    const angle = (i / NUM_NODES) * Math.PI * 2 - Math.PI / 2; // start from top
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Match the existing blob proportions:
    // Top: tighter (r * 0.95), Sides: full width (r * 1.02), Bottom: flatter (r * 0.78)
    let rx: number;
    let ry: number;

    // Horizontal radius varies: wider in the middle, narrower top/bottom
    const abssin = Math.abs(sin);
    rx = baseRadius * (1.0 + 0.02 * abssin); // slight horizontal bulge at equator

    // Vertical radius: shorter on top, taller sides, shorter bottom
    if (sin <= 0) {
      // Upper half
      ry = baseRadius * 0.95;
    } else {
      // Lower half – flatter bottom
      ry = baseRadius * 0.78;
    }

    // Smooth transition around the equator
    const blendZone = 0.3;
    if (Math.abs(sin) < blendZone) {
      const t = (sin + blendZone) / (2 * blendZone); // 0 at top-edge of blend, 1 at bottom-edge
      ry = baseRadius * (0.95 * (1 - t) + 0.78 * t);
      // Also ease the side bulge for smooth curvature
      rx = baseRadius * (1.0 + 0.02 * t);
    }

    nodes.push({
      restX: cx + cos * rx,
      restY: cy + sin * ry,
    });
  }
  return nodes;
}

/** Catmull-Rom to cubic bezier control points for smooth closed curve */
function catmullRomToBezierWorklet(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  tension: number,
): { cp1x: number; cp1y: number; cp2x: number; cp2y: number } {
  'worklet';
  const t = tension;
  return {
    cp1x: p1x + (p2x - p0x) / (6 * t),
    cp1y: p1y + (p2y - p0y) / (6 * t),
    cp2x: p2x - (p3x - p1x) / (6 * t),
    cp2y: p2y - (p3y - p1y) / (6 * t),
  };
}

// ─── Hook ──────────────────────────────────────────────────────

interface UseSlimeDeformationOpts {
  cx: number;
  cy: number;
  baseRadius: number;
}

export function useSlimeDeformation({ cx, cy, baseRadius }: UseSlimeDeformationOpts): SlimeDeformationState {
  const restNodes = useMemo(() => generateRestNodes(cx, cy, baseRadius), [cx, cy, baseRadius]);

  const zeroArr = useMemo(() => new Array(NUM_NODES).fill(0), []);

  // Per-node offsets and velocities (flat arrays in shared values)
  const nodesX = useSharedValue([...zeroArr]);
  const nodesY = useSharedValue([...zeroArr]);
  const velX = useSharedValue([...zeroArr]);
  const velY = useSharedValue([...zeroArr]);

  // Gesture inputs
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragActive = useSharedValue(0);
  const dragStartX = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const grabNodeIdx = useSharedValue(-1);

  const pinchScale = useSharedValue(1);
  const pinchCenterX = useSharedValue(cx);
  const pinchCenterY = useSharedValue(cy);
  const pinchActive = useSharedValue(0);

  // Cache rest data for worklet access
  const restXArr = useMemo(() => restNodes.map((n) => n.restX), [restNodes]);
  const restYArr = useMemo(() => restNodes.map((n) => n.restY), [restNodes]);

  // ─── Physics step (runs every frame on UI thread) ────────
  useFrameCallback(() => {
    'worklet';

    const nx = nodesX.value.slice();
    const ny = nodesY.value.slice();
    const vx = velX.value.slice();
    const vy = velY.value.slice();

    const n = NUM_NODES;
    const isDragging = dragActive.value > 0.5;
    const isPinching = pinchActive.value > 0.5;
    const damp = isDragging ? DAMPING : WOBBLE_AFTER_RELEASE;

    // Gaussian falloff radius in SVG units
    const falloffR = baseRadius * DRAG_RADIUS;
    const falloffR2 = falloffR * falloffR;

    // ── 1. Compute current area for pressure ──────────────
    let area = 0;
    let restArea = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const pix = restXArr[i] + nx[i];
      const piy = restYArr[i] + ny[i];
      const pjx = restXArr[j] + nx[j];
      const pjy = restYArr[j] + ny[j];
      area += pix * pjy - pjx * piy;

      const rix = restXArr[i];
      const riy = restYArr[i];
      const rjx = restXArr[j];
      const rjy = restYArr[j];
      restArea += rix * rjy - rjx * riy;
    }
    area = Math.abs(area) * 0.5;
    restArea = Math.abs(restArea) * 0.5;
    const pressureDelta = (restArea - area) / restArea; // positive when squished

    for (let i = 0; i < n; i++) {
      let fx = 0;
      let fy = 0;

      // ── 2. Spring to rest ────────────────────────────
      fx -= nx[i] * SPRING_REST;
      fy -= ny[i] * SPRING_REST;

      // ── 3. Neighbour springs ─────────────────────────
      const prev = (i - 1 + n) % n;
      const next = (i + 1) % n;

      // Current positions relative to neighbours
      const curX = restXArr[i] + nx[i];
      const curY = restYArr[i] + ny[i];

      for (const adj of [prev, next]) {
        const adjX = restXArr[adj] + nx[adj];
        const adjY = restYArr[adj] + ny[adj];

        // Rest distance between i and adj
        const restDx = restXArr[adj] - restXArr[i];
        const restDy = restYArr[adj] - restYArr[i];
        const restDist = Math.sqrt(restDx * restDx + restDy * restDy);

        // Current distance
        const dx = adjX - curX;
        const dy = adjY - curY;
        const curDist = Math.sqrt(dx * dx + dy * dy) || 0.001;

        // Force proportional to deviation from rest distance
        const stretch = (curDist - restDist) / curDist;
        fx += dx * stretch * SPRING_NEIGHBOUR;
        fy += dy * stretch * SPRING_NEIGHBOUR;
      }

      // ── 4. Pressure (area preservation) ──────────────
      // Push each node outward along its rest-to-center normal
      const normalX = restXArr[i] - cx;
      const normalY = restYArr[i] - cy;
      const normalLen = Math.sqrt(normalX * normalX + normalY * normalY) || 1;
      fx += (normalX / normalLen) * pressureDelta * PRESSURE_STRENGTH * baseRadius;
      fy += (normalY / normalLen) * pressureDelta * PRESSURE_STRENGTH * baseRadius;

      // ── 5. Drag force ────────────────────────────────
      if (isDragging) {
        const fingerX = dragX.value;
        const fingerY = dragY.value;

        // Distance from this node's rest position to the grab point
        const toFingerX = fingerX - (restXArr[i] + nx[i]);
        const toFingerY = fingerY - (restYArr[i] + ny[i]);

        // Gaussian falloff from the grabbed node
        const grabIdx = grabNodeIdx.value;
        let influence = 0;
        if (grabIdx >= 0) {
          // Angular distance along the ring
          const angularDist = Math.min(
            Math.abs(i - grabIdx),
            n - Math.abs(i - grabIdx),
          );
          const maxAngDist = n / 2;
          // Smooth falloff: strongest at grabbed node, zero at opposite side
          const t = angularDist / maxAngDist;
          influence = Math.max(0, 1 - t * t) * DRAG_FORCE; // quadratic falloff
        }

        if (influence > 0.001) {
          fx += toFingerX * influence;
          fy += toFingerY * influence;
        }
      }

      // ── 6. Pinch deformation ─────────────────────────
      if (isPinching) {
        const scale = pinchScale.value;
        const pcx = pinchCenterX.value;
        const pcy = pinchCenterY.value;

        // Each node gets pushed away from / toward pinch center
        const toPinchX = (restXArr[i] + nx[i]) - pcx;
        const toPinchY = (restYArr[i] + ny[i]) - pcy;

        const targetX = pcx + toPinchX * scale;
        const targetY = pcy + toPinchY * scale;

        const desiredDx = targetX - restXArr[i];
        const desiredDy = targetY - restYArr[i];

        fx += (desiredDx - nx[i]) * 0.15;
        fy += (desiredDy - ny[i]) * 0.15;
      }

      // ── 7. Integrate ────────────────────────────────
      vx[i] = (vx[i] + fx) * damp;
      vy[i] = (vy[i] + fy) * damp;

      nx[i] += vx[i];
      ny[i] += vy[i];

      // Clamp
      nx[i] = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, nx[i]));
      ny[i] = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, ny[i]));
    }

    nodesX.value = nx;
    nodesY.value = ny;
    velX.value = vx;
    velY.value = vy;
  });

  return {
    nodesX,
    nodesY,
    velX,
    velY,
    dragX,
    dragY,
    dragActive,
    dragStartX,
    dragStartY,
    grabNodeIdx,
    pinchScale,
    pinchCenterX,
    pinchCenterY,
    pinchActive,
    restNodes,
    count: NUM_NODES,
    cx,
    cy,
  };
}

// ─── Path builder worklet ──────────────────────────────────────

/**
 * Build a smooth SVG cubic-bezier `d` string from deformed nodes.
 * Must be called inside a worklet context (useAnimatedProps / useDerivedValue).
 *
 * @param restX    array of rest X positions
 * @param restY    array of rest Y positions
 * @param offsetX  array of X offsets
 * @param offsetY  array of Y offsets
 * @param tension  curve tension (1 = Catmull-Rom default)
 */
export function buildDeformedPathWorklet(
  restX: readonly number[],
  restY: readonly number[],
  offsetX: readonly number[],
  offsetY: readonly number[],
  tension: number,
): string {
  'worklet';

  const n = restX.length;
  if (n < 3) return '';

  // Actual positions
  const px: number[] = [];
  const py: number[] = [];
  for (let i = 0; i < n; i++) {
    px.push(restX[i] + offsetX[i]);
    py.push(restY[i] + offsetY[i]);
  }

  // Build path using Catmull-Rom → Cubic Bezier
  let d = `M ${px[0].toFixed(2)} ${py[0].toFixed(2)}`;

  for (let i = 0; i < n; i++) {
    const i0 = (i - 1 + n) % n;
    const i1 = i;
    const i2 = (i + 1) % n;
    const i3 = (i + 2) % n;

    const t = tension;
    const cp1x = px[i1] + (px[i2] - px[i0]) / (6 * t);
    const cp1y = py[i1] + (py[i2] - py[i0]) / (6 * t);
    const cp2x = px[i2] - (px[i3] - px[i1]) / (6 * t);
    const cp2y = py[i2] - (py[i3] - py[i1]) / (6 * t);

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${px[i2].toFixed(2)} ${py[i2].toFixed(2)}`;
  }

  d += ' Z';
  return d;
}

/**
 * Build deformed path with an offset (for shadow, inner highlight, etc.)
 * Applies a uniform translation + scale relative to a center point.
 */
export function buildDeformedPathWithTransformWorklet(
  restX: readonly number[],
  restY: readonly number[],
  offsetX: readonly number[],
  offsetY: readonly number[],
  tension: number,
  translateX: number,
  translateY: number,
  scale: number,
  centerX: number,
  centerY: number,
): string {
  'worklet';

  const n = restX.length;
  if (n < 3) return '';

  const px: number[] = [];
  const py: number[] = [];
  for (let i = 0; i < n; i++) {
    // Deformed position
    let x = restX[i] + offsetX[i];
    let y = restY[i] + offsetY[i];
    // Scale from center
    x = centerX + (x - centerX) * scale + translateX;
    y = centerY + (y - centerY) * scale + translateY;
    px.push(x);
    py.push(y);
  }

  let d = `M ${px[0].toFixed(2)} ${py[0].toFixed(2)}`;

  for (let i = 0; i < n; i++) {
    const i0 = (i - 1 + n) % n;
    const i1 = i;
    const i2 = (i + 1) % n;
    const i3 = (i + 2) % n;

    const t = tension;
    const cp1x = px[i1] + (px[i2] - px[i0]) / (6 * t);
    const cp1y = py[i1] + (py[i2] - py[i0]) / (6 * t);
    const cp2x = px[i2] - (px[i3] - px[i1]) / (6 * t);
    const cp2y = py[i2] - (py[i3] - py[i1]) / (6 * t);

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${px[i2].toFixed(2)} ${py[i2].toFixed(2)}`;
  }

  d += ' Z';
  return d;
}
