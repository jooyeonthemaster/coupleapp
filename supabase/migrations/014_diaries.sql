-- ============================================================================
-- Migration 014: Diaries
-- Shared or personal diary entries for the couple
-- ============================================================================

CREATE TABLE diaries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  author_id       UUID NOT NULL REFERENCES profiles(id),
  title           TEXT,
  content         TEXT NOT NULL,
  mood            mood_type,
  photo_urls      JSONB DEFAULT '[]',
  ai_sentiment    FLOAT,
  ai_summary      TEXT,
  ai_tags         JSONB DEFAULT '[]',
  pet_comment     TEXT,
  is_shared       BOOLEAN DEFAULT true,
  diary_date      DATE NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER diaries_updated_at
  BEFORE UPDATE ON diaries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX idx_diaries_couple_date
  ON diaries(couple_id, diary_date DESC);

CREATE INDEX idx_diaries_author
  ON diaries(author_id);

CREATE INDEX idx_diaries_mood
  ON diaries(couple_id, mood);
