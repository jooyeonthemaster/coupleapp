-- ============================================================================
-- Migration 017: Time Capsules
-- Messages/photos sealed until a future date
-- ============================================================================

CREATE TABLE time_capsules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id      UUID NOT NULL REFERENCES profiles(id),
  content_text    TEXT,
  photo_urls      JSONB DEFAULT '[]',
  voice_url       TEXT,
  open_date       DATE NOT NULL,
  is_opened       BOOLEAN DEFAULT false,
  opened_at       TIMESTAMPTZ,
  notify_on_open  BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_time_capsules_couple
  ON time_capsules(couple_id, open_date);

CREATE INDEX idx_time_capsules_unopened
  ON time_capsules(couple_id, open_date)
  WHERE is_opened = false;
