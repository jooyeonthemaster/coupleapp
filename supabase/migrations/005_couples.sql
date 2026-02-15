-- ============================================================================
-- Migration 005: Couples
-- Couple pairing table with invite code system
-- ============================================================================

CREATE TABLE couples (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code     TEXT UNIQUE NOT NULL DEFAULT generate_invite_code(),
  user_a_id       UUID NOT NULL REFERENCES profiles(id),
  user_b_id       UUID REFERENCES profiles(id),
  status          couple_status DEFAULT 'pending',
  anniversary_date DATE,
  total_diary_count   INT DEFAULT 0,
  total_conflict_count INT DEFAULT 0,
  total_chat_count    INT DEFAULT 0,
  streak_days     INT DEFAULT 0,
  last_activity_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT now(),
  linked_at       TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER couples_updated_at
  BEFORE UPDATE ON couples
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX idx_couples_invite_code ON couples(invite_code);
CREATE INDEX idx_couples_user_a_id ON couples(user_a_id);
CREATE INDEX idx_couples_user_b_id ON couples(user_b_id);
CREATE INDEX idx_couples_status ON couples(status);
