-- ============================================================================
-- Migration 025: Daily Missions
-- Gamified daily tasks to keep couples engaged
-- ============================================================================

CREATE TABLE daily_missions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id           UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  mission_date        DATE NOT NULL DEFAULT CURRENT_DATE,
  title               TEXT NOT NULL,
  title_i18n          JSONB DEFAULT '{}',
  description         TEXT,
  description_i18n    JSONB DEFAULT '{}',
  mission_type        TEXT CHECK (mission_type IN (
    'chat', 'diary', 'photo', 'question', 'pet_care',
    'date_plan', 'compliment', 'surprise', 'exercise'
  )),
  reward_type         TEXT CHECK (reward_type IN ('coin', 'gem', 'exp')),
  reward_amount       INT DEFAULT 10,
  completed_by_a      BOOLEAN DEFAULT false,
  completed_by_b      BOOLEAN DEFAULT false,
  completed_at        TIMESTAMPTZ,
  is_couple_mission   BOOLEAN DEFAULT false,
  is_ai_generated     BOOLEAN DEFAULT true,
  created_at          TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_daily_missions_couple_date
  ON daily_missions(couple_id, mission_date DESC);

CREATE UNIQUE INDEX idx_daily_missions_couple_daily_type
  ON daily_missions(couple_id, mission_date, mission_type);
