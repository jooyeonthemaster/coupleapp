-- ============================================================================
-- Migration 027: Subscriptions
-- Premium subscription management with store receipt tracking
-- ============================================================================

CREATE TABLE subscriptions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plan_id               TEXT NOT NULL,
  plan_name             TEXT NOT NULL,
  status                TEXT NOT NULL CHECK (status IN (
    'active', 'cancelled', 'expired', 'trial', 'grace_period', 'paused'
  )),
  platform              TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  -- Store-specific fields
  store_product_id      TEXT,
  store_transaction_id  TEXT UNIQUE,
  store_receipt          TEXT,
  -- Dates
  starts_at             TIMESTAMPTZ NOT NULL,
  expires_at            TIMESTAMPTZ NOT NULL,
  cancelled_at          TIMESTAMPTZ,
  trial_ends_at         TIMESTAMPTZ,
  -- Pricing
  price_amount          INT,
  price_currency        TEXT DEFAULT 'USD',
  billing_interval      TEXT CHECK (billing_interval IN ('monthly', 'yearly', 'lifetime')),
  -- Features
  features              JSONB DEFAULT '{}',
  -- Meta
  auto_renew            BOOLEAN DEFAULT true,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX idx_subscriptions_user
  ON subscriptions(user_id);

CREATE INDEX idx_subscriptions_active
  ON subscriptions(user_id, status)
  WHERE status IN ('active', 'trial');

CREATE INDEX idx_subscriptions_expires
  ON subscriptions(expires_at)
  WHERE status = 'active';
