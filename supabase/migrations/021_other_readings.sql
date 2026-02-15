-- ============================================================================
-- Migration 021: Other Readings
-- Face readings, palm readings, tarot readings, and MBTI analyses
-- ============================================================================

-- -------------------------------------------------------
-- Face Readings
-- -------------------------------------------------------
CREATE TABLE face_readings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id),
  photo_url       TEXT NOT NULL,
  overall_reading TEXT NOT NULL,
  face_shape      TEXT,
  eye_analysis    TEXT,
  nose_analysis   TEXT,
  mouth_analysis  TEXT,
  forehead_analysis TEXT,
  compatibility_note TEXT,
  personality_traits JSONB DEFAULT '[]',
  fortune_aspects JSONB DEFAULT '{}',
  model_used      TEXT,
  language        TEXT DEFAULT 'en',
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_face_readings_couple
  ON face_readings(couple_id, created_at DESC);

CREATE INDEX idx_face_readings_user
  ON face_readings(user_id);

-- -------------------------------------------------------
-- Palm Readings
-- -------------------------------------------------------
CREATE TABLE palm_readings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id),
  photo_url       TEXT NOT NULL,
  hand_type       TEXT CHECK (hand_type IN ('left', 'right')),
  overall_reading TEXT NOT NULL,
  life_line       TEXT,
  heart_line      TEXT,
  head_line       TEXT,
  fate_line       TEXT,
  marriage_line   TEXT,
  love_insights   TEXT,
  compatibility_note TEXT,
  model_used      TEXT,
  language        TEXT DEFAULT 'en',
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_palm_readings_couple
  ON palm_readings(couple_id, created_at DESC);

CREATE INDEX idx_palm_readings_user
  ON palm_readings(user_id);

-- -------------------------------------------------------
-- Tarot Readings
-- -------------------------------------------------------
CREATE TABLE tarot_readings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id),
  spread_type     spread_type NOT NULL,
  question        TEXT,
  cards_drawn     JSONB NOT NULL,
  card_positions  JSONB NOT NULL,
  overall_reading TEXT NOT NULL,
  love_guidance   TEXT,
  action_advice   TEXT,
  pet_commentary  TEXT,
  model_used      TEXT,
  language        TEXT DEFAULT 'en',
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_tarot_readings_couple
  ON tarot_readings(couple_id, created_at DESC);

CREATE INDEX idx_tarot_readings_user
  ON tarot_readings(user_id);

-- -------------------------------------------------------
-- MBTI Analyses
-- -------------------------------------------------------
CREATE TABLE mbti_analyses (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_a_mbti           VARCHAR(4) NOT NULL,
  user_b_mbti           VARCHAR(4) NOT NULL,
  compatibility_score   INT,
  overall_analysis      TEXT NOT NULL,
  communication_style   TEXT,
  conflict_approach     TEXT,
  love_language_match   TEXT,
  strengths             TEXT,
  growth_areas          TEXT,
  date_suggestions      JSONB DEFAULT '[]',
  pet_commentary        TEXT,
  model_used            TEXT,
  language              TEXT DEFAULT 'en',
  created_at            TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_mbti_analyses_couple
  ON mbti_analyses(couple_id, created_at DESC);
