-- ============================================================================
-- Migration 020: Daily Fortunes
-- AI-generated daily fortune readings for the couple
-- ============================================================================

CREATE TABLE daily_fortunes (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  fortune_date          DATE NOT NULL,
  summary               TEXT NOT NULL,
  overall_score         INT,
  lucky_color           TEXT,
  lucky_number          INT,
  emoji                 TEXT,
  detailed_reading      TEXT,
  love_score            INT,
  communication_score   INT,
  activity_score        INT,
  advice                TEXT,
  element_energy        TEXT,
  model_used            TEXT,
  language              TEXT DEFAULT 'en',
  viewed_by_a           BOOLEAN DEFAULT false,
  viewed_by_b           BOOLEAN DEFAULT false,
  created_at            TIMESTAMPTZ DEFAULT now()
);

-- One fortune per couple per day
CREATE UNIQUE INDEX idx_daily_fortunes_couple_date
  ON daily_fortunes(couple_id, fortune_date);
