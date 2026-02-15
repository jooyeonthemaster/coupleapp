-- ============================================================================
-- Migration 004: Profiles
-- User profiles linked to Supabase auth.users
-- ============================================================================

CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  couple_id     UUID,  -- FK added in migration 006 after couples table exists
  display_name  TEXT NOT NULL,
  email         TEXT,
  avatar_url    TEXT,
  birth_date    DATE NOT NULL,
  birth_time    TIME,
  birth_time_known BOOLEAN DEFAULT false,
  birth_timezone TEXT,
  gender        gender_type,
  mbti          VARCHAR(4),
  language      TEXT DEFAULT 'en',
  timezone      TEXT DEFAULT 'UTC',
  fcm_token     TEXT,
  notification_enabled BOOLEAN DEFAULT true,
  is_premium    BOOLEAN DEFAULT false,
  premium_expires_at TIMESTAMPTZ,
  onboarding_completed BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now(),
  last_active_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Index on couple_id for join performance
CREATE INDEX idx_profiles_couple_id ON profiles(couple_id);
