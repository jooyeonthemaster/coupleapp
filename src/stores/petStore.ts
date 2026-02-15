import { create } from 'zustand';
import type { PetMood, PetAnimation, SlimeTouchGesture, SlimeTouchZone, SlimeEmotionContext } from '@lib/types/pet';

// ─── Emotion State ─────────────────────────────────────────────
interface EmotionState {
  currentExpressionId: string;
  previousExpressionId: string | null;
  transitionProgress: number;
  emotionStack: string[];
  moodIntensity: number;
  context: SlimeEmotionContext;
}

// ─── Pet State ─────────────────────────────────────────────────
interface PetState {
  petId: string | null;
  mood: PetMood;
  currentAnimation: PetAnimation;
  isInteracting: boolean;
  exp: number;
  level: number;

  // Extended emotion system
  emotion: EmotionState;
}

interface PetActions {
  setPetId: (petId: string | null) => void;
  setMood: (mood: PetMood) => void;
  setAnimation: (animation: PetAnimation) => void;
  setInteracting: (isInteracting: boolean) => void;
  addExp: (amount: number) => void;
  reset: () => void;

  // Extended emotion actions
  setExpression: (expressionId: string) => void;
  setTransitionProgress: (progress: number) => void;
  pushEmotion: (expressionId: string) => void;
  setMoodIntensity: (intensity: number) => void;
  updateContext: (partial: Partial<SlimeEmotionContext>) => void;
  recordTouch: (gesture: SlimeTouchGesture, zone: SlimeTouchZone) => void;
  incrementConsecutiveTaps: () => void;
  resetConsecutiveTaps: () => void;
  tickIdleTimer: () => void;
}

type PetStore = PetState & PetActions;

function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

const initialContext: SlimeEmotionContext = {
  touchCount: 0,
  lastTouchType: null,
  lastTouchTime: 0,
  timeSinceLastInteraction: 0,
  hungerLevel: 80,
  affectionLevel: 50,
  energyLevel: 70,
  timeOfDay: getTimeOfDay(),
  consecutiveTaps: 0,
  isBeingDragged: false,
  deviceShaking: false,
};

const initialEmotion: EmotionState = {
  currentExpressionId: 'content',
  previousExpressionId: null,
  transitionProgress: 1,
  emotionStack: ['content'],
  moodIntensity: 0.5,
  context: initialContext,
};

const initialState: PetState = {
  petId: null,
  mood: 'neutral',
  currentAnimation: 'idle',
  isInteracting: false,
  exp: 0,
  level: 1,
  emotion: initialEmotion,
};

// Map expression categories to legacy PetMood for backward compatibility
const EXPRESSION_TO_MOOD: Record<string, PetMood> = {
  content: 'happy', joyful: 'happy', giggly: 'happy', grateful: 'happy',
  playful: 'excited', proud: 'happy', blissful: 'happy', ecstatic: 'excited',
  melancholy: 'sad', lonely: 'sad', disappointed: 'sad', hurt: 'sad',
  crying: 'sad', heartbroken: 'sad',
  irritated: 'angry', frustrated: 'angry', furious: 'angry',
  pouting: 'angry', jealous: 'angry',
  curious: 'neutral', shocked: 'excited', amazed: 'excited',
  confused: 'neutral', startled: 'neutral',
  affectionate: 'happy', adoring: 'happy', blushing: 'happy',
  smitten: 'happy', cuddly: 'happy', devoted: 'happy',
  drowsy: 'sleepy', yawning: 'sleepy', sleeping: 'sleepy',
  napping: 'sleepy', waking: 'sleepy',
  peckish: 'hungry', starving: 'hungry', munching: 'hungry', full: 'happy',
  thrilled: 'excited', hyper: 'excited', anticipating: 'excited',
  celebrating: 'excited', giddy: 'excited',
  nervous: 'sad', frightened: 'sad', hiding: 'sad', worried: 'sad',
  sneaky: 'neutral', scheming: 'neutral', teasing: 'happy', cheeky: 'happy',
  dizzy: 'neutral', sick: 'sad', sparkling: 'excited',
  love_struck: 'happy', zen: 'neutral', derpy: 'happy',
};

export const usePetStore = create<PetStore>()((set, get) => ({
  ...initialState,

  setPetId: (petId) => set({ petId }),
  setMood: (mood) => set({ mood }),
  setAnimation: (currentAnimation) => set({ currentAnimation }),
  setInteracting: (isInteracting) => set({ isInteracting }),

  addExp: (amount) =>
    set((state) => {
      const newExp = state.exp + amount;
      const expPerLevel = 100 * state.level;
      if (newExp >= expPerLevel) {
        return { exp: newExp - expPerLevel, level: state.level + 1 };
      }
      return { exp: newExp };
    }),

  reset: () => set(initialState),

  // ─── Extended Emotion Actions ──────────────────────────────

  setExpression: (expressionId) =>
    set((state) => {
      const legacyMood = EXPRESSION_TO_MOOD[expressionId] ?? state.mood;
      return {
        mood: legacyMood,
        emotion: {
          ...state.emotion,
          previousExpressionId: state.emotion.currentExpressionId,
          currentExpressionId: expressionId,
          transitionProgress: 0,
        },
      };
    }),

  setTransitionProgress: (progress) =>
    set((state) => ({
      emotion: { ...state.emotion, transitionProgress: progress },
    })),

  pushEmotion: (expressionId) =>
    set((state) => {
      const stack = [expressionId, ...state.emotion.emotionStack].slice(0, 10);
      return {
        emotion: { ...state.emotion, emotionStack: stack },
      };
    }),

  setMoodIntensity: (intensity) =>
    set((state) => ({
      emotion: { ...state.emotion, moodIntensity: Math.max(0, Math.min(1, intensity)) },
    })),

  updateContext: (partial) =>
    set((state) => ({
      emotion: {
        ...state.emotion,
        context: { ...state.emotion.context, ...partial },
      },
    })),

  recordTouch: (gesture, _zone) =>
    set((state) => ({
      emotion: {
        ...state.emotion,
        context: {
          ...state.emotion.context,
          touchCount: state.emotion.context.touchCount + 1,
          lastTouchType: gesture,
          lastTouchTime: Date.now(),
          timeSinceLastInteraction: 0,
        },
      },
    })),

  incrementConsecutiveTaps: () =>
    set((state) => ({
      emotion: {
        ...state.emotion,
        context: {
          ...state.emotion.context,
          consecutiveTaps: state.emotion.context.consecutiveTaps + 1,
        },
      },
    })),

  resetConsecutiveTaps: () =>
    set((state) => ({
      emotion: {
        ...state.emotion,
        context: {
          ...state.emotion.context,
          consecutiveTaps: 0,
        },
      },
    })),

  tickIdleTimer: () =>
    set((state) => ({
      emotion: {
        ...state.emotion,
        context: {
          ...state.emotion.context,
          timeSinceLastInteraction: state.emotion.context.timeSinceLastInteraction + 1,
          timeOfDay: getTimeOfDay(),
        },
      },
    })),
}));
