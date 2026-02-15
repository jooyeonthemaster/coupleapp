-- ============================================================================
-- Migration 003: Enums
-- All enum types used across the couple app
-- ============================================================================

CREATE TYPE couple_status AS ENUM ('pending', 'active', 'disconnected');

CREATE TYPE pet_species AS ENUM ('penguin', 'cat', 'bunny', 'fox', 'dragon');

CREATE TYPE pet_stage AS ENUM ('egg', 'baby', 'teen', 'adult', 'special');

CREATE TYPE mood_type AS ENUM (
  'happy', 'loved', 'excited', 'grateful', 'calm',
  'sad', 'angry', 'anxious', 'tired', 'neutral'
);

CREATE TYPE content_type AS ENUM ('text', 'image', 'voice', 'pet_interjection');

CREATE TYPE item_category AS ENUM (
  'hat', 'clothes', 'accessory', 'shoes',
  'background', 'home_furniture', 'home_decoration'
);

CREATE TYPE item_rarity AS ENUM ('common', 'rare', 'epic', 'legendary');

CREATE TYPE event_type AS ENUM (
  'anniversary', 'birthday', 'dday', 'date',
  'general', 'reminder', 'milestone'
);

CREATE TYPE conflict_status AS ENUM ('in_progress', 'judging', 'resolved', 'retrial');

CREATE TYPE spread_type AS ENUM ('single', 'three_card', 'couple_spread', 'celtic_cross');

CREATE TYPE report_type AS ENUM ('weekly', 'monthly', 'yearly');

CREATE TYPE gender_type AS ENUM ('male', 'female', 'non-binary', 'prefer_not_to_say');
