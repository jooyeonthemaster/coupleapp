// ─── Slime Motion Presets ────────────────────────────────────────────
// Data-driven motion configuration for SlimeCharacter.
// Each preset defines transform animations, squish, and jiggle parameters
// that are consumed by a reanimated controller (useSlimeMotion hook).
// ─────────────────────────────────────────────────────────────────────

// ─── Types ──────────────────────────────────────────────────────────

export type MotionEasing = 'sin' | 'bounce' | 'ease' | 'elastic';

export interface SlimeMotionPreset {
  id: string;
  name: string;

  // Transform animations
  translateY: {
    range: number;      // pixels to move
    duration: number;   // ms per cycle
    easing: MotionEasing;
    repeat: boolean;
  };

  translateX: {
    range: number;
    duration: number;
    easing: MotionEasing;
    repeat: boolean;
  };

  rotation: {
    range: number;      // degrees
    duration: number;
    easing: MotionEasing;
    repeat: boolean;
  };

  scale: {
    x: { min: number; max: number };
    y: { min: number; max: number };
    duration: number;
    easing: MotionEasing;
    repeat: boolean;
  };

  // Special motion effects
  squish: {
    enabled: boolean;
    intensity: number;  // 0-1
    speed: number;      // multiplier
  };

  jiggle: {
    enabled: boolean;
    frequency: number;  // Hz
    decay: number;      // 0-1, how fast it stops
  };
}

export type TouchTrigger =
  | 'tap'
  | 'double_tap'
  | 'long_press'
  | 'swipe_up'
  | 'swipe_down'
  | 'swipe_left'
  | 'swipe_right'
  | 'poke_head'
  | 'poke_belly'
  | 'poke_cheek'
  | 'tickle'
  | 'pat'
  | 'drag'
  | 'shake_device';

export type RecoveryType = 'spring' | 'bounce' | 'elastic' | 'smooth';

export interface SlimeTouchMotion {
  id: string;
  trigger: TouchTrigger;

  // Immediate response
  impulse: {
    scaleX: number;
    scaleY: number;
    rotation: number;    // degrees
    translateX: number;  // pixels
    translateY: number;  // pixels
    duration: number;    // ms
  };

  // Recovery motion
  recovery: {
    type: RecoveryType;
    damping: number;
    stiffness: number;
    duration?: number;   // ms, used for smooth/bounce
  };

  // Particle burst config
  particles?: {
    emojis: string[];
    count: number;
    spread: number;      // px radius
    velocity: number;    // px/s upward
  };
}

// ─── Idle Motions ───────────────────────────────────────────────────

export const MOTION_GENTLE_FLOAT: SlimeMotionPreset = {
  id: 'gentle_float',
  name: 'Gentle Float',
  translateY: { range: 6, duration: 2500, easing: 'sin', repeat: true },
  translateX: { range: 2, duration: 3200, easing: 'sin', repeat: true },
  rotation: { range: 2, duration: 3000, easing: 'sin', repeat: true },
  scale: {
    x: { min: 0.98, max: 1.02 },
    y: { min: 0.97, max: 1.03 },
    duration: 2200,
    easing: 'sin',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.15, speed: 1.0 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

export const MOTION_LAZY_DRIFT: SlimeMotionPreset = {
  id: 'lazy_drift',
  name: 'Lazy Drift',
  translateY: { range: 3, duration: 4500, easing: 'ease', repeat: true },
  translateX: { range: 1.5, duration: 5000, easing: 'ease', repeat: true },
  rotation: { range: 0.8, duration: 5500, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.99, max: 1.01 },
    y: { min: 0.985, max: 1.015 },
    duration: 4000,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: false, intensity: 0, speed: 0 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

export const MOTION_ALERT_IDLE: SlimeMotionPreset = {
  id: 'alert_idle',
  name: 'Alert Idle',
  translateY: { range: 2, duration: 800, easing: 'ease', repeat: true },
  translateX: { range: 4, duration: 1200, easing: 'ease', repeat: true },
  rotation: { range: 4, duration: 900, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.97, max: 1.03 },
    y: { min: 0.97, max: 1.03 },
    duration: 700,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.1, speed: 1.5 },
  jiggle: { enabled: true, frequency: 3, decay: 0.6 },
};

export const MOTION_COZY_SETTLE: SlimeMotionPreset = {
  id: 'cozy_settle',
  name: 'Cozy Settle',
  translateY: { range: 2, duration: 3800, easing: 'ease', repeat: true },
  translateX: { range: 0.5, duration: 4200, easing: 'ease', repeat: true },
  rotation: { range: 0.5, duration: 4500, easing: 'ease', repeat: true },
  scale: {
    x: { min: 1.0, max: 1.06 },
    y: { min: 0.94, max: 1.0 },
    duration: 3000,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.25, speed: 0.6 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

// ─── Emotional Motions ──────────────────────────────────────────────

export const MOTION_HAPPY_BOUNCE: SlimeMotionPreset = {
  id: 'happy_bounce',
  name: 'Happy Bounce',
  translateY: { range: 14, duration: 600, easing: 'bounce', repeat: true },
  translateX: { range: 3, duration: 500, easing: 'sin', repeat: true },
  rotation: { range: 5, duration: 400, easing: 'sin', repeat: true },
  scale: {
    x: { min: 0.92, max: 1.08 },
    y: { min: 0.88, max: 1.12 },
    duration: 600,
    easing: 'bounce',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.5, speed: 1.8 },
  jiggle: { enabled: true, frequency: 4, decay: 0.3 },
};

export const MOTION_EXCITED_VIBRATE: SlimeMotionPreset = {
  id: 'excited_vibrate',
  name: 'Excited Vibrate',
  translateY: { range: 2, duration: 100, easing: 'ease', repeat: true },
  translateX: { range: 3, duration: 80, easing: 'ease', repeat: true },
  rotation: { range: 3, duration: 120, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.96, max: 1.04 },
    y: { min: 0.96, max: 1.04 },
    duration: 100,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.3, speed: 3.0 },
  jiggle: { enabled: true, frequency: 12, decay: 0.1 },
};

export const MOTION_SAD_DROOP: SlimeMotionPreset = {
  id: 'sad_droop',
  name: 'Sad Droop',
  translateY: { range: 4, duration: 3500, easing: 'ease', repeat: true },
  translateX: { range: 1, duration: 4000, easing: 'ease', repeat: true },
  rotation: { range: 3, duration: 4500, easing: 'ease', repeat: true },
  scale: {
    x: { min: 1.0, max: 1.04 },
    y: { min: 0.92, max: 0.98 },
    duration: 3500,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.35, speed: 0.4 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

export const MOTION_ANGRY_SHAKE: SlimeMotionPreset = {
  id: 'angry_shake',
  name: 'Angry Shake',
  translateY: { range: 3, duration: 200, easing: 'ease', repeat: true },
  translateX: { range: 8, duration: 120, easing: 'ease', repeat: true },
  rotation: { range: 6, duration: 150, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.95, max: 1.05 },
    y: { min: 0.93, max: 1.07 },
    duration: 180,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.4, speed: 2.5 },
  jiggle: { enabled: true, frequency: 10, decay: 0.15 },
};

export const MOTION_SCARED_TREMBLE: SlimeMotionPreset = {
  id: 'scared_tremble',
  name: 'Scared Tremble',
  translateY: { range: 1.5, duration: 60, easing: 'ease', repeat: true },
  translateX: { range: 2, duration: 50, easing: 'ease', repeat: true },
  rotation: { range: 1.5, duration: 70, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.97, max: 1.03 },
    y: { min: 0.96, max: 1.04 },
    duration: 60,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.2, speed: 4.0 },
  jiggle: { enabled: true, frequency: 15, decay: 0.05 },
};

export const MOTION_LOVE_FLOAT: SlimeMotionPreset = {
  id: 'love_float',
  name: 'Love Float',
  translateY: { range: 10, duration: 2000, easing: 'sin', repeat: true },
  translateX: { range: 5, duration: 2800, easing: 'sin', repeat: true },
  rotation: { range: 8, duration: 3500, easing: 'sin', repeat: true },
  scale: {
    x: { min: 0.96, max: 1.04 },
    y: { min: 0.96, max: 1.04 },
    duration: 2200,
    easing: 'sin',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.2, speed: 0.8 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

export const MOTION_SLEEPY_NOD: SlimeMotionPreset = {
  id: 'sleepy_nod',
  name: 'Sleepy Nod',
  translateY: { range: 3, duration: 4000, easing: 'ease', repeat: true },
  translateX: { range: 1, duration: 5000, easing: 'ease', repeat: true },
  rotation: { range: 6, duration: 3000, easing: 'ease', repeat: true },
  scale: {
    x: { min: 1.0, max: 1.03 },
    y: { min: 0.95, max: 1.0 },
    duration: 3500,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.15, speed: 0.3 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

// ─── Reaction Motions ───────────────────────────────────────────────

export const MOTION_STARTLE_JUMP: SlimeMotionPreset = {
  id: 'startle_jump',
  name: 'Startle Jump',
  translateY: { range: 30, duration: 300, easing: 'elastic', repeat: false },
  translateX: { range: 5, duration: 250, easing: 'elastic', repeat: false },
  rotation: { range: 8, duration: 350, easing: 'elastic', repeat: false },
  scale: {
    x: { min: 0.85, max: 1.15 },
    y: { min: 0.80, max: 1.25 },
    duration: 300,
    easing: 'elastic',
    repeat: false,
  },
  squish: { enabled: true, intensity: 0.7, speed: 2.5 },
  jiggle: { enabled: true, frequency: 8, decay: 0.5 },
};

export const MOTION_GIGGLE_WOBBLE: SlimeMotionPreset = {
  id: 'giggle_wobble',
  name: 'Giggle Wobble',
  translateY: { range: 4, duration: 250, easing: 'sin', repeat: true },
  translateX: { range: 6, duration: 180, easing: 'sin', repeat: true },
  rotation: { range: 10, duration: 200, easing: 'sin', repeat: true },
  scale: {
    x: { min: 0.94, max: 1.06 },
    y: { min: 0.94, max: 1.06 },
    duration: 200,
    easing: 'sin',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.35, speed: 2.0 },
  jiggle: { enabled: true, frequency: 6, decay: 0.35 },
};

export const MOTION_TANTRUM_STOMP: SlimeMotionPreset = {
  id: 'tantrum_stomp',
  name: 'Tantrum Stomp',
  translateY: { range: 12, duration: 180, easing: 'bounce', repeat: true },
  translateX: { range: 6, duration: 220, easing: 'ease', repeat: true },
  rotation: { range: 7, duration: 200, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.88, max: 1.12 },
    y: { min: 0.82, max: 1.18 },
    duration: 180,
    easing: 'bounce',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.65, speed: 3.0 },
  jiggle: { enabled: true, frequency: 8, decay: 0.2 },
};

export const MOTION_DIZZY_SPIN: SlimeMotionPreset = {
  id: 'dizzy_spin',
  name: 'Dizzy Spin',
  translateY: { range: 5, duration: 800, easing: 'sin', repeat: true },
  translateX: { range: 5, duration: 800, easing: 'sin', repeat: true },
  rotation: { range: 45, duration: 1000, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.90, max: 1.10 },
    y: { min: 0.90, max: 1.10 },
    duration: 500,
    easing: 'sin',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.3, speed: 1.5 },
  jiggle: { enabled: true, frequency: 3, decay: 0.4 },
};

export const MOTION_SNEEZE_BURST: SlimeMotionPreset = {
  id: 'sneeze_burst',
  name: 'Sneeze Burst',
  translateY: { range: 18, duration: 250, easing: 'elastic', repeat: false },
  translateX: { range: 2, duration: 300, easing: 'elastic', repeat: false },
  rotation: { range: 12, duration: 200, easing: 'elastic', repeat: false },
  scale: {
    x: { min: 0.75, max: 1.30 },
    y: { min: 0.70, max: 1.35 },
    duration: 250,
    easing: 'elastic',
    repeat: false,
  },
  squish: { enabled: true, intensity: 0.8, speed: 3.5 },
  jiggle: { enabled: true, frequency: 10, decay: 0.6 },
};

export const MOTION_HICCUP: SlimeMotionPreset = {
  id: 'hiccup',
  name: 'Hiccup',
  translateY: { range: 8, duration: 150, easing: 'bounce', repeat: true },
  translateX: { range: 1, duration: 200, easing: 'ease', repeat: true },
  rotation: { range: 2, duration: 180, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.94, max: 1.06 },
    y: { min: 0.88, max: 1.12 },
    duration: 150,
    easing: 'bounce',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.45, speed: 2.8 },
  jiggle: { enabled: true, frequency: 5, decay: 0.5 },
};

export const MOTION_STRETCH_YAWN: SlimeMotionPreset = {
  id: 'stretch_yawn',
  name: 'Stretch & Yawn',
  translateY: { range: 5, duration: 2000, easing: 'ease', repeat: false },
  translateX: { range: 1, duration: 2200, easing: 'ease', repeat: false },
  rotation: { range: 3, duration: 2500, easing: 'ease', repeat: false },
  scale: {
    x: { min: 0.88, max: 1.18 },
    y: { min: 0.85, max: 1.15 },
    duration: 2000,
    easing: 'ease',
    repeat: false,
  },
  squish: { enabled: true, intensity: 0.5, speed: 0.5 },
  jiggle: { enabled: false, frequency: 0, decay: 0 },
};

export const MOTION_SHIVER_COLD: SlimeMotionPreset = {
  id: 'shiver_cold',
  name: 'Shiver Cold',
  translateY: { range: 1, duration: 40, easing: 'ease', repeat: true },
  translateX: { range: 2.5, duration: 35, easing: 'ease', repeat: true },
  rotation: { range: 1, duration: 45, easing: 'ease', repeat: true },
  scale: {
    x: { min: 0.97, max: 1.03 },
    y: { min: 0.97, max: 1.03 },
    duration: 40,
    easing: 'ease',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.15, speed: 5.0 },
  jiggle: { enabled: true, frequency: 20, decay: 0.05 },
};

export const MOTION_VICTORY_DANCE: SlimeMotionPreset = {
  id: 'victory_dance',
  name: 'Victory Dance',
  translateY: { range: 16, duration: 400, easing: 'bounce', repeat: true },
  translateX: { range: 10, duration: 350, easing: 'sin', repeat: true },
  rotation: { range: 20, duration: 500, easing: 'sin', repeat: true },
  scale: {
    x: { min: 0.90, max: 1.10 },
    y: { min: 0.85, max: 1.15 },
    duration: 400,
    easing: 'bounce',
    repeat: true,
  },
  squish: { enabled: true, intensity: 0.5, speed: 2.0 },
  jiggle: { enabled: true, frequency: 6, decay: 0.2 },
};

// ─── Preset Registry ────────────────────────────────────────────────

export const SLIME_MOTION_PRESETS: Record<string, SlimeMotionPreset> = {
  // Idle
  gentle_float: MOTION_GENTLE_FLOAT,
  lazy_drift: MOTION_LAZY_DRIFT,
  alert_idle: MOTION_ALERT_IDLE,
  cozy_settle: MOTION_COZY_SETTLE,

  // Emotional
  happy_bounce: MOTION_HAPPY_BOUNCE,
  excited_vibrate: MOTION_EXCITED_VIBRATE,
  sad_droop: MOTION_SAD_DROOP,
  angry_shake: MOTION_ANGRY_SHAKE,
  scared_tremble: MOTION_SCARED_TREMBLE,
  love_float: MOTION_LOVE_FLOAT,
  sleepy_nod: MOTION_SLEEPY_NOD,

  // Reaction
  startle_jump: MOTION_STARTLE_JUMP,
  giggle_wobble: MOTION_GIGGLE_WOBBLE,
  tantrum_stomp: MOTION_TANTRUM_STOMP,
  dizzy_spin: MOTION_DIZZY_SPIN,
  sneeze_burst: MOTION_SNEEZE_BURST,
  hiccup: MOTION_HICCUP,
  stretch_yawn: MOTION_STRETCH_YAWN,
  shiver_cold: MOTION_SHIVER_COLD,
  victory_dance: MOTION_VICTORY_DANCE,
};

// ─── Mood → Motion Mapping ──────────────────────────────────────────
// Default motion preset to apply for each PetMood.

export const MOOD_MOTION_MAP: Record<string, string> = {
  happy: 'happy_bounce',
  excited: 'excited_vibrate',
  neutral: 'gentle_float',
  sad: 'sad_droop',
  sleepy: 'sleepy_nod',
  hungry: 'lazy_drift',
  angry: 'angry_shake',
};

// ─── Touch Response Motions ─────────────────────────────────────────

export const TOUCH_MOTION_TAP: SlimeTouchMotion = {
  id: 'touch_tap',
  trigger: 'tap',
  impulse: {
    scaleX: 0.88,
    scaleY: 1.12,
    rotation: 0,
    translateX: 0,
    translateY: -4,
    duration: 80,
  },
  recovery: {
    type: 'spring',
    damping: 12,
    stiffness: 200,
  },
  particles: {
    emojis: ['\u2728', '\uD83D\uDCAB'],
    count: 3,
    spread: 40,
    velocity: 120,
  },
};

export const TOUCH_MOTION_DOUBLE_TAP: SlimeTouchMotion = {
  id: 'touch_double_tap',
  trigger: 'double_tap',
  impulse: {
    scaleX: 0.82,
    scaleY: 1.18,
    rotation: 0,
    translateX: 0,
    translateY: -12,
    duration: 60,
  },
  recovery: {
    type: 'bounce',
    damping: 10,
    stiffness: 250,
  },
  particles: {
    emojis: ['\u2764\uFE0F', '\uD83D\uDC96', '\u2728'],
    count: 5,
    spread: 55,
    velocity: 160,
  },
};

export const TOUCH_MOTION_LONG_PRESS: SlimeTouchMotion = {
  id: 'touch_long_press',
  trigger: 'long_press',
  impulse: {
    scaleX: 1.12,
    scaleY: 0.88,
    rotation: 0,
    translateX: 0,
    translateY: 5,
    duration: 400,
  },
  recovery: {
    type: 'smooth',
    damping: 20,
    stiffness: 120,
    duration: 600,
  },
  particles: {
    emojis: ['\uD83E\uDE77', '\uD83D\uDC96', '\u2764\uFE0F'],
    count: 6,
    spread: 60,
    velocity: 100,
  },
};

export const TOUCH_MOTION_SWIPE_UP: SlimeTouchMotion = {
  id: 'touch_swipe_up',
  trigger: 'swipe_up',
  impulse: {
    scaleX: 0.92,
    scaleY: 1.15,
    rotation: 0,
    translateX: 0,
    translateY: -25,
    duration: 150,
  },
  recovery: {
    type: 'elastic',
    damping: 8,
    stiffness: 180,
  },
  particles: {
    emojis: ['\uD83C\uDF1F', '\u2B50', '\u2728'],
    count: 4,
    spread: 50,
    velocity: 200,
  },
};

export const TOUCH_MOTION_SWIPE_DOWN: SlimeTouchMotion = {
  id: 'touch_swipe_down',
  trigger: 'swipe_down',
  impulse: {
    scaleX: 1.10,
    scaleY: 0.85,
    rotation: 0,
    translateX: 0,
    translateY: 20,
    duration: 150,
  },
  recovery: {
    type: 'bounce',
    damping: 10,
    stiffness: 200,
  },
  particles: {
    emojis: ['\uD83D\uDCA8', '\u2601\uFE0F'],
    count: 3,
    spread: 45,
    velocity: 80,
  },
};

export const TOUCH_MOTION_SWIPE_LEFT: SlimeTouchMotion = {
  id: 'touch_swipe_left',
  trigger: 'swipe_left',
  impulse: {
    scaleX: 1.05,
    scaleY: 0.95,
    rotation: -12,
    translateX: -18,
    translateY: 0,
    duration: 120,
  },
  recovery: {
    type: 'spring',
    damping: 14,
    stiffness: 180,
  },
  particles: {
    emojis: ['\uD83D\uDCA8'],
    count: 2,
    spread: 30,
    velocity: 140,
  },
};

export const TOUCH_MOTION_SWIPE_RIGHT: SlimeTouchMotion = {
  id: 'touch_swipe_right',
  trigger: 'swipe_right',
  impulse: {
    scaleX: 1.05,
    scaleY: 0.95,
    rotation: 12,
    translateX: 18,
    translateY: 0,
    duration: 120,
  },
  recovery: {
    type: 'spring',
    damping: 14,
    stiffness: 180,
  },
  particles: {
    emojis: ['\uD83D\uDCA8'],
    count: 2,
    spread: 30,
    velocity: 140,
  },
};

export const TOUCH_MOTION_POKE_HEAD: SlimeTouchMotion = {
  id: 'touch_poke_head',
  trigger: 'poke_head',
  impulse: {
    scaleX: 1.02,
    scaleY: 0.90,
    rotation: 0,
    translateX: 0,
    translateY: 8,
    duration: 100,
  },
  recovery: {
    type: 'elastic',
    damping: 10,
    stiffness: 220,
  },
  particles: {
    emojis: ['\u2753', '\u2755', '\u2728'],
    count: 2,
    spread: 35,
    velocity: 110,
  },
};

export const TOUCH_MOTION_POKE_BELLY: SlimeTouchMotion = {
  id: 'touch_poke_belly',
  trigger: 'poke_belly',
  impulse: {
    scaleX: 1.15,
    scaleY: 0.85,
    rotation: 0,
    translateX: 0,
    translateY: 3,
    duration: 80,
  },
  recovery: {
    type: 'elastic',
    damping: 8,
    stiffness: 240,
  },
  particles: {
    emojis: ['\uD83D\uDE06', '\u2728', '\uD83D\uDCAB'],
    count: 4,
    spread: 50,
    velocity: 130,
  },
};

export const TOUCH_MOTION_POKE_CHEEK: SlimeTouchMotion = {
  id: 'touch_poke_cheek',
  trigger: 'poke_cheek',
  impulse: {
    scaleX: 1.08,
    scaleY: 0.96,
    rotation: 5,
    translateX: 6,
    translateY: 0,
    duration: 100,
  },
  recovery: {
    type: 'spring',
    damping: 12,
    stiffness: 200,
  },
  particles: {
    emojis: ['\uD83D\uDE0A', '\uD83E\uDE77', '\u2764\uFE0F'],
    count: 3,
    spread: 40,
    velocity: 100,
  },
};

export const TOUCH_MOTION_TICKLE: SlimeTouchMotion = {
  id: 'touch_tickle',
  trigger: 'tickle',
  impulse: {
    scaleX: 0.94,
    scaleY: 1.06,
    rotation: 8,
    translateX: 5,
    translateY: -3,
    duration: 60,
  },
  recovery: {
    type: 'elastic',
    damping: 6,
    stiffness: 260,
  },
  particles: {
    emojis: ['\uD83D\uDE02', '\uD83E\uDD23', '\u2728', '\uD83D\uDCAB'],
    count: 6,
    spread: 65,
    velocity: 180,
  },
};

export const TOUCH_MOTION_PAT: SlimeTouchMotion = {
  id: 'touch_pat',
  trigger: 'pat',
  impulse: {
    scaleX: 1.04,
    scaleY: 0.92,
    rotation: 0,
    translateX: 0,
    translateY: 4,
    duration: 120,
  },
  recovery: {
    type: 'smooth',
    damping: 18,
    stiffness: 150,
    duration: 400,
  },
  particles: {
    emojis: ['\u2764\uFE0F', '\uD83E\uDE77', '\uD83D\uDE0C'],
    count: 3,
    spread: 45,
    velocity: 90,
  },
};

export const TOUCH_MOTION_DRAG: SlimeTouchMotion = {
  id: 'touch_drag',
  trigger: 'drag',
  impulse: {
    scaleX: 1.06,
    scaleY: 0.94,
    rotation: 0,
    translateX: 0,
    translateY: 0,
    duration: 50,
  },
  recovery: {
    type: 'spring',
    damping: 16,
    stiffness: 160,
  },
  particles: {
    emojis: ['\uD83D\uDE35\u200D\uD83D\uDCAB', '\uD83D\uDCA8'],
    count: 2,
    spread: 30,
    velocity: 60,
  },
};

export const TOUCH_MOTION_SHAKE_DEVICE: SlimeTouchMotion = {
  id: 'touch_shake_device',
  trigger: 'shake_device',
  impulse: {
    scaleX: 0.85,
    scaleY: 1.15,
    rotation: 15,
    translateX: 12,
    translateY: -10,
    duration: 100,
  },
  recovery: {
    type: 'elastic',
    damping: 6,
    stiffness: 280,
  },
  particles: {
    emojis: ['\uD83D\uDE35\u200D\uD83D\uDCAB', '\uD83D\uDCAB', '\u2B50', '\u2728'],
    count: 8,
    spread: 80,
    velocity: 220,
  },
};

// ─── Touch Motion Registry ──────────────────────────────────────────

export const SLIME_TOUCH_MOTIONS: Record<TouchTrigger, SlimeTouchMotion> = {
  tap: TOUCH_MOTION_TAP,
  double_tap: TOUCH_MOTION_DOUBLE_TAP,
  long_press: TOUCH_MOTION_LONG_PRESS,
  swipe_up: TOUCH_MOTION_SWIPE_UP,
  swipe_down: TOUCH_MOTION_SWIPE_DOWN,
  swipe_left: TOUCH_MOTION_SWIPE_LEFT,
  swipe_right: TOUCH_MOTION_SWIPE_RIGHT,
  poke_head: TOUCH_MOTION_POKE_HEAD,
  poke_belly: TOUCH_MOTION_POKE_BELLY,
  poke_cheek: TOUCH_MOTION_POKE_CHEEK,
  tickle: TOUCH_MOTION_TICKLE,
  pat: TOUCH_MOTION_PAT,
  drag: TOUCH_MOTION_DRAG,
  shake_device: TOUCH_MOTION_SHAKE_DEVICE,
};

// ─── Helpers ────────────────────────────────────────────────────────

/**
 * Resolve a motion preset by ID. Falls back to gentle_float if not found.
 */
export function resolveMotionPreset(id: string): SlimeMotionPreset {
  return SLIME_MOTION_PRESETS[id] ?? MOTION_GENTLE_FLOAT;
}

/**
 * Resolve a touch motion by trigger type.
 */
export function resolveTouchMotion(trigger: TouchTrigger): SlimeTouchMotion {
  return SLIME_TOUCH_MOTIONS[trigger];
}

/**
 * Get the default motion preset ID for a given mood.
 */
export function getMotionForMood(mood: string): SlimeMotionPreset {
  const presetId = MOOD_MOTION_MAP[mood] ?? 'gentle_float';
  return resolveMotionPreset(presetId);
}
