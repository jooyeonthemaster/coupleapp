/**
 * SlimeEmotionEngine.ts
 *
 * Pure-function emotion transition engine for the slime pet character.
 * Manages 58 possible expressions, smooth blending, trigger-based
 * transitions, emotion memory, and context-aware selection.
 *
 * The actual Zustand store lives in petStore.ts -- this module only
 * exports state interfaces and deterministic (or weighted-random)
 * transition functions.
 */

import type { SlimeEmotionCategory } from '@lib/types/pet';

// ─── Expression Definition ────────────────────────────────────
// Kept here so the engine is self-contained until slimeExpressions
// config is finalised. Components import via re-export.

export interface SlimeExpression {
  id: string;
  category: SlimeEmotionCategory;
  label: string;
  /** Eye vertical scale (0 = closed, 1 = normal, >1 = wide) */
  eyeScaleY: number;
  /** Eye vertical offset in px */
  eyeOffsetY: number;
  /** Mouth curvature (-1 deep frown ... 0 neutral ... 1 big smile) */
  mouthCurve: number;
  /** Mouth openness (0 closed ... 1 fully open) */
  mouthOpen: number;
  /** Cheek blush opacity 0-1 */
  blushOpacity: number;
  /** Overall body squash-stretch on Y axis (1 = normal) */
  bodyScaleY: number;
  /** Optional boolean flags for special VFX layers */
  effects: {
    tears: boolean;
    sparkles: boolean;
    hearts: boolean;
    sweatDrop: boolean;
    steam: boolean;
    zzz: boolean;
    exclamation: boolean;
    question: boolean;
    music: boolean;
    spiral: boolean;
  };
}

// ─── 58 Expressions ────────────────────────────────────────────

const fx = (overrides: Partial<SlimeExpression['effects']> = {}): SlimeExpression['effects'] => ({
  tears: false,
  sparkles: false,
  hearts: false,
  sweatDrop: false,
  steam: false,
  zzz: false,
  exclamation: false,
  question: false,
  music: false,
  spiral: false,
  ...overrides,
});

export const EXPRESSIONS: Record<string, SlimeExpression> = {
  // ── happy (8) ───────────────────────────────────────────────
  content:    { id: 'content',    category: 'happy', label: 'Content',    eyeScaleY: 0.8,  eyeOffsetY: 1,  mouthCurve: 0.3,  mouthOpen: 0,    blushOpacity: 0.15, bodyScaleY: 1.0,  effects: fx() },
  happy:      { id: 'happy',      category: 'happy', label: 'Happy',      eyeScaleY: 0.7,  eyeOffsetY: 2,  mouthCurve: 0.6,  mouthOpen: 0.1,  blushOpacity: 0.25, bodyScaleY: 1.0,  effects: fx() },
  joyful:     { id: 'joyful',     category: 'happy', label: 'Joyful',     eyeScaleY: 0.5,  eyeOffsetY: 3,  mouthCurve: 0.8,  mouthOpen: 0.3,  blushOpacity: 0.35, bodyScaleY: 1.02, effects: fx({ sparkles: true }) },
  blissful:   { id: 'blissful',   category: 'happy', label: 'Blissful',   eyeScaleY: 0.3,  eyeOffsetY: 4,  mouthCurve: 0.7,  mouthOpen: 0.0,  blushOpacity: 0.4,  bodyScaleY: 1.0,  effects: fx({ sparkles: true }) },
  grateful:   { id: 'grateful',   category: 'happy', label: 'Grateful',   eyeScaleY: 0.6,  eyeOffsetY: 2,  mouthCurve: 0.5,  mouthOpen: 0.05, blushOpacity: 0.3,  bodyScaleY: 1.0,  effects: fx({ hearts: true }) },
  proud:      { id: 'proud',      category: 'happy', label: 'Proud',      eyeScaleY: 0.9,  eyeOffsetY: -1, mouthCurve: 0.4,  mouthOpen: 0.0,  blushOpacity: 0.1,  bodyScaleY: 1.04, effects: fx({ sparkles: true }) },
  triumphant: { id: 'triumphant', category: 'happy', label: 'Triumphant', eyeScaleY: 1.1,  eyeOffsetY: -2, mouthCurve: 0.9,  mouthOpen: 0.4,  blushOpacity: 0.1,  bodyScaleY: 1.06, effects: fx({ sparkles: true }) },
  relieved:   { id: 'relieved',   category: 'happy', label: 'Relieved',   eyeScaleY: 0.6,  eyeOffsetY: 3,  mouthCurve: 0.3,  mouthOpen: 0.1,  blushOpacity: 0.1,  bodyScaleY: 0.98, effects: fx() },

  // ── sad (6) ─────────────────────────────────────────────────
  sad:           { id: 'sad',           category: 'sad', label: 'Sad',           eyeScaleY: 1.1,  eyeOffsetY: -1, mouthCurve: -0.4, mouthOpen: 0.0,  blushOpacity: 0.0, bodyScaleY: 0.96, effects: fx() },
  melancholy:    { id: 'melancholy',    category: 'sad', label: 'Melancholy',    eyeScaleY: 0.9,  eyeOffsetY: 0,  mouthCurve: -0.3, mouthOpen: 0.0,  blushOpacity: 0.0, bodyScaleY: 0.97, effects: fx() },
  disappointed:  { id: 'disappointed',  category: 'sad', label: 'Disappointed',  eyeScaleY: 0.8,  eyeOffsetY: 1,  mouthCurve: -0.5, mouthOpen: 0.0,  blushOpacity: 0.0, bodyScaleY: 0.95, effects: fx() },
  crying:        { id: 'crying',        category: 'sad', label: 'Crying',        eyeScaleY: 0.4,  eyeOffsetY: 3,  mouthCurve: -0.7, mouthOpen: 0.3,  blushOpacity: 0.0, bodyScaleY: 0.94, effects: fx({ tears: true }) },
  lonely:        { id: 'lonely',        category: 'sad', label: 'Lonely',        eyeScaleY: 1.0,  eyeOffsetY: 0,  mouthCurve: -0.2, mouthOpen: 0.0,  blushOpacity: 0.0, bodyScaleY: 0.96, effects: fx() },
  heartbroken:   { id: 'heartbroken',   category: 'sad', label: 'Heartbroken',   eyeScaleY: 0.5,  eyeOffsetY: 2,  mouthCurve: -0.8, mouthOpen: 0.2,  blushOpacity: 0.0, bodyScaleY: 0.93, effects: fx({ tears: true }) },

  // ── angry (5) ───────────────────────────────────────────────
  irritated:  { id: 'irritated',  category: 'angry', label: 'Irritated',  eyeScaleY: 0.85, eyeOffsetY: -2, mouthCurve: -0.3, mouthOpen: 0.0,  blushOpacity: 0.0, bodyScaleY: 1.0,  effects: fx() },
  angry:      { id: 'angry',      category: 'angry', label: 'Angry',      eyeScaleY: 0.75, eyeOffsetY: -3, mouthCurve: -0.6, mouthOpen: 0.1,  blushOpacity: 0.0, bodyScaleY: 1.02, effects: fx({ steam: true }) },
  furious:    { id: 'furious',    category: 'angry', label: 'Furious',    eyeScaleY: 0.6,  eyeOffsetY: -4, mouthCurve: -0.8, mouthOpen: 0.4,  blushOpacity: 0.0, bodyScaleY: 1.05, effects: fx({ steam: true }) },
  pouting:    { id: 'pouting',    category: 'angry', label: 'Pouting',    eyeScaleY: 0.9,  eyeOffsetY: -1, mouthCurve: -0.4, mouthOpen: 0.0,  blushOpacity: 0.2, bodyScaleY: 1.0,  effects: fx() },
  frustrated: { id: 'frustrated', category: 'angry', label: 'Frustrated', eyeScaleY: 0.7,  eyeOffsetY: -2, mouthCurve: -0.5, mouthOpen: 0.15, blushOpacity: 0.0, bodyScaleY: 1.01, effects: fx({ sweatDrop: true }) },

  // ── surprised (5) ───────────────────────────────────────────
  surprised: { id: 'surprised', category: 'surprised', label: 'Surprised', eyeScaleY: 1.4,  eyeOffsetY: -3, mouthCurve: 0.0,  mouthOpen: 0.5,  blushOpacity: 0.0, bodyScaleY: 1.04, effects: fx({ exclamation: true }) },
  startled:  { id: 'startled',  category: 'surprised', label: 'Startled',  eyeScaleY: 1.5,  eyeOffsetY: -4, mouthCurve: -0.1, mouthOpen: 0.6,  blushOpacity: 0.0, bodyScaleY: 1.06, effects: fx({ exclamation: true }) },
  amazed:    { id: 'amazed',    category: 'surprised', label: 'Amazed',    eyeScaleY: 1.3,  eyeOffsetY: -2, mouthCurve: 0.3,  mouthOpen: 0.4,  blushOpacity: 0.1, bodyScaleY: 1.03, effects: fx({ sparkles: true }) },
  confused:  { id: 'confused',  category: 'surprised', label: 'Confused',  eyeScaleY: 1.1,  eyeOffsetY: -1, mouthCurve: -0.1, mouthOpen: 0.1,  blushOpacity: 0.0, bodyScaleY: 1.0,  effects: fx({ question: true }) },
  curious:   { id: 'curious',   category: 'surprised', label: 'Curious',   eyeScaleY: 1.2,  eyeOffsetY: -2, mouthCurve: 0.1,  mouthOpen: 0.05, blushOpacity: 0.0, bodyScaleY: 1.01, effects: fx({ question: true }) },

  // ── love (7) ────────────────────────────────────────────────
  affectionate: { id: 'affectionate', category: 'love', label: 'Affectionate', eyeScaleY: 0.6,  eyeOffsetY: 2,  mouthCurve: 0.5,  mouthOpen: 0.0,  blushOpacity: 0.4,  bodyScaleY: 1.0,  effects: fx({ hearts: true }) },
  adoring:      { id: 'adoring',      category: 'love', label: 'Adoring',      eyeScaleY: 0.5,  eyeOffsetY: 3,  mouthCurve: 0.6,  mouthOpen: 0.1,  blushOpacity: 0.5,  bodyScaleY: 1.0,  effects: fx({ hearts: true }) },
  smitten:      { id: 'smitten',      category: 'love', label: 'Smitten',      eyeScaleY: 0.4,  eyeOffsetY: 4,  mouthCurve: 0.7,  mouthOpen: 0.0,  blushOpacity: 0.55, bodyScaleY: 1.0,  effects: fx({ hearts: true, sparkles: true }) },
  blushing:     { id: 'blushing',     category: 'love', label: 'Blushing',     eyeScaleY: 0.7,  eyeOffsetY: 1,  mouthCurve: 0.2,  mouthOpen: 0.0,  blushOpacity: 0.6,  bodyScaleY: 0.98, effects: fx() },
  shy:          { id: 'shy',          category: 'love', label: 'Shy',          eyeScaleY: 0.5,  eyeOffsetY: 2,  mouthCurve: 0.15, mouthOpen: 0.0,  blushOpacity: 0.5,  bodyScaleY: 0.97, effects: fx() },
  cuddly:       { id: 'cuddly',       category: 'love', label: 'Cuddly',       eyeScaleY: 0.4,  eyeOffsetY: 3,  mouthCurve: 0.4,  mouthOpen: 0.0,  blushOpacity: 0.35, bodyScaleY: 0.96, effects: fx({ hearts: true }) },
  loving:       { id: 'loving',       category: 'love', label: 'Loving',       eyeScaleY: 0.5,  eyeOffsetY: 3,  mouthCurve: 0.55, mouthOpen: 0.05, blushOpacity: 0.45, bodyScaleY: 1.0,  effects: fx({ hearts: true, sparkles: true }) },

  // ── sleepy (5) ──────────────────────────────────────────────
  sleepy:   { id: 'sleepy',   category: 'sleepy', label: 'Sleepy',   eyeScaleY: 0.3,  eyeOffsetY: 4,  mouthCurve: 0.0,  mouthOpen: 0.1,  blushOpacity: 0.1, bodyScaleY: 0.96, effects: fx({ zzz: true }) },
  drowsy:   { id: 'drowsy',   category: 'sleepy', label: 'Drowsy',   eyeScaleY: 0.4,  eyeOffsetY: 3,  mouthCurve: 0.0,  mouthOpen: 0.15, blushOpacity: 0.05, bodyScaleY: 0.97, effects: fx({ zzz: true }) },
  yawning:  { id: 'yawning',  category: 'sleepy', label: 'Yawning',  eyeScaleY: 0.2,  eyeOffsetY: 5,  mouthCurve: 0.0,  mouthOpen: 0.7,  blushOpacity: 0.0, bodyScaleY: 0.95, effects: fx() },
  cozy:     { id: 'cozy',     category: 'sleepy', label: 'Cozy',     eyeScaleY: 0.3,  eyeOffsetY: 4,  mouthCurve: 0.25, mouthOpen: 0.0,  blushOpacity: 0.2, bodyScaleY: 0.95, effects: fx({ zzz: true }) },
  sleeping: { id: 'sleeping', category: 'sleepy', label: 'Sleeping', eyeScaleY: 0.05, eyeOffsetY: 5,  mouthCurve: 0.1,  mouthOpen: 0.0,  blushOpacity: 0.1, bodyScaleY: 0.94, effects: fx({ zzz: true }) },

  // ── hungry (5) ──────────────────────────────────────────────
  peckish:     { id: 'peckish',     category: 'hungry', label: 'Peckish',     eyeScaleY: 0.9,  eyeOffsetY: 0,  mouthCurve: -0.1, mouthOpen: 0.05, blushOpacity: 0.0, bodyScaleY: 0.98, effects: fx() },
  hungry_eyes: { id: 'hungry_eyes', category: 'hungry', label: 'Hungry',      eyeScaleY: 1.2,  eyeOffsetY: -1, mouthCurve: 0.0,  mouthOpen: 0.2,  blushOpacity: 0.0, bodyScaleY: 0.97, effects: fx() },
  starving:    { id: 'starving',    category: 'hungry', label: 'Starving',    eyeScaleY: 0.6,  eyeOffsetY: 2,  mouthCurve: -0.5, mouthOpen: 0.3,  blushOpacity: 0.0, bodyScaleY: 0.94, effects: fx({ tears: true }) },
  munching:    { id: 'munching',    category: 'hungry', label: 'Munching',    eyeScaleY: 0.5,  eyeOffsetY: 3,  mouthCurve: 0.3,  mouthOpen: 0.4,  blushOpacity: 0.15, bodyScaleY: 1.0,  effects: fx() },
  satisfied:   { id: 'satisfied',   category: 'hungry', label: 'Satisfied',   eyeScaleY: 0.4,  eyeOffsetY: 3,  mouthCurve: 0.5,  mouthOpen: 0.0,  blushOpacity: 0.25, bodyScaleY: 1.02, effects: fx({ sparkles: true }) },

  // ── excited (6) ─────────────────────────────────────────────
  excited:  { id: 'excited',  category: 'excited', label: 'Excited',  eyeScaleY: 1.2,  eyeOffsetY: -2, mouthCurve: 0.7,  mouthOpen: 0.3,  blushOpacity: 0.15, bodyScaleY: 1.04, effects: fx({ sparkles: true }) },
  ecstatic: { id: 'ecstatic', category: 'excited', label: 'Ecstatic', eyeScaleY: 1.3,  eyeOffsetY: -3, mouthCurve: 0.9,  mouthOpen: 0.5,  blushOpacity: 0.2,  bodyScaleY: 1.06, effects: fx({ sparkles: true }) },
  hyper:    { id: 'hyper',    category: 'excited', label: 'Hyper',    eyeScaleY: 1.4,  eyeOffsetY: -3, mouthCurve: 0.8,  mouthOpen: 0.4,  blushOpacity: 0.1,  bodyScaleY: 1.08, effects: fx({ sparkles: true }) },
  playful:  { id: 'playful',  category: 'excited', label: 'Playful',  eyeScaleY: 1.0,  eyeOffsetY: -1, mouthCurve: 0.6,  mouthOpen: 0.2,  blushOpacity: 0.15, bodyScaleY: 1.03, effects: fx() },
  giggly:   { id: 'giggly',   category: 'excited', label: 'Giggly',   eyeScaleY: 0.5,  eyeOffsetY: 3,  mouthCurve: 0.7,  mouthOpen: 0.35, blushOpacity: 0.3,  bodyScaleY: 1.02, effects: fx() },
  tickled:  { id: 'tickled',  category: 'excited', label: 'Tickled',  eyeScaleY: 0.4,  eyeOffsetY: 4,  mouthCurve: 0.8,  mouthOpen: 0.4,  blushOpacity: 0.35, bodyScaleY: 1.04, effects: fx({ sparkles: true }) },

  // ── scared (4) ──────────────────────────────────────────────
  nervous: { id: 'nervous', category: 'scared', label: 'Nervous', eyeScaleY: 1.2,  eyeOffsetY: -1, mouthCurve: -0.2, mouthOpen: 0.05, blushOpacity: 0.0, bodyScaleY: 0.97, effects: fx({ sweatDrop: true }) },
  scared:  { id: 'scared',  category: 'scared', label: 'Scared',  eyeScaleY: 1.5,  eyeOffsetY: -3, mouthCurve: -0.4, mouthOpen: 0.3,  blushOpacity: 0.0, bodyScaleY: 0.95, effects: fx({ sweatDrop: true }) },
  dizzy:   { id: 'dizzy',   category: 'scared', label: 'Dizzy',   eyeScaleY: 0.8,  eyeOffsetY: 0,  mouthCurve: -0.2, mouthOpen: 0.2,  blushOpacity: 0.0, bodyScaleY: 1.0,  effects: fx({ spiral: true }) },
  sick:    { id: 'sick',    category: 'scared', label: 'Sick',    eyeScaleY: 0.6,  eyeOffsetY: 2,  mouthCurve: -0.5, mouthOpen: 0.1,  blushOpacity: 0.0, bodyScaleY: 0.94, effects: fx({ sweatDrop: true }) },

  // ── mischievous (4) ─────────────────────────────────────────
  cheeky:  { id: 'cheeky',  category: 'mischievous', label: 'Cheeky',  eyeScaleY: 0.8, eyeOffsetY: 0,  mouthCurve: 0.5,  mouthOpen: 0.1,  blushOpacity: 0.15, bodyScaleY: 1.0,  effects: fx() },
  sneaky:  { id: 'sneaky',  category: 'mischievous', label: 'Sneaky',  eyeScaleY: 0.7, eyeOffsetY: 1,  mouthCurve: 0.3,  mouthOpen: 0.0,  blushOpacity: 0.0,  bodyScaleY: 0.99, effects: fx() },
  smug:    { id: 'smug',    category: 'mischievous', label: 'Smug',    eyeScaleY: 0.6, eyeOffsetY: 1,  mouthCurve: 0.45, mouthOpen: 0.0,  blushOpacity: 0.0,  bodyScaleY: 1.02, effects: fx() },
  teasing: { id: 'teasing', category: 'mischievous', label: 'Teasing', eyeScaleY: 0.9, eyeOffsetY: -1, mouthCurve: 0.4,  mouthOpen: 0.15, blushOpacity: 0.1,  bodyScaleY: 1.01, effects: fx() },

  // ── special (3) ─────────────────────────────────────────────
  neutral:     { id: 'neutral',     category: 'special', label: 'Neutral',      eyeScaleY: 1.0,  eyeOffsetY: 0, mouthCurve: 0.0,  mouthOpen: 0.0,  blushOpacity: 0.0,  bodyScaleY: 1.0,  effects: fx() },
  thinking:    { id: 'thinking',    category: 'special', label: 'Thinking',     eyeScaleY: 0.9,  eyeOffsetY: -1, mouthCurve: 0.05, mouthOpen: 0.0,  blushOpacity: 0.0,  bodyScaleY: 1.0,  effects: fx({ question: true }) },
  celebrating: { id: 'celebrating', category: 'special', label: 'Celebrating', eyeScaleY: 0.5,  eyeOffsetY: 3,  mouthCurve: 0.9,  mouthOpen: 0.5,  blushOpacity: 0.3,  bodyScaleY: 1.06, effects: fx({ sparkles: true, hearts: true }) },
};

// Total: 8+6+5+5+7+5+5+6+4+4+3 = 58 expressions

// ─── Emotion State ─────────────────────────────────────────────

export interface SlimeEmotionState {
  currentExpressionId: string;
  previousExpressionId: string | null;
  /** 0-1, used by renderers to blend between previous and current expression */
  transitionProgress: number;
  /** Last N expression IDs, newest last. Used for personality behaviour. */
  emotionStack: string[];
  /** 0-1, how strongly the slime feels the current mood */
  moodIntensity: number;

  /** Context factors that influence expression selection */
  context: {
    touchCount: number;
    lastTouchType: string | null;
    lastTouchTime: number;
    timeSinceLastInteraction: number;
    hungerLevel: number;       // 0-100
    affectionLevel: number;    // 0-100
    energyLevel: number;       // 0-100
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    consecutiveTaps: number;
    isBeingDragged: boolean;
    deviceShaking: boolean;
  };
}

// ─── Emotion Triggers ──────────────────────────────────────────

export type EmotionTrigger =
  | { type: 'touch'; touchType: string; x: number; y: number; zone: 'head' | 'body' | 'cheek' | 'belly' }
  | { type: 'consecutive_taps'; count: number }
  | { type: 'idle_timeout'; duration: number }
  | { type: 'hunger_change'; level: number }
  | { type: 'affection_change'; level: number }
  | { type: 'energy_change'; level: number }
  | { type: 'time_change'; timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' }
  | { type: 'level_up' }
  | { type: 'fed' }
  | { type: 'gift_received' }
  | { type: 'partner_interaction' }
  | { type: 'ignored'; duration: number }
  | { type: 'device_shake' }
  | { type: 'wake_up' }
  | { type: 'force'; expressionId: string };

// ─── Touch → Expression Mapping ────────────────────────────────

/**
 * Maps `{gestureType}_{zone}` or plain gestureType to candidate
 * expression IDs. resolveExpression picks from these with weighted
 * randomness.
 */
export const TOUCH_EXPRESSION_MAP: Record<string, string[]> = {
  'tap_head':           ['curious', 'startled', 'content'],
  'tap_belly':          ['giggly', 'surprised', 'playful'],
  'tap_cheek':          ['blushing', 'shy', 'affectionate'],
  'tap_body':           ['curious', 'content', 'neutral'],
  'double_tap_head':    ['confused', 'dizzy', 'irritated'],
  'double_tap_belly':   ['giggly', 'hyper', 'tickled'],
  'double_tap_cheek':   ['blushing', 'surprised', 'shy'],
  'double_tap_body':    ['surprised', 'confused', 'playful'],
  'long_press_head':    ['blissful', 'sleepy', 'grateful'],
  'long_press_belly':   ['cuddly', 'content', 'drowsy'],
  'long_press_cheek':   ['adoring', 'smitten', 'blushing'],
  'long_press_body':    ['cozy', 'content', 'drowsy'],
  'swipe_up':           ['startled', 'amazed', 'excited'],
  'swipe_down':         ['sad', 'disappointed', 'melancholy'],
  'swipe_left':         ['confused', 'sneaky', 'nervous'],
  'swipe_right':        ['playful', 'cheeky', 'excited'],
  'pat_head':           ['grateful', 'blissful', 'happy', 'content'],
  'tickle_belly':       ['giggly', 'hyper', 'ecstatic', 'playful'],
  'poke_head':          ['surprised', 'confused', 'irritated'],
  'poke_belly':         ['giggly', 'surprised', 'playful'],
  'poke_cheek':         ['blushing', 'pouting', 'cheeky'],
  'drag':               ['nervous', 'scared', 'dizzy'],
  'shake_device':       ['dizzy', 'startled', 'scared', 'sick'],
};

/**
 * Maps consecutive tap count thresholds to escalating expressions.
 * The engine picks the entry whose key is the largest value <= count.
 */
export const TAP_ESCALATION: Record<number, string> = {
  1:  'content',
  2:  'happy',
  3:  'joyful',
  5:  'playful',
  8:  'giggly',
  10: 'ecstatic',
  15: 'hyper',
  20: 'dizzy',
  25: 'irritated',
  30: 'angry',
};

/** Idle timeout thresholds (seconds) mapped to expression IDs */
export const IDLE_TIMEOUT_EXPRESSIONS: Record<number, string[]> = {
  10:  ['neutral', 'content'],
  30:  ['curious', 'thinking'],
  60:  ['lonely', 'sad'],
  120: ['drowsy', 'yawning'],
  300: ['sleepy', 'sleeping'],
};

/** Hunger level ranges mapped to candidate expressions */
export const HUNGER_EXPRESSIONS: { max: number; expressions: string[] }[] = [
  { max: 15,  expressions: ['starving', 'crying'] },
  { max: 30,  expressions: ['hungry_eyes', 'sad'] },
  { max: 50,  expressions: ['peckish', 'neutral'] },
  { max: 75,  expressions: ['content', 'happy'] },
  { max: 100, expressions: ['satisfied', 'happy', 'content'] },
];

/** Default expressions by time of day */
export const TIME_OF_DAY_EXPRESSIONS: Record<string, string[]> = {
  morning:   ['happy', 'content', 'excited'],
  afternoon: ['content', 'playful', 'neutral'],
  evening:   ['cozy', 'content', 'drowsy'],
  night:     ['sleepy', 'drowsy', 'yawning', 'sleeping'],
};

/** Affection level ranges mapped to candidate expressions */
export const AFFECTION_LEVEL_EXPRESSIONS: { max: number; expressions: string[] }[] = [
  { max: 15,  expressions: ['lonely', 'sad', 'melancholy'] },
  { max: 30,  expressions: ['neutral', 'shy'] },
  { max: 50,  expressions: ['content', 'happy'] },
  { max: 75,  expressions: ['affectionate', 'loving', 'happy'] },
  { max: 100, expressions: ['adoring', 'smitten', 'loving', 'celebrating'] },
];

/** Energy level ranges mapped to candidate expressions */
export const ENERGY_LEVEL_EXPRESSIONS: { max: number; expressions: string[] }[] = [
  { max: 15,  expressions: ['sleeping', 'sleepy'] },
  { max: 30,  expressions: ['drowsy', 'yawning'] },
  { max: 50,  expressions: ['content', 'neutral'] },
  { max: 75,  expressions: ['happy', 'playful'] },
  { max: 100, expressions: ['excited', 'hyper', 'ecstatic'] },
];

// ─── Touch Motion Mapping ──────────────────────────────────────

/** Maps gesture+zone to motion preset IDs (consumed by the animation layer) */
const TOUCH_MOTION_MAP: Record<string, string> = {
  'tap_head':           'bounce_small',
  'tap_belly':          'squish_quick',
  'tap_cheek':          'wobble_side',
  'tap_body':           'bounce_small',
  'double_tap_head':    'bounce_big',
  'double_tap_belly':   'squish_deep',
  'double_tap_cheek':   'wobble_fast',
  'double_tap_body':    'bounce_big',
  'long_press_head':    'melt_down',
  'long_press_belly':   'melt_down',
  'long_press_cheek':   'lean_towards',
  'long_press_body':    'melt_down',
  'pat_head':           'nod_happy',
  'tickle_belly':       'wiggle_fast',
  'poke_head':          'recoil_up',
  'poke_belly':         'squish_quick',
  'poke_cheek':         'wobble_side',
  'drag':               'stretch_follow',
  'shake_device':       'spin_dizzy',
  'swipe_up':           'jump_up',
  'swipe_down':         'flatten',
  'swipe_left':         'slide_left',
  'swipe_right':        'slide_right',
};

// ─── Helpers ───────────────────────────────────────────────────

const EMOTION_STACK_MAX = 10;

/**
 * Deterministic-seed-safe weighted random pick.
 * Weights decrease linearly so first candidates are more likely.
 */
function weightedPick(candidates: string[]): string {
  if (candidates.length === 0) return 'neutral';
  if (candidates.length === 1) return candidates[0];

  // Assign descending weights: first item gets length points, last gets 1
  const totalWeight = candidates.reduce((sum, _, i) => sum + (candidates.length - i), 0);
  let roll = Math.random() * totalWeight;

  for (let i = 0; i < candidates.length; i++) {
    const w = candidates.length - i;
    roll -= w;
    if (roll <= 0) return candidates[i];
  }

  return candidates[candidates.length - 1];
}

/**
 * Returns the matching threshold value from a sorted threshold map.
 */
function findEscalation(count: number): string {
  const thresholds = Object.keys(TAP_ESCALATION)
    .map(Number)
    .sort((a, b) => a - b);

  let result = TAP_ESCALATION[thresholds[0]];
  for (const t of thresholds) {
    if (count >= t) {
      result = TAP_ESCALATION[t];
    } else {
      break;
    }
  }
  return result;
}

/**
 * Picks from a level-ranged table (hunger, affection, energy).
 */
function pickFromRangeTable(
  level: number,
  table: { max: number; expressions: string[] }[],
): string {
  for (const entry of table) {
    if (level <= entry.max) {
      return weightedPick(entry.expressions);
    }
  }
  return weightedPick(table[table.length - 1].expressions);
}

/**
 * Picks from idle timeout thresholds.
 */
function pickIdleExpression(durationSeconds: number): string {
  const thresholds = Object.keys(IDLE_TIMEOUT_EXPRESSIONS)
    .map(Number)
    .sort((a, b) => a - b);

  let candidates = IDLE_TIMEOUT_EXPRESSIONS[thresholds[0]];
  for (const t of thresholds) {
    if (durationSeconds >= t) {
      candidates = IDLE_TIMEOUT_EXPRESSIONS[t];
    } else {
      break;
    }
  }
  return weightedPick(candidates);
}

/** Validates that an expression ID exists; falls back to neutral */
function safeExpressionId(id: string): string {
  return EXPRESSIONS[id] ? id : 'neutral';
}

// ─── Core Functions ────────────────────────────────────────────

/**
 * Determines the next expression based on trigger and context.
 * Uses weighted random selection within appropriate candidate lists.
 */
export function resolveExpression(
  trigger: EmotionTrigger,
  currentState: SlimeEmotionState,
): string {
  switch (trigger.type) {
    case 'force':
      return safeExpressionId(trigger.expressionId);

    case 'touch': {
      const key = `${trigger.touchType}_${trigger.zone}`;
      const fallbackKey = trigger.touchType;
      const candidates =
        TOUCH_EXPRESSION_MAP[key] ??
        TOUCH_EXPRESSION_MAP[fallbackKey] ??
        ['curious', 'neutral'];

      // Boost affection-related expressions when affection is high
      if (currentState.context.affectionLevel > 70) {
        const boosted = candidates.filter(
          (c) => EXPRESSIONS[c]?.category === 'love' || EXPRESSIONS[c]?.category === 'happy',
        );
        if (boosted.length > 0 && Math.random() < 0.4) {
          return weightedPick(boosted);
        }
      }

      return weightedPick(candidates);
    }

    case 'consecutive_taps':
      return safeExpressionId(findEscalation(trigger.count));

    case 'idle_timeout':
      return pickIdleExpression(trigger.duration);

    case 'hunger_change':
      return pickFromRangeTable(trigger.level, HUNGER_EXPRESSIONS);

    case 'affection_change':
      return pickFromRangeTable(trigger.level, AFFECTION_LEVEL_EXPRESSIONS);

    case 'energy_change':
      return pickFromRangeTable(trigger.level, ENERGY_LEVEL_EXPRESSIONS);

    case 'time_change': {
      const candidates = TIME_OF_DAY_EXPRESSIONS[trigger.timeOfDay] ?? ['neutral'];
      // Blend with energy awareness
      if (currentState.context.energyLevel < 30) {
        return weightedPick(['drowsy', 'sleepy', ...candidates]);
      }
      return weightedPick(candidates);
    }

    case 'level_up':
      return weightedPick(['celebrating', 'ecstatic', 'triumphant', 'proud']);

    case 'fed': {
      if (currentState.context.hungerLevel < 30) {
        // Was very hungry -- big relief
        return weightedPick(['satisfied', 'ecstatic', 'grateful', 'relieved']);
      }
      return weightedPick(['munching', 'happy', 'satisfied']);
    }

    case 'gift_received':
      return weightedPick(['amazed', 'excited', 'grateful', 'joyful', 'celebrating']);

    case 'partner_interaction':
      return weightedPick(['loving', 'adoring', 'smitten', 'affectionate', 'blushing']);

    case 'ignored': {
      if (trigger.duration > 300) {
        return weightedPick(['sleeping', 'sleepy']);
      }
      if (trigger.duration > 120) {
        return weightedPick(['lonely', 'sad', 'melancholy']);
      }
      if (trigger.duration > 60) {
        return weightedPick(['lonely', 'disappointed']);
      }
      return weightedPick(['neutral', 'thinking']);
    }

    case 'device_shake':
      return weightedPick(['dizzy', 'startled', 'scared', 'sick']);

    case 'wake_up': {
      const morning = currentState.context.timeOfDay === 'morning';
      if (morning) {
        return weightedPick(['happy', 'content', 'excited', 'yawning']);
      }
      return weightedPick(['drowsy', 'yawning', 'confused']);
    }

    default:
      return 'neutral';
  }
}

/**
 * Gets touch zone based on touch coordinates relative to slime center.
 * Assumes origin (0,0) at the top-left of the slime bounding box.
 *
 *  - head:  top 30%
 *  - cheek: left or right 25% band, vertically in the 30%-70% range
 *  - belly: central 50% horizontally, vertically in the 30%-70% range
 *  - body:  everything else (lower 30%)
 */
export function getTouchZone(
  x: number,
  y: number,
  slimeSize: number,
): 'head' | 'body' | 'cheek' | 'belly' {
  const relX = x / slimeSize;  // 0-1, left to right
  const relY = y / slimeSize;  // 0-1, top to bottom

  // Top 30% is head
  if (relY < 0.3) {
    return 'head';
  }

  // Middle band (30%-70%)
  if (relY < 0.7) {
    // Side 25% bands are cheeks
    if (relX < 0.25 || relX > 0.75) {
      return 'cheek';
    }
    // Central area is belly
    return 'belly';
  }

  // Bottom 30% is body
  return 'body';
}

/**
 * Selects appropriate touch motion response based on zone + gesture type.
 * Returns a motion preset ID consumed by the animation layer.
 */
export function resolveTouchMotion(
  gestureType: string,
  zone: 'head' | 'body' | 'cheek' | 'belly',
  _currentExpressionId: string,
): string {
  const key = `${gestureType}_${zone}`;
  return TOUCH_MOTION_MAP[key] ?? TOUCH_MOTION_MAP[gestureType] ?? 'bounce_small';
}

/**
 * Determines idle expression based on context (hunger, time, affection, etc.)
 * Priority order: extreme hunger > extreme tiredness > time-of-day > affection > default
 */
export function resolveIdleExpression(
  context: SlimeEmotionState['context'],
): string {
  // 1. Critical hunger overrides everything
  if (context.hungerLevel <= 15) {
    return weightedPick(['starving', 'crying', 'sad']);
  }

  // 2. Very low energy
  if (context.energyLevel <= 15) {
    return weightedPick(['sleeping', 'sleepy']);
  }

  // 3. Night time + low energy = sleep
  if (context.timeOfDay === 'night' && context.energyLevel < 40) {
    return weightedPick(['sleepy', 'drowsy', 'cozy', 'sleeping']);
  }

  // 4. Hungry (but not starving)
  if (context.hungerLevel <= 30) {
    return weightedPick(['hungry_eyes', 'peckish']);
  }

  // 5. Low energy (but not exhausted)
  if (context.energyLevel <= 30) {
    return weightedPick(['drowsy', 'yawning', 'sleepy']);
  }

  // 6. High affection produces loving idle
  if (context.affectionLevel >= 80) {
    return weightedPick(['loving', 'affectionate', 'happy', 'content']);
  }

  // 7. Long idle durations cause boredom progression
  if (context.timeSinceLastInteraction > 300) {
    return weightedPick(['sleeping', 'sleepy']);
  }
  if (context.timeSinceLastInteraction > 120) {
    return weightedPick(['lonely', 'drowsy', 'yawning']);
  }
  if (context.timeSinceLastInteraction > 60) {
    return weightedPick(['lonely', 'melancholy', 'thinking']);
  }
  if (context.timeSinceLastInteraction > 30) {
    return weightedPick(['curious', 'thinking', 'neutral']);
  }

  // 8. Time-of-day default
  const todCandidates = TIME_OF_DAY_EXPRESSIONS[context.timeOfDay] ?? ['neutral'];

  // 9. Blend with affection level
  if (context.affectionLevel >= 50) {
    return weightedPick([...todCandidates, 'happy', 'content']);
  }
  if (context.affectionLevel < 25) {
    return weightedPick([...todCandidates, 'neutral', 'lonely']);
  }

  return weightedPick(todCandidates);
}

/**
 * Creates the initial emotion state with sensible defaults.
 */
export function createInitialEmotionState(): SlimeEmotionState {
  return {
    currentExpressionId: 'neutral',
    previousExpressionId: null,
    transitionProgress: 1,
    emotionStack: ['neutral'],
    moodIntensity: 0.5,

    context: {
      touchCount: 0,
      lastTouchType: null,
      lastTouchTime: 0,
      timeSinceLastInteraction: 0,
      hungerLevel: 80,
      affectionLevel: 50,
      energyLevel: 80,
      timeOfDay: 'morning',
      consecutiveTaps: 0,
      isBeingDragged: false,
      deviceShaking: false,
    },
  };
}

/**
 * Computes mood intensity based on how "extreme" the expression is
 * relative to neutral.
 */
function computeMoodIntensity(expressionId: string): number {
  const expr = EXPRESSIONS[expressionId];
  if (!expr) return 0.5;

  // Distance from neutral baseline values
  const eyeDelta = Math.abs(expr.eyeScaleY - 1.0);
  const mouthDelta = Math.abs(expr.mouthCurve);
  const effectCount = Object.values(expr.effects).filter(Boolean).length;

  // Normalise to 0-1 range
  const raw = eyeDelta * 0.3 + mouthDelta * 0.4 + effectCount * 0.1 + expr.blushOpacity * 0.2;
  return Math.min(1, Math.max(0.1, raw));
}

/**
 * Updates emotion state after a trigger.
 * Manages the emotion stack (last 10), updates context fields,
 * resolves the next expression, and resets transition progress.
 */
export function updateEmotionState(
  state: SlimeEmotionState,
  trigger: EmotionTrigger,
): SlimeEmotionState {
  const now = Date.now();

  // Clone context for mutation
  const nextContext = { ...state.context };

  // ── Update context based on trigger ───────────────────────
  switch (trigger.type) {
    case 'touch':
      nextContext.touchCount += 1;
      nextContext.lastTouchType = `${trigger.touchType}_${trigger.zone}`;
      nextContext.lastTouchTime = now;
      nextContext.timeSinceLastInteraction = 0;
      nextContext.isBeingDragged = trigger.touchType === 'drag';
      break;

    case 'consecutive_taps':
      nextContext.consecutiveTaps = trigger.count;
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'idle_timeout':
      nextContext.timeSinceLastInteraction = trigger.duration;
      nextContext.consecutiveTaps = 0;
      break;

    case 'hunger_change':
      nextContext.hungerLevel = clamp(trigger.level, 0, 100);
      break;

    case 'affection_change':
      nextContext.affectionLevel = clamp(trigger.level, 0, 100);
      break;

    case 'energy_change':
      nextContext.energyLevel = clamp(trigger.level, 0, 100);
      break;

    case 'time_change':
      nextContext.timeOfDay = trigger.timeOfDay;
      break;

    case 'fed':
      nextContext.hungerLevel = Math.min(100, nextContext.hungerLevel + 25);
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'gift_received':
      nextContext.affectionLevel = Math.min(100, nextContext.affectionLevel + 10);
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'partner_interaction':
      nextContext.affectionLevel = Math.min(100, nextContext.affectionLevel + 15);
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'device_shake':
      nextContext.deviceShaking = true;
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'wake_up':
      nextContext.energyLevel = Math.min(100, nextContext.energyLevel + 30);
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'level_up':
      nextContext.timeSinceLastInteraction = 0;
      break;

    case 'ignored':
      nextContext.timeSinceLastInteraction = trigger.duration;
      nextContext.consecutiveTaps = 0;
      break;

    case 'force':
      // No context changes for forced expressions
      break;
  }

  // Build intermediate state with updated context for expression resolution
  const intermediateState: SlimeEmotionState = {
    ...state,
    context: nextContext,
  };

  // ── Resolve next expression ───────────────────────────────
  const nextExpressionId = resolveExpression(trigger, intermediateState);

  // ── Manage emotion stack ──────────────────────────────────
  const newStack = [...state.emotionStack, nextExpressionId];
  if (newStack.length > EMOTION_STACK_MAX) {
    newStack.splice(0, newStack.length - EMOTION_STACK_MAX);
  }

  return {
    currentExpressionId: nextExpressionId,
    previousExpressionId: state.currentExpressionId,
    transitionProgress: 0, // renderer will animate this 0 -> 1
    emotionStack: newStack,
    moodIntensity: computeMoodIntensity(nextExpressionId),
    context: nextContext,
  };
}

// ─── Expression Blending ───────────────────────────────────────

/**
 * Linearly interpolates between two expressions for smooth transition.
 * Numeric values are lerped; boolean effects take the `to` value
 * when progress > 0.5.
 */
export function blendExpressions(
  from: SlimeExpression,
  to: SlimeExpression,
  progress: number,
): SlimeExpression {
  const t = clamp(progress, 0, 1);
  const lerp = (a: number, b: number) => a + (b - a) * t;
  const boolSwitch = (a: boolean, b: boolean) => (t > 0.5 ? b : a);

  return {
    id: t > 0.5 ? to.id : from.id,
    category: t > 0.5 ? to.category : from.category,
    label: t > 0.5 ? to.label : from.label,
    eyeScaleY: lerp(from.eyeScaleY, to.eyeScaleY),
    eyeOffsetY: lerp(from.eyeOffsetY, to.eyeOffsetY),
    mouthCurve: lerp(from.mouthCurve, to.mouthCurve),
    mouthOpen: lerp(from.mouthOpen, to.mouthOpen),
    blushOpacity: lerp(from.blushOpacity, to.blushOpacity),
    bodyScaleY: lerp(from.bodyScaleY, to.bodyScaleY),
    effects: {
      tears: boolSwitch(from.effects.tears, to.effects.tears),
      sparkles: boolSwitch(from.effects.sparkles, to.effects.sparkles),
      hearts: boolSwitch(from.effects.hearts, to.effects.hearts),
      sweatDrop: boolSwitch(from.effects.sweatDrop, to.effects.sweatDrop),
      steam: boolSwitch(from.effects.steam, to.effects.steam),
      zzz: boolSwitch(from.effects.zzz, to.effects.zzz),
      exclamation: boolSwitch(from.effects.exclamation, to.effects.exclamation),
      question: boolSwitch(from.effects.question, to.effects.question),
      music: boolSwitch(from.effects.music, to.effects.music),
      spiral: boolSwitch(from.effects.spiral, to.effects.spiral),
    },
  };
}

// ─── Query Helpers ─────────────────────────────────────────────

/**
 * Returns the full SlimeExpression for a given ID, or neutral as fallback.
 */
export function getExpression(id: string): SlimeExpression {
  return EXPRESSIONS[id] ?? EXPRESSIONS['neutral'];
}

/**
 * Returns all expression IDs within a given category.
 */
export function getExpressionsByCategory(category: SlimeEmotionCategory): SlimeExpression[] {
  return Object.values(EXPRESSIONS).filter((e) => e.category === category);
}

/**
 * Checks whether the emotion stack shows a repetitive mood pattern.
 * Returns the dominant category if 60%+ of the last N emotions share it,
 * or null otherwise. Useful for personality-based behaviour adjustments.
 */
export function getDominantMood(
  stack: string[],
): SlimeEmotionCategory | null {
  if (stack.length < 3) return null;

  const counts: Partial<Record<SlimeEmotionCategory, number>> = {};

  for (const id of stack) {
    const expr = EXPRESSIONS[id];
    if (!expr) continue;
    counts[expr.category] = (counts[expr.category] ?? 0) + 1;
  }

  const threshold = stack.length * 0.6;

  for (const [cat, count] of Object.entries(counts)) {
    if ((count ?? 0) >= threshold) {
      return cat as SlimeEmotionCategory;
    }
  }

  return null;
}

/**
 * Maps the engine's fine-grained expression to the legacy PetMood
 * type used by the existing store and DB layer.
 */
export function toLegacyMood(expressionId: string): 'happy' | 'neutral' | 'sad' | 'excited' | 'sleepy' | 'hungry' | 'angry' {
  const expr = EXPRESSIONS[expressionId];
  if (!expr) return 'neutral';

  const mapping: Record<SlimeEmotionCategory, 'happy' | 'neutral' | 'sad' | 'excited' | 'sleepy' | 'hungry' | 'angry'> = {
    happy:       'happy',
    sad:         'sad',
    angry:       'angry',
    surprised:   'excited',
    love:        'happy',
    sleepy:      'sleepy',
    hungry:      'hungry',
    excited:     'excited',
    scared:      'sad',
    mischievous: 'happy',
    special:     'neutral',
  };

  return mapping[expr.category] ?? 'neutral';
}

// ─── Utility ───────────────────────────────────────────────────

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
