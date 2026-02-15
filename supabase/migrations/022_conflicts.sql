-- ============================================================================
-- Migration 022: Conflicts
-- AI-mediated conflict resolution system for couples
-- ============================================================================

CREATE TABLE conflicts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  initiator_id          UUID NOT NULL REFERENCES profiles(id),
  title                 TEXT NOT NULL,
  description           TEXT,
  status                conflict_status DEFAULT 'in_progress',
  category              TEXT CHECK (category IN (
    'communication', 'finances', 'household', 'intimacy',
    'family', 'lifestyle', 'trust', 'other'
  )),
  -- User A perspective
  user_a_feeling        TEXT,
  user_a_want           TEXT,
  user_a_compromise     TEXT,
  -- User B perspective
  user_b_feeling        TEXT,
  user_b_want           TEXT,
  user_b_compromise     TEXT,
  -- AI judgment
  ai_analysis           TEXT,
  ai_suggestion         TEXT,
  ai_verdict            TEXT,
  ai_verdict_reasoning  TEXT,
  -- Resolution
  resolution_summary    TEXT,
  pet_comment           TEXT,
  resolved_at           TIMESTAMPTZ,
  model_used            TEXT,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER conflicts_updated_at
  BEFORE UPDATE ON conflicts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX idx_conflicts_couple
  ON conflicts(couple_id, created_at DESC);

CREATE INDEX idx_conflicts_status
  ON conflicts(couple_id, status);
