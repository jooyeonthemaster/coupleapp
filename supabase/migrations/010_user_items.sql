-- ============================================================================
-- Migration 010: User Items
-- Items acquired by users for their pets
-- ============================================================================

CREATE TABLE user_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES profiles(id),
  item_id             UUID NOT NULL REFERENCES pet_items(id),
  acquired_at         TIMESTAMPTZ DEFAULT now(),
  acquisition_method  TEXT,
  UNIQUE(user_id, item_id)
);

-- Indexes
CREATE INDEX idx_user_items_user_id ON user_items(user_id);
CREATE INDEX idx_user_items_item_id ON user_items(item_id);
