-- ============================================================================
-- Migration 028: Usage Tracking
-- Daily and monthly usage tracking for rate limiting and analytics
-- ============================================================================

-- -------------------------------------------------------
-- Daily Usage
-- -------------------------------------------------------
CREATE TABLE daily_usage (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  usage_date            DATE NOT NULL DEFAULT CURRENT_DATE,
  -- AI feature usage counts
  pet_chat_count        INT DEFAULT 0,
  fortune_count         INT DEFAULT 0,
  tarot_count           INT DEFAULT 0,
  face_reading_count    INT DEFAULT 0,
  palm_reading_count    INT DEFAULT 0,
  conflict_mediation_count INT DEFAULT 0,
  diary_ai_count        INT DEFAULT 0,
  -- Token consumption
  total_tokens_input    INT DEFAULT 0,
  total_tokens_output   INT DEFAULT 0,
  -- Content creation
  photos_uploaded       INT DEFAULT 0,
  messages_sent         INT DEFAULT 0,
  -- Meta
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- One record per user per day
CREATE UNIQUE INDEX idx_daily_usage_user_date
  ON daily_usage(user_id, usage_date);

-- Trigger: auto-update updated_at
CREATE TRIGGER daily_usage_updated_at
  BEFORE UPDATE ON daily_usage
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- -------------------------------------------------------
-- Monthly Usage (aggregated)
-- -------------------------------------------------------
CREATE TABLE monthly_usage (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  usage_month           DATE NOT NULL,  -- first day of the month
  -- Aggregated counts
  total_pet_chats       INT DEFAULT 0,
  total_fortunes        INT DEFAULT 0,
  total_tarot           INT DEFAULT 0,
  total_face_readings   INT DEFAULT 0,
  total_palm_readings   INT DEFAULT 0,
  total_conflict_mediations INT DEFAULT 0,
  total_diary_ai        INT DEFAULT 0,
  -- Token consumption
  total_tokens_input    INT DEFAULT 0,
  total_tokens_output   INT DEFAULT 0,
  -- Estimated cost
  estimated_cost_usd    FLOAT DEFAULT 0,
  -- Meta
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- One record per user per month
CREATE UNIQUE INDEX idx_monthly_usage_user_month
  ON monthly_usage(user_id, usage_month);

-- Trigger: auto-update updated_at
CREATE TRIGGER monthly_usage_updated_at
  BEFORE UPDATE ON monthly_usage
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
