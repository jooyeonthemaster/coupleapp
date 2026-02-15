-- ============================================================================
-- Migration 019: Destiny Readings
-- Saju/Four Pillars compatibility readings for the couple
-- ============================================================================

CREATE TABLE destiny_readings (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_a_pillars        JSONB NOT NULL,
  user_b_pillars        JSONB NOT NULL,
  user_a_elements       JSONB NOT NULL,
  user_b_elements       JSONB NOT NULL,
  compatibility_score   INT,
  overall_reading       TEXT NOT NULL,
  element_analysis      TEXT,
  strengths             TEXT,
  challenges            TEXT,
  yearly_forecast       TEXT,
  monthly_forecasts     JSONB,
  caution_periods       JSONB,
  advice                TEXT,
  western_comparison    TEXT,
  language              TEXT DEFAULT 'en',
  reading_year          INT NOT NULL,
  created_at            TIMESTAMPTZ DEFAULT now()
);

-- One reading per couple per year
CREATE UNIQUE INDEX idx_destiny_readings_couple_year
  ON destiny_readings(couple_id, reading_year);
