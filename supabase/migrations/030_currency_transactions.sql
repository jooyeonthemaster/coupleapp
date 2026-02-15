-- ============================================================================
-- Migration 030: Currency Transactions
-- Ledger of all coin/gem transactions for auditing
-- ============================================================================

CREATE TABLE currency_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  currency_type   TEXT NOT NULL CHECK (currency_type IN ('coin', 'gem')),
  amount          INT NOT NULL,  -- positive for credit, negative for debit
  balance_after   INT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'mission_reward', 'daily_login', 'purchase',
    'item_buy', 'gift', 'refund', 'admin_grant',
    'streak_bonus', 'achievement', 'iap'
  )),
  description     TEXT,
  reference_id    UUID,  -- optional FK to the source (mission, item, etc.)
  reference_type  TEXT,  -- 'mission', 'item', 'iap', etc.
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_currency_transactions_user
  ON currency_transactions(user_id, created_at DESC);

CREATE INDEX idx_currency_transactions_type
  ON currency_transactions(user_id, currency_type, created_at DESC);

CREATE INDEX idx_currency_transactions_ref
  ON currency_transactions(reference_id)
  WHERE reference_id IS NOT NULL;
