// ─── Legacy mood (kept for DB compatibility) ─────────────────
export type PetMood =
  | 'happy'
  | 'neutral'
  | 'sad'
  | 'excited'
  | 'sleepy'
  | 'hungry'
  | 'angry';

// ─── Extended emotion categories for rich expression system ──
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

// ─── Touch gesture types ─────────────────────────────────────
export type SlimeTouchGesture =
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

// ─── Touch zones on the slime body ───────────────────────────
export type SlimeTouchZone = 'head' | 'body' | 'cheek' | 'belly';

export type PetAnimation =
  | 'idle'
  | 'walk'
  | 'eat'
  | 'play'
  | 'sleep'
  | 'talk'
  | 'celebrate'
  | 'cry'
  | 'bounce'
  | 'shake'
  | 'spin'
  | 'squish'
  | 'stretch'
  | 'hiccup'
  | 'sneeze'
  | 'shiver'
  | 'dance';

// ─── Emotion state for the expression engine ─────────────────
export interface SlimeEmotionContext {
  touchCount: number;
  lastTouchType: SlimeTouchGesture | null;
  lastTouchTime: number;
  timeSinceLastInteraction: number;
  hungerLevel: number;
  affectionLevel: number;
  energyLevel: number;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  consecutiveTaps: number;
  isBeingDragged: boolean;
  deviceShaking: boolean;
}

export interface Pet {
  id: string;
  couple_id: string;
  name: string;
  species: string;
  level: number;
  exp: number;
  exp_to_next_level: number;
  mood: PetMood;
  hunger: number;
  affection: number;
  personality_type: string | null;
  equipped_items: string[];
  created_at: string;
  updated_at: string;
}

export interface PetPersonality {
  type: string;
  name: string;
  description: string;
  traits: string[];
  compatible_types: string[];
}

export interface PetItem {
  id: string;
  name: string;
  description: string;
  category: 'food' | 'accessory' | 'background' | 'toy';
  price: number;
  currency: 'coin' | 'gem';
  image_url: string;
  effect_type: string | null;
  effect_value: number | null;
  is_premium: boolean;
  created_at: string;
}

export interface UserItem {
  id: string;
  user_id: string;
  item_id: string;
  item: PetItem;
  quantity: number;
  is_equipped: boolean;
  purchased_at: string;
}
