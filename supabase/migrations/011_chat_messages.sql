-- ============================================================================
-- Migration 011: Chat Messages
-- Real-time chat between couple partners and pet interjections
-- ============================================================================

CREATE TABLE chat_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES profiles(id),
  content_type    content_type DEFAULT 'text',
  content         TEXT,
  media_url       TEXT,
  read_at         TIMESTAMPTZ,
  is_pet_message  BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Index for fetching messages in chronological order per couple
CREATE INDEX idx_chat_messages_couple_created
  ON chat_messages(couple_id, created_at DESC);

-- Index for unread messages
CREATE INDEX idx_chat_messages_unread
  ON chat_messages(couple_id, sender_id)
  WHERE read_at IS NULL;

-- Enable Supabase Realtime for this table
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
