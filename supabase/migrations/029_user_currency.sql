-- ============================================================================
-- Migration 029: User Currency
-- In-app currency balances (coins and gems)
-- ============================================================================

CREATE TABLE user_currency (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  coins           INT DEFAULT 0 CHECK (coins >= 0),
  gems            INT DEFAULT 0 CHECK (gems >= 0),
  lifetime_coins  INT DEFAULT 0,
  lifetime_gems   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- One currency record per user
CREATE UNIQUE INDEX idx_user_currency_user
  ON user_currency(user_id);

-- Trigger: auto-update updated_at
CREATE TRIGGER user_currency_updated_at
  BEFORE UPDATE ON user_currency
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
