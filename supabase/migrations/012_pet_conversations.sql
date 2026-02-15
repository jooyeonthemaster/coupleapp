-- ============================================================================
-- Migration 012: Pet Conversations
-- Conversation history between users and their AI pet
-- ============================================================================

CREATE TABLE pet_conversations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id         UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  pet_id            UUID NOT NULL REFERENCES pets(id),
  user_id           UUID NOT NULL REFERENCES profiles(id),
  session_id        UUID NOT NULL,
  role              TEXT NOT NULL CHECK (role IN ('user', 'pet')),
  content           TEXT NOT NULL,
  model_used        TEXT,
  tokens_input      INT,
  tokens_output     INT,
  context_snapshot  JSONB,
  created_at        TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_pet_conversations_session
  ON pet_conversations(session_id, created_at);

CREATE INDEX idx_pet_conversations_couple
  ON pet_conversations(couple_id, created_at DESC);
