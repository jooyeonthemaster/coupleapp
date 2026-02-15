export const APP_NAME = 'CoupleApp';
export const APP_SCHEME = 'coupleapp';

export const SUPPORTED_LANGUAGES = ['ko', 'en', 'ja'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'ko';

// ---------------------------------------------------------------------------
// Free-tier usage limits (per day unless specified otherwise)
// ---------------------------------------------------------------------------
export const FREE_LIMITS = {
  pet_chat: 5,
  tarot: 1,
  face_reading: 1,
  palm_reading: 1,
  daily_fortune: 1,
  mbti_analysis: 1,
  diary_photos: 3,
  bucket_list_items: 20,
  time_capsules: 3,
  conflict_retrial: 1,
} as const;

// ---------------------------------------------------------------------------
// File upload constraints
// ---------------------------------------------------------------------------
export const MAX_PHOTO_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5 MB
export const MAX_VOICE_SIZE = 5 * 1024 * 1024; // 5 MB
export const MAX_PHOTOS_PER_DIARY = 10;
export const MAX_PHOTOS_PER_CAPSULE = 5;
export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

// ---------------------------------------------------------------------------
// Invite code
// ---------------------------------------------------------------------------
export const INVITE_CODE_LENGTH = 6;
export const INVITE_CODE_EXPIRY_HOURS = 24;

// ---------------------------------------------------------------------------
// Pet constants
// ---------------------------------------------------------------------------
export const PET_MAX_HUNGER = 100;
export const PET_MAX_AFFECTION = 100;
export const PET_BASE_EXP_PER_LEVEL = 100;
export const PET_FEED_HUNGER_RESTORE = 30;
export const PET_PLAY_AFFECTION_GAIN = 10;
export const PET_CHAT_AFFECTION_GAIN = 5;

// ---------------------------------------------------------------------------
// Pagination defaults
// ---------------------------------------------------------------------------
export const DEFAULT_PAGE_SIZE = 20;
export const CHAT_PAGE_SIZE = 50;
export const PHOTOS_PAGE_SIZE = 30;

// ---------------------------------------------------------------------------
// Cache timing (milliseconds)
// ---------------------------------------------------------------------------
export const STALE_TIME = {
  short: 1 * 60 * 1000,       // 1 min
  medium: 5 * 60 * 1000,      // 5 min
  long: 30 * 60 * 1000,       // 30 min
  veryLong: 60 * 60 * 1000,   // 1 hour
} as const;

export const GC_TIME = {
  short: 5 * 60 * 1000,       // 5 min
  medium: 15 * 60 * 1000,     // 15 min
  long: 60 * 60 * 1000,       // 1 hour
} as const;

// ---------------------------------------------------------------------------
// Realtime channel names
// ---------------------------------------------------------------------------
export const REALTIME_CHANNELS = {
  chat: (coupleId: string) => `chat:${coupleId}`,
  couple: (coupleId: string) => `couple:${coupleId}`,
  pet: (coupleId: string) => `pet:${coupleId}`,
} as const;

// ---------------------------------------------------------------------------
// OTP settings
// ---------------------------------------------------------------------------
export const OTP_LENGTH = 6;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

// ---------------------------------------------------------------------------
// Score ranges
// ---------------------------------------------------------------------------
export const SCORE_RANGE = {
  min: 0,
  max: 100,
} as const;
