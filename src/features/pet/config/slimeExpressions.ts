// ============================================================================
// Slime Expression Configurations
// ============================================================================
// 58 unique expressions organized by emotion category.
// Each expression defines eye, mouth, cheek, effects, and animation modifiers
// to produce a distinct, recognizable facial configuration for the slime pet.
// ============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SlimeEmotionCategory =
  | 'happy'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'love'
  | 'sleepy'
  | 'hungry'
  | 'excited'
  | 'scared'
  | 'mischievous'
  | 'special';

export type MouthShape =
  | 'smile'
  | 'frown'
  | 'o'
  | 'flat'
  | 'wavy'
  | 'teeth'
  | 'tongue'
  | 'pout';

export type BlushIntensity = 'none' | 'light' | 'medium' | 'heavy';

export interface SlimeExpression {
  id: string;
  category: SlimeEmotionCategory;
  name: string;

  // Eye configuration
  eyes: {
    scaleY: number; // 0 = closed, 1 = normal, 1.3 = wide
    offsetY: number; // vertical position shift
    pupilSize: number; // 0.5 = small, 1 = normal, 1.5 = big
    pupilOffsetX: number; // -1 to 1, for side-eye effects
    pupilOffsetY: number; // -1 to 1, for looking up/down
    sparkle: boolean; // highlight sparkle in eyes
    asymmetric?: {
      leftScaleY?: number;
      rightScaleY?: number;
      leftOffsetY?: number;
      rightOffsetY?: number;
    };
  };

  // Mouth configuration
  mouth: {
    curve: number; // -1 = full frown, 0 = flat, 1 = full smile
    width: number; // 0.5 = tiny, 1 = normal, 1.5 = wide
    openAmount: number; // 0 = closed, 1 = fully open
    shape: MouthShape;
  };

  // Cheek configuration
  cheeks: {
    opacity: number; // 0 = hidden, 1 = full blush
    scale: number; // blush size
    intensity: BlushIntensity;
  };

  // Special effects
  effects: {
    tears: boolean;
    sweatDrop: boolean;
    sparkles: boolean;
    hearts: boolean;
    steam: boolean; // angry steam
    zzz: boolean; // sleep bubbles
    dizzySpirals: boolean;
    drool: boolean;
    blushLines: boolean; // anime-style blush lines
    exclamation: boolean; // ! mark
    question: boolean; // ? mark
  };

  // Animation modifiers for this expression
  animationModifiers: {
    breatheSpeed: number; // multiplier, 1 = normal
    breatheIntensity: number;
    floatSpeed: number;
    floatRange: number;
    wobbleIntensity: number;
    blinkRate: number; // multiplier, 1 = normal, 0.5 = slow, 2 = fast
    bodyPulse: number; // 0 = none, 1 = strong pulse
  };
}

// ---------------------------------------------------------------------------
// Helpers — reduce repetition when defining 58 expressions
// ---------------------------------------------------------------------------

const NO_EFFECTS: SlimeExpression['effects'] = {
  tears: false,
  sweatDrop: false,
  sparkles: false,
  hearts: false,
  steam: false,
  zzz: false,
  dizzySpirals: false,
  drool: false,
  blushLines: false,
  exclamation: false,
  question: false,
};

const DEFAULT_ANIMATION: SlimeExpression['animationModifiers'] = {
  breatheSpeed: 1,
  breatheIntensity: 1,
  floatSpeed: 1,
  floatRange: 1,
  wobbleIntensity: 0,
  blinkRate: 1,
  bodyPulse: 0,
};

/** Merge partial effects onto the blank template. */
const fx = (
  overrides: Partial<SlimeExpression['effects']>,
): SlimeExpression['effects'] => ({ ...NO_EFFECTS, ...overrides });

/** Merge partial animation modifiers onto defaults. */
const anim = (
  overrides: Partial<SlimeExpression['animationModifiers']>,
): SlimeExpression['animationModifiers'] => ({ ...DEFAULT_ANIMATION, ...overrides });

// ---------------------------------------------------------------------------
// Expression Definitions (58 total)
// ---------------------------------------------------------------------------

export const SLIME_EXPRESSIONS: readonly SlimeExpression[] = [
  // ==========================================================================
  // HAPPY (8)
  // ==========================================================================
  {
    id: 'content',
    category: 'happy',
    name: 'Content',
    eyes: {
      scaleY: 0.85,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.4, width: 0.9, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.15, scale: 0.8, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.8, breatheIntensity: 0.8 }),
  },
  {
    id: 'joyful',
    category: 'happy',
    name: 'Joyful',
    eyes: {
      scaleY: 0.6,
      offsetY: 0.05,
      pupilSize: 0.9,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 1, width: 1.3, openAmount: 0.5, shape: 'smile' },
    cheeks: { opacity: 0.45, scale: 1.1, intensity: 'medium' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 1.2, floatSpeed: 1.3, floatRange: 1.2 }),
  },
  {
    id: 'giggly',
    category: 'happy',
    name: 'Giggly',
    eyes: {
      scaleY: 0.7,
      offsetY: 0.03,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 0.8, width: 1, openAmount: 0.3, shape: 'wavy' },
    cheeks: { opacity: 0.4, scale: 1, intensity: 'medium' },
    effects: fx({}),
    animationModifiers: anim({
      wobbleIntensity: 0.6,
      floatSpeed: 1.4,
      floatRange: 1.3,
      bodyPulse: 0.3,
    }),
  },
  {
    id: 'grateful',
    category: 'happy',
    name: 'Grateful',
    eyes: {
      scaleY: 0.8,
      offsetY: -0.02,
      pupilSize: 1.15,
      pupilOffsetX: 0,
      pupilOffsetY: 0.1,
      sparkle: true,
    },
    mouth: { curve: 0.5, width: 0.85, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.3, scale: 0.9, intensity: 'light' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({ breatheSpeed: 0.9, breatheIntensity: 0.9 }),
  },
  {
    id: 'playful',
    category: 'happy',
    name: 'Playful',
    eyes: {
      scaleY: 0.9,
      offsetY: 0,
      pupilSize: 1.1,
      pupilOffsetX: 0.2,
      pupilOffsetY: 0,
      sparkle: false,
      asymmetric: { leftScaleY: 0.9, rightScaleY: 0.15 },
    },
    mouth: { curve: 0.7, width: 1.1, openAmount: 0.15, shape: 'smile' },
    cheeks: { opacity: 0.2, scale: 0.9, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ wobbleIntensity: 0.3, floatSpeed: 1.2 }),
  },
  {
    id: 'proud',
    category: 'happy',
    name: 'Proud',
    eyes: {
      scaleY: 0.75,
      offsetY: -0.05,
      pupilSize: 0.85,
      pupilOffsetX: 0,
      pupilOffsetY: -0.15,
      sparkle: true,
    },
    mouth: { curve: 0.6, width: 0.9, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.1, scale: 0.7, intensity: 'light' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({ breatheIntensity: 1.3, bodyPulse: 0.15 }),
  },
  {
    id: 'blissful',
    category: 'happy',
    name: 'Blissful',
    eyes: {
      scaleY: 0.05,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.6, width: 0.85, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.35, scale: 1, intensity: 'medium' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.7, breatheIntensity: 0.7, blinkRate: 0 }),
  },
  {
    id: 'ecstatic',
    category: 'happy',
    name: 'Ecstatic',
    eyes: {
      scaleY: 0.4,
      offsetY: 0.08,
      pupilSize: 0.8,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 1, width: 1.5, openAmount: 0.7, shape: 'smile' },
    cheeks: { opacity: 0.6, scale: 1.2, intensity: 'heavy' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({
      breatheSpeed: 1.5,
      floatSpeed: 1.6,
      floatRange: 1.5,
      wobbleIntensity: 0.4,
      bodyPulse: 0.5,
    }),
  },

  // ==========================================================================
  // SAD (6)
  // ==========================================================================
  {
    id: 'melancholy',
    category: 'sad',
    name: 'Melancholy',
    eyes: {
      scaleY: 0.75,
      offsetY: 0.05,
      pupilSize: 1.1,
      pupilOffsetX: 0,
      pupilOffsetY: 0.2,
      sparkle: false,
    },
    mouth: { curve: -0.3, width: 0.7, openAmount: 0, shape: 'frown' },
    cheeks: { opacity: 0, scale: 0.8, intensity: 'none' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.7, floatSpeed: 0.6, floatRange: 0.5 }),
  },
  {
    id: 'lonely',
    category: 'sad',
    name: 'Lonely',
    eyes: {
      scaleY: 1.15,
      offsetY: 0.03,
      pupilSize: 1.4,
      pupilOffsetX: 0,
      pupilOffsetY: 0.15,
      sparkle: true,
    },
    mouth: { curve: -0.2, width: 0.5, openAmount: 0, shape: 'frown' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({ tears: true }),
    animationModifiers: anim({ breatheSpeed: 0.65, floatSpeed: 0.5, floatRange: 0.4 }),
  },
  {
    id: 'disappointed',
    category: 'sad',
    name: 'Disappointed',
    eyes: {
      scaleY: 0.6,
      offsetY: 0.08,
      pupilSize: 0.9,
      pupilOffsetX: 0,
      pupilOffsetY: 0.25,
      sparkle: false,
    },
    mouth: { curve: 0, width: 0.9, openAmount: 0, shape: 'flat' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.6, breatheIntensity: 0.6 }),
  },
  {
    id: 'hurt',
    category: 'sad',
    name: 'Hurt',
    eyes: {
      scaleY: 0.8,
      offsetY: 0.02,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
      asymmetric: { leftScaleY: 0.4, rightScaleY: 0.8 },
    },
    mouth: { curve: -0.4, width: 1, openAmount: 0.15, shape: 'wavy' },
    cheeks: { opacity: 0.1, scale: 0.8, intensity: 'light' },
    effects: fx({ sweatDrop: true }),
    animationModifiers: anim({ breatheSpeed: 0.75, wobbleIntensity: 0.15 }),
  },
  {
    id: 'crying',
    category: 'sad',
    name: 'Crying',
    eyes: {
      scaleY: 0.5,
      offsetY: 0.06,
      pupilSize: 1.2,
      pupilOffsetX: 0,
      pupilOffsetY: 0.1,
      sparkle: true,
    },
    mouth: { curve: -0.8, width: 1.1, openAmount: 0.6, shape: 'frown' },
    cheeks: { opacity: 0.5, scale: 1, intensity: 'medium' },
    effects: fx({ tears: true }),
    animationModifiers: anim({ breatheSpeed: 1.3, wobbleIntensity: 0.35, bodyPulse: 0.2 }),
  },
  {
    id: 'heartbroken',
    category: 'sad',
    name: 'Heartbroken',
    eyes: {
      scaleY: 0.65,
      offsetY: 0.04,
      pupilSize: 1.3,
      pupilOffsetX: 0,
      pupilOffsetY: 0.2,
      sparkle: true,
    },
    mouth: { curve: -0.6, width: 0.6, openAmount: 0.1, shape: 'wavy' },
    cheeks: { opacity: 0.3, scale: 0.9, intensity: 'light' },
    effects: fx({ tears: true }),
    animationModifiers: anim({
      breatheSpeed: 0.5,
      breatheIntensity: 0.5,
      floatSpeed: 0.4,
      floatRange: 0.3,
    }),
  },

  // ==========================================================================
  // ANGRY (5)
  // ==========================================================================
  {
    id: 'irritated',
    category: 'angry',
    name: 'Irritated',
    eyes: {
      scaleY: 0.65,
      offsetY: -0.05,
      pupilSize: 0.8,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
      asymmetric: { leftScaleY: 0.6, rightScaleY: 0.7 },
    },
    mouth: { curve: -0.15, width: 0.7, openAmount: 0, shape: 'flat' },
    cheeks: { opacity: 0.2, scale: 0.8, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 1.2, breatheIntensity: 1.1 }),
  },
  {
    id: 'frustrated',
    category: 'angry',
    name: 'Frustrated',
    eyes: {
      scaleY: 0.55,
      offsetY: -0.08,
      pupilSize: 0.75,
      pupilOffsetX: 0,
      pupilOffsetY: -0.1,
      sparkle: false,
      asymmetric: { leftOffsetY: -0.06, rightOffsetY: 0.02 },
    },
    mouth: { curve: -0.4, width: 1, openAmount: 0.2, shape: 'teeth' },
    cheeks: { opacity: 0.35, scale: 1, intensity: 'medium' },
    effects: fx({ steam: true }),
    animationModifiers: anim({ breatheSpeed: 1.4, breatheIntensity: 1.3, wobbleIntensity: 0.2 }),
  },
  {
    id: 'furious',
    category: 'angry',
    name: 'Furious',
    eyes: {
      scaleY: 0.4,
      offsetY: -0.1,
      pupilSize: 0.6,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: -0.7, width: 1.3, openAmount: 0.7, shape: 'teeth' },
    cheeks: { opacity: 0.6, scale: 1.2, intensity: 'heavy' },
    effects: fx({ steam: true, exclamation: true }),
    animationModifiers: anim({
      breatheSpeed: 1.6,
      breatheIntensity: 1.5,
      wobbleIntensity: 0.5,
      bodyPulse: 0.4,
    }),
  },
  {
    id: 'pouting',
    category: 'angry',
    name: 'Pouting',
    eyes: {
      scaleY: 0.9,
      offsetY: -0.03,
      pupilSize: 1.1,
      pupilOffsetX: 0,
      pupilOffsetY: -0.1,
      sparkle: false,
    },
    mouth: { curve: -0.5, width: 0.6, openAmount: 0, shape: 'pout' },
    cheeks: { opacity: 0.55, scale: 1.3, intensity: 'heavy' },
    effects: fx({}),
    animationModifiers: anim({ breatheIntensity: 1.2, bodyPulse: 0.1 }),
  },
  {
    id: 'jealous',
    category: 'angry',
    name: 'Jealous',
    eyes: {
      scaleY: 0.7,
      offsetY: -0.04,
      pupilSize: 0.85,
      pupilOffsetX: 0.6,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: -0.2, width: 0.65, openAmount: 0, shape: 'flat' },
    cheeks: { opacity: 0.15, scale: 0.8, intensity: 'light' },
    effects: fx({ steam: true }),
    animationModifiers: anim({ breatheSpeed: 1.1 }),
  },

  // ==========================================================================
  // SURPRISED (5)
  // ==========================================================================
  {
    id: 'curious',
    category: 'surprised',
    name: 'Curious',
    eyes: {
      scaleY: 1.2,
      offsetY: -0.03,
      pupilSize: 1.25,
      pupilOffsetX: 0.15,
      pupilOffsetY: -0.1,
      sparkle: true,
    },
    mouth: { curve: 0, width: 0.6, openAmount: 0.35, shape: 'o' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({ question: true }),
    animationModifiers: anim({ floatSpeed: 1.1, blinkRate: 0.7 }),
  },
  {
    id: 'shocked',
    category: 'surprised',
    name: 'Shocked',
    eyes: {
      scaleY: 1.4,
      offsetY: -0.05,
      pupilSize: 0.6,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0, width: 1.1, openAmount: 0.9, shape: 'o' },
    cheeks: { opacity: 0, scale: 0.8, intensity: 'none' },
    effects: fx({ exclamation: true }),
    animationModifiers: anim({ bodyPulse: 0.3, blinkRate: 0.3 }),
  },
  {
    id: 'amazed',
    category: 'surprised',
    name: 'Amazed',
    eyes: {
      scaleY: 1.3,
      offsetY: -0.02,
      pupilSize: 1.3,
      pupilOffsetX: 0,
      pupilOffsetY: -0.05,
      sparkle: true,
    },
    mouth: { curve: 0.3, width: 0.9, openAmount: 0.5, shape: 'o' },
    cheeks: { opacity: 0.2, scale: 0.9, intensity: 'light' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({ floatRange: 1.3, blinkRate: 0.5 }),
  },
  {
    id: 'confused',
    category: 'surprised',
    name: 'Confused',
    eyes: {
      scaleY: 1,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0.1,
      pupilOffsetY: -0.05,
      sparkle: false,
      asymmetric: { leftScaleY: 1.15, rightScaleY: 0.75, leftOffsetY: -0.04, rightOffsetY: 0.02 },
    },
    mouth: { curve: 0, width: 0.8, openAmount: 0.1, shape: 'wavy' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({ question: true }),
    animationModifiers: anim({ wobbleIntensity: 0.15 }),
  },
  {
    id: 'startled',
    category: 'surprised',
    name: 'Startled',
    eyes: {
      scaleY: 1.45,
      offsetY: -0.08,
      pupilSize: 0.5,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0, width: 0.45, openAmount: 0.4, shape: 'o' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({ exclamation: true, sweatDrop: true }),
    animationModifiers: anim({ bodyPulse: 0.5, wobbleIntensity: 0.4, blinkRate: 2 }),
  },

  // ==========================================================================
  // LOVE (6)
  // ==========================================================================
  {
    id: 'affectionate',
    category: 'love',
    name: 'Affectionate',
    eyes: {
      scaleY: 0.8,
      offsetY: 0,
      pupilSize: 1.3,
      pupilOffsetX: 0,
      pupilOffsetY: 0.05,
      sparkle: true,
    },
    mouth: { curve: 0.65, width: 1, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.45, scale: 1.1, intensity: 'medium' },
    effects: fx({ hearts: true }),
    animationModifiers: anim({ breatheSpeed: 0.85, floatSpeed: 0.9 }),
  },
  {
    id: 'adoring',
    category: 'love',
    name: 'Adoring',
    eyes: {
      scaleY: 0.55,
      offsetY: 0.04,
      pupilSize: 1.4,
      pupilOffsetX: 0,
      pupilOffsetY: 0.1,
      sparkle: true,
    },
    mouth: { curve: 0.5, width: 0.9, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.5, scale: 1.1, intensity: 'medium' },
    effects: fx({ hearts: true, sparkles: true }),
    animationModifiers: anim({ breatheSpeed: 0.8, floatSpeed: 0.7 }),
  },
  {
    id: 'blushing',
    category: 'love',
    name: 'Blushing',
    eyes: {
      scaleY: 0.85,
      offsetY: 0.02,
      pupilSize: 1.1,
      pupilOffsetX: 0.15,
      pupilOffsetY: 0.1,
      sparkle: false,
    },
    mouth: { curve: 0.35, width: 0.7, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.8, scale: 1.3, intensity: 'heavy' },
    effects: fx({ blushLines: true }),
    animationModifiers: anim({ wobbleIntensity: 0.1 }),
  },
  {
    id: 'smitten',
    category: 'love',
    name: 'Smitten',
    eyes: {
      scaleY: 0.7,
      offsetY: 0.03,
      pupilSize: 1.35,
      pupilOffsetX: 0,
      pupilOffsetY: 0.05,
      sparkle: true,
    },
    mouth: { curve: 0.6, width: 0.85, openAmount: 0.1, shape: 'wavy' },
    cheeks: { opacity: 0.75, scale: 1.2, intensity: 'heavy' },
    effects: fx({ hearts: true, blushLines: true }),
    animationModifiers: anim({ wobbleIntensity: 0.25, floatSpeed: 0.85 }),
  },
  {
    id: 'cuddly',
    category: 'love',
    name: 'Cuddly',
    eyes: {
      scaleY: 0.1,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.8, width: 1.2, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.55, scale: 1.15, intensity: 'medium' },
    effects: fx({ hearts: true }),
    animationModifiers: anim({ breatheSpeed: 0.75, breatheIntensity: 1.2, blinkRate: 0 }),
  },
  {
    id: 'devoted',
    category: 'love',
    name: 'Devoted',
    eyes: {
      scaleY: 0.9,
      offsetY: 0,
      pupilSize: 1.2,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 0.45, width: 0.9, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.3, scale: 1, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.85, blinkRate: 0.8 }),
  },

  // ==========================================================================
  // SLEEPY (5)
  // ==========================================================================
  {
    id: 'drowsy',
    category: 'sleepy',
    name: 'Drowsy',
    eyes: {
      scaleY: 0.35,
      offsetY: 0.08,
      pupilSize: 1.1,
      pupilOffsetX: 0,
      pupilOffsetY: 0.2,
      sparkle: false,
    },
    mouth: { curve: 0.15, width: 0.7, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.15, scale: 0.8, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({
      breatheSpeed: 0.5,
      breatheIntensity: 1.3,
      floatSpeed: 0.4,
      blinkRate: 0.4,
    }),
  },
  {
    id: 'yawning',
    category: 'sleepy',
    name: 'Yawning',
    eyes: {
      scaleY: 0.2,
      offsetY: 0.1,
      pupilSize: 0.9,
      pupilOffsetX: 0,
      pupilOffsetY: 0.15,
      sparkle: false,
    },
    mouth: { curve: 0, width: 1.2, openAmount: 0.9, shape: 'o' },
    cheeks: { opacity: 0.2, scale: 0.9, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.5, breatheIntensity: 1.5, blinkRate: 0.3 }),
  },
  {
    id: 'sleeping',
    category: 'sleepy',
    name: 'Sleeping',
    eyes: {
      scaleY: 0,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.2, width: 0.5, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.1, scale: 0.75, intensity: 'light' },
    effects: fx({ zzz: true }),
    animationModifiers: anim({
      breatheSpeed: 0.4,
      breatheIntensity: 1.4,
      floatSpeed: 0.3,
      floatRange: 0.3,
      blinkRate: 0,
    }),
  },
  {
    id: 'napping',
    category: 'sleepy',
    name: 'Napping',
    eyes: {
      scaleY: 0,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.1, width: 0.6, openAmount: 0.15, shape: 'o' },
    cheeks: { opacity: 0.1, scale: 0.7, intensity: 'light' },
    effects: fx({ zzz: true }),
    animationModifiers: anim({
      breatheSpeed: 0.35,
      breatheIntensity: 1.5,
      floatSpeed: 0.25,
      floatRange: 0.25,
      blinkRate: 0,
    }),
  },
  {
    id: 'waking',
    category: 'sleepy',
    name: 'Waking Up',
    eyes: {
      scaleY: 0.5,
      offsetY: 0.05,
      pupilSize: 1.15,
      pupilOffsetX: 0,
      pupilOffsetY: 0.1,
      sparkle: false,
      asymmetric: { leftScaleY: 0.5, rightScaleY: 0.15 },
    },
    mouth: { curve: 0, width: 0.9, openAmount: 0.3, shape: 'o' },
    cheeks: { opacity: 0.1, scale: 0.8, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.6, blinkRate: 0.5 }),
  },

  // ==========================================================================
  // HUNGRY (4)
  // ==========================================================================
  {
    id: 'peckish',
    category: 'hungry',
    name: 'Peckish',
    eyes: {
      scaleY: 1,
      offsetY: 0,
      pupilSize: 1.05,
      pupilOffsetX: 0.35,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.1, width: 0.7, openAmount: 0.15, shape: 'tongue' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({}),
    animationModifiers: anim({ floatSpeed: 1.1 }),
  },
  {
    id: 'starving',
    category: 'hungry',
    name: 'Starving',
    eyes: {
      scaleY: 1.25,
      offsetY: -0.02,
      pupilSize: 1.4,
      pupilOffsetX: 0,
      pupilOffsetY: 0.1,
      sparkle: true,
    },
    mouth: { curve: -0.1, width: 0.9, openAmount: 0.4, shape: 'o' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({ drool: true }),
    animationModifiers: anim({ wobbleIntensity: 0.2, bodyPulse: 0.15 }),
  },
  {
    id: 'munching',
    category: 'hungry',
    name: 'Munching',
    eyes: {
      scaleY: 0.6,
      offsetY: 0.04,
      pupilSize: 0.95,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.2, width: 0.8, openAmount: 0.5, shape: 'teeth' },
    cheeks: { opacity: 0.3, scale: 1.1, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ wobbleIntensity: 0.3, bodyPulse: 0.25, blinkRate: 0.6 }),
  },
  {
    id: 'full',
    category: 'hungry',
    name: 'Full',
    eyes: {
      scaleY: 0.3,
      offsetY: 0.05,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0.1,
      sparkle: false,
    },
    mouth: { curve: 0.5, width: 0.7, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.25, scale: 1.1, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({
      breatheSpeed: 0.6,
      breatheIntensity: 1.4,
      floatSpeed: 0.5,
      bodyPulse: 0.1,
    }),
  },

  // ==========================================================================
  // EXCITED (5)
  // ==========================================================================
  {
    id: 'thrilled',
    category: 'excited',
    name: 'Thrilled',
    eyes: {
      scaleY: 1.1,
      offsetY: -0.03,
      pupilSize: 1.2,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 0.9, width: 1.3, openAmount: 0.5, shape: 'smile' },
    cheeks: { opacity: 0.5, scale: 1.2, intensity: 'medium' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({
      breatheSpeed: 1.5,
      floatSpeed: 1.6,
      floatRange: 1.5,
      wobbleIntensity: 0.5,
      bodyPulse: 0.5,
      blinkRate: 1.8,
    }),
  },
  {
    id: 'hyper',
    category: 'excited',
    name: 'Hyper',
    eyes: {
      scaleY: 1.05,
      offsetY: 0,
      pupilSize: 0.7,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 0.5, width: 1, openAmount: 0.3, shape: 'wavy' },
    cheeks: { opacity: 0.4, scale: 1, intensity: 'medium' },
    effects: fx({ sparkles: true, exclamation: true }),
    animationModifiers: anim({
      breatheSpeed: 2,
      floatSpeed: 2,
      floatRange: 1.8,
      wobbleIntensity: 0.8,
      bodyPulse: 0.7,
      blinkRate: 2.5,
    }),
  },
  {
    id: 'anticipating',
    category: 'excited',
    name: 'Anticipating',
    eyes: {
      scaleY: 1.2,
      offsetY: -0.02,
      pupilSize: 1.25,
      pupilOffsetX: 0,
      pupilOffsetY: -0.1,
      sparkle: true,
    },
    mouth: { curve: 0.15, width: 0.7, openAmount: 0.1, shape: 'flat' },
    cheeks: { opacity: 0.2, scale: 0.9, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 1.3, bodyPulse: 0.2, blinkRate: 0.6 }),
  },
  {
    id: 'celebrating',
    category: 'excited',
    name: 'Celebrating',
    eyes: {
      scaleY: 0.5,
      offsetY: 0.06,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 1, width: 1.4, openAmount: 0.6, shape: 'smile' },
    cheeks: { opacity: 0.6, scale: 1.3, intensity: 'heavy' },
    effects: fx({ sparkles: true, hearts: true }),
    animationModifiers: anim({
      breatheSpeed: 1.4,
      floatSpeed: 1.5,
      floatRange: 1.6,
      wobbleIntensity: 0.6,
      bodyPulse: 0.6,
    }),
  },
  {
    id: 'giddy',
    category: 'excited',
    name: 'Giddy',
    eyes: {
      scaleY: 0.9,
      offsetY: 0.02,
      pupilSize: 1.1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
      asymmetric: { leftScaleY: 0.95, rightScaleY: 0.85 },
    },
    mouth: { curve: 0.7, width: 1.1, openAmount: 0.2, shape: 'wavy' },
    cheeks: { opacity: 0.45, scale: 1.1, intensity: 'medium' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({
      wobbleIntensity: 0.7,
      floatSpeed: 1.4,
      bodyPulse: 0.35,
      blinkRate: 1.5,
    }),
  },

  // ==========================================================================
  // SCARED (4)
  // ==========================================================================
  {
    id: 'nervous',
    category: 'scared',
    name: 'Nervous',
    eyes: {
      scaleY: 0.95,
      offsetY: 0,
      pupilSize: 0.85,
      pupilOffsetX: 0.3,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: -0.1, width: 0.7, openAmount: 0.1, shape: 'wavy' },
    cheeks: { opacity: 0.1, scale: 0.8, intensity: 'light' },
    effects: fx({ sweatDrop: true }),
    animationModifiers: anim({ wobbleIntensity: 0.2, blinkRate: 1.8 }),
  },
  {
    id: 'frightened',
    category: 'scared',
    name: 'Frightened',
    eyes: {
      scaleY: 1.35,
      offsetY: -0.06,
      pupilSize: 0.55,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: -0.3, width: 1, openAmount: 0.6, shape: 'o' },
    cheeks: { opacity: 0, scale: 0.7, intensity: 'none' },
    effects: fx({ sweatDrop: true, exclamation: true }),
    animationModifiers: anim({ wobbleIntensity: 0.6, bodyPulse: 0.3, blinkRate: 2.2 }),
  },
  {
    id: 'hiding',
    category: 'scared',
    name: 'Hiding',
    eyes: {
      scaleY: 0.2,
      offsetY: 0.15,
      pupilSize: 0.7,
      pupilOffsetX: 0,
      pupilOffsetY: -0.2,
      sparkle: false,
    },
    mouth: { curve: -0.05, width: 0.3, openAmount: 0, shape: 'flat' },
    cheeks: { opacity: 0, scale: 0.5, intensity: 'none' },
    effects: fx({ sweatDrop: true }),
    animationModifiers: anim({
      breatheSpeed: 0.5,
      breatheIntensity: 0.5,
      floatSpeed: 0.3,
      floatRange: 0.2,
      blinkRate: 0.4,
    }),
  },
  {
    id: 'worried',
    category: 'scared',
    name: 'Worried',
    eyes: {
      scaleY: 1,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: -0.05,
      sparkle: false,
      asymmetric: { leftScaleY: 1.05, rightScaleY: 0.85 },
    },
    mouth: { curve: -0.25, width: 0.75, openAmount: 0.05, shape: 'wavy' },
    cheeks: { opacity: 0.1, scale: 0.7, intensity: 'light' },
    effects: fx({ sweatDrop: true }),
    animationModifiers: anim({ wobbleIntensity: 0.15, blinkRate: 1.5 }),
  },

  // ==========================================================================
  // MISCHIEVOUS (4)
  // ==========================================================================
  {
    id: 'sneaky',
    category: 'mischievous',
    name: 'Sneaky',
    eyes: {
      scaleY: 0.6,
      offsetY: -0.04,
      pupilSize: 0.8,
      pupilOffsetX: 0.5,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.45, width: 0.8, openAmount: 0, shape: 'smile' },
    cheeks: { opacity: 0.1, scale: 0.7, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.8, floatSpeed: 0.7 }),
  },
  {
    id: 'scheming',
    category: 'mischievous',
    name: 'Scheming',
    eyes: {
      scaleY: 0.5,
      offsetY: -0.06,
      pupilSize: 0.7,
      pupilOffsetX: 0,
      pupilOffsetY: -0.1,
      sparkle: true,
    },
    mouth: { curve: 0.5, width: 0.9, openAmount: 0.1, shape: 'teeth' },
    cheeks: { opacity: 0.15, scale: 0.8, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ breatheSpeed: 0.9, floatSpeed: 0.8, bodyPulse: 0.1 }),
  },
  {
    id: 'teasing',
    category: 'mischievous',
    name: 'Teasing',
    eyes: {
      scaleY: 0.85,
      offsetY: 0,
      pupilSize: 1.05,
      pupilOffsetX: 0.1,
      pupilOffsetY: 0,
      sparkle: false,
      asymmetric: { leftScaleY: 0.85, rightScaleY: 0.2 },
    },
    mouth: { curve: 0.4, width: 1, openAmount: 0.3, shape: 'tongue' },
    cheeks: { opacity: 0.25, scale: 0.9, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ wobbleIntensity: 0.2, floatSpeed: 1.1 }),
  },
  {
    id: 'cheeky',
    category: 'mischievous',
    name: 'Cheeky',
    eyes: {
      scaleY: 0.9,
      offsetY: 0,
      pupilSize: 1.1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
      asymmetric: { leftScaleY: 1.05, rightScaleY: 0.8 },
    },
    mouth: { curve: 0.8, width: 1.2, openAmount: 0.2, shape: 'smile' },
    cheeks: { opacity: 0.35, scale: 1.1, intensity: 'medium' },
    effects: fx({}),
    animationModifiers: anim({ wobbleIntensity: 0.25, floatSpeed: 1.15 }),
  },

  // ==========================================================================
  // SPECIAL / RARE (6)
  // ==========================================================================
  {
    id: 'dizzy',
    category: 'special',
    name: 'Dizzy',
    eyes: {
      scaleY: 1,
      offsetY: 0,
      pupilSize: 0.9,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0, width: 0.8, openAmount: 0.2, shape: 'wavy' },
    cheeks: { opacity: 0.2, scale: 0.9, intensity: 'light' },
    effects: fx({ dizzySpirals: true }),
    animationModifiers: anim({
      wobbleIntensity: 0.9,
      floatSpeed: 1.3,
      floatRange: 1.4,
      blinkRate: 0.5,
    }),
  },
  {
    id: 'sick',
    category: 'special',
    name: 'Sick',
    eyes: {
      scaleY: 0.45,
      offsetY: 0.1,
      pupilSize: 0.85,
      pupilOffsetX: 0,
      pupilOffsetY: 0.2,
      sparkle: false,
    },
    mouth: { curve: -0.3, width: 0.6, openAmount: 0.1, shape: 'wavy' },
    cheeks: { opacity: 0.15, scale: 0.9, intensity: 'light' },
    effects: fx({ sweatDrop: true }),
    animationModifiers: anim({
      breatheSpeed: 0.5,
      breatheIntensity: 0.6,
      floatSpeed: 0.3,
      floatRange: 0.2,
      wobbleIntensity: 0.15,
      blinkRate: 0.5,
    }),
  },
  {
    id: 'sparkling',
    category: 'special',
    name: 'Sparkling',
    eyes: {
      scaleY: 1.1,
      offsetY: 0,
      pupilSize: 1.3,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 0.7, width: 1, openAmount: 0.2, shape: 'smile' },
    cheeks: { opacity: 0.5, scale: 1.2, intensity: 'medium' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({
      breatheSpeed: 1.1,
      floatSpeed: 1.2,
      floatRange: 1.3,
      bodyPulse: 0.3,
    }),
  },
  {
    id: 'love_struck',
    category: 'special',
    name: 'Love Struck',
    eyes: {
      scaleY: 0.7,
      offsetY: 0.03,
      pupilSize: 1.5,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: true,
    },
    mouth: { curve: 0.6, width: 0.9, openAmount: 0.15, shape: 'smile' },
    cheeks: { opacity: 0.85, scale: 1.4, intensity: 'heavy' },
    effects: fx({ hearts: true, sparkles: true, blushLines: true }),
    animationModifiers: anim({
      breatheSpeed: 0.8,
      floatSpeed: 0.75,
      floatRange: 1.2,
      wobbleIntensity: 0.2,
    }),
  },
  {
    id: 'zen',
    category: 'special',
    name: 'Zen',
    eyes: {
      scaleY: 0.05,
      offsetY: 0,
      pupilSize: 1,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
    },
    mouth: { curve: 0.2, width: 0.6, openAmount: 0.05, shape: 'o' },
    cheeks: { opacity: 0.1, scale: 0.7, intensity: 'light' },
    effects: fx({ sparkles: true }),
    animationModifiers: anim({
      breatheSpeed: 0.4,
      breatheIntensity: 1.6,
      floatSpeed: 0.3,
      floatRange: 0.8,
      wobbleIntensity: 0,
      blinkRate: 0,
      bodyPulse: 0,
    }),
  },
  {
    id: 'derpy',
    category: 'special',
    name: 'Derpy',
    eyes: {
      scaleY: 1.1,
      offsetY: 0,
      pupilSize: 1.2,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      sparkle: false,
      asymmetric: { leftScaleY: 1.15, rightScaleY: 1.05, leftOffsetY: -0.03, rightOffsetY: 0.05 },
    },
    mouth: { curve: 0.3, width: 1.1, openAmount: 0.4, shape: 'tongue' },
    cheeks: { opacity: 0.2, scale: 1, intensity: 'light' },
    effects: fx({}),
    animationModifiers: anim({ wobbleIntensity: 0.4, floatSpeed: 1.1, blinkRate: 0.7 }),
  },
] as const;

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

/** Map from expression id -> expression object for O(1) access. */
export const EXPRESSION_MAP: Record<string, SlimeExpression> = Object.fromEntries(
  SLIME_EXPRESSIONS.map((expr) => [expr.id, expr]),
);

/** Get all expressions belonging to a given category. */
export function getExpressionsByCategory(
  category: SlimeEmotionCategory,
): SlimeExpression[] {
  return SLIME_EXPRESSIONS.filter((e) => e.category === category);
}

/** Get a single expression by its unique id. Returns undefined if not found. */
export function getExpressionById(id: string): SlimeExpression | undefined {
  return EXPRESSION_MAP[id];
}

/** All available emotion categories derived from the data. */
export const EMOTION_CATEGORIES: SlimeEmotionCategory[] = [
  'happy',
  'sad',
  'angry',
  'surprised',
  'love',
  'sleepy',
  'hungry',
  'excited',
  'scared',
  'mischievous',
  'special',
];

/** Total number of defined expressions. */
export const EXPRESSION_COUNT = SLIME_EXPRESSIONS.length; // 58
