-- ============================================================================
-- Migration 018: Bucket List
-- Shared couple goals and experiences to complete together
-- ============================================================================

CREATE TABLE bucket_list (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id            UUID NOT NULL REFERENCES profiles(id),
  title                 TEXT NOT NULL,
  description           TEXT,
  category              TEXT CHECK (category IN (
    'travel', 'food', 'experience', 'milestone', 'challenge', 'other'
  )),
  is_completed          BOOLEAN DEFAULT false,
  completed_at          TIMESTAMPTZ,
  completion_photo_url  TEXT,
  completion_note       TEXT,
  diary_id              UUID REFERENCES diaries(id),
  sort_order            INT DEFAULT 0,
  created_at            TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_bucket_list_couple
  ON bucket_list(couple_id, sort_order);

CREATE INDEX idx_bucket_list_incomplete
  ON bucket_list(couple_id)
  WHERE is_completed = false;
