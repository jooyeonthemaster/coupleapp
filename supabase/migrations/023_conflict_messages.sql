-- ============================================================================
-- Migration 023: Conflict Messages
-- Chat messages within a conflict resolution session
-- ============================================================================

CREATE TABLE conflict_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conflict_id     UUID NOT NULL REFERENCES conflicts(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES profiles(id),
  role            TEXT NOT NULL CHECK (role IN ('user_a', 'user_b', 'mediator', 'pet')),
  content         TEXT NOT NULL,
  message_type    TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'feeling', 'proposal', 'verdict', 'pet_comment')),
  is_ai_generated BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_conflict_messages_conflict
  ON conflict_messages(conflict_id, created_at);

-- Enable Realtime for live conflict resolution
ALTER PUBLICATION supabase_realtime ADD TABLE conflict_messages;
