-- ============================================================================
-- Migration 013: Daily Questions
-- Daily couple questions with both partners' answers
-- ============================================================================

CREATE TABLE daily_questions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id           UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  question_text       TEXT NOT NULL,
  question_text_i18n  JSONB DEFAULT '{}',
  category            TEXT CHECK (category IN (
    'emotions', 'memories', 'future', 'values',
    'daily', 'spicy', 'deep', 'fun'
  )),
  answer_a_user_id    UUID REFERENCES profiles(id),
  answer_a_text       TEXT,
  answer_a_at         TIMESTAMPTZ,
  answer_b_user_id    UUID REFERENCES profiles(id),
  answer_b_text       TEXT,
  answer_b_at         TIMESTAMPTZ,
  pet_comment         TEXT,
  is_ai_generated     BOOLEAN DEFAULT false,
  question_date       DATE NOT NULL,
  created_at          TIMESTAMPTZ DEFAULT now()
);

-- One question per couple per day
CREATE UNIQUE INDEX idx_daily_questions_couple_date
  ON daily_questions(couple_id, question_date);

-- Index for fetching recent questions
CREATE INDEX idx_daily_questions_couple_created
  ON daily_questions(couple_id, created_at DESC);
