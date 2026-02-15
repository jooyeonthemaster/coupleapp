-- ============================================================================
-- Migration 024: Balance Games
-- Fun couple balance/choice games (Would You Rather, etc.)
-- ============================================================================

CREATE TABLE balance_games (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  question        TEXT NOT NULL,
  option_a        TEXT NOT NULL,
  option_b        TEXT NOT NULL,
  user_a_choice   TEXT CHECK (user_a_choice IN ('a', 'b')),
  user_a_reason   TEXT,
  user_a_answered_at TIMESTAMPTZ,
  user_b_choice   TEXT CHECK (user_b_choice IN ('a', 'b')),
  user_b_reason   TEXT,
  user_b_answered_at TIMESTAMPTZ,
  pet_comment     TEXT,
  is_ai_generated BOOLEAN DEFAULT true,
  category        TEXT CHECK (category IN (
    'romantic', 'funny', 'deep', 'spicy', 'lifestyle', 'hypothetical'
  )),
  game_date       DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_balance_games_couple_date
  ON balance_games(couple_id, game_date DESC);

CREATE UNIQUE INDEX idx_balance_games_couple_daily
  ON balance_games(couple_id, game_date);
