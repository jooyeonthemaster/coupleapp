-- ============================================================================
-- Migration 009: Pet Personalities
-- AI personality traits for each pet, evolving over time
-- ============================================================================

CREATE TABLE pet_personalities (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id                  UUID NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  warmth                  FLOAT DEFAULT 0.5,
  humor                   FLOAT DEFAULT 0.5,
  energy_level            FLOAT DEFAULT 0.5,
  empathy                 FLOAT DEFAULT 0.5,
  sass                    FLOAT DEFAULT 0.3,
  curiosity               FLOAT DEFAULT 0.5,
  mystical                FLOAT DEFAULT 0.5,
  emoji_frequency         FLOAT DEFAULT 0.5,
  sentence_length         TEXT DEFAULT 'medium',
  formality               FLOAT DEFAULT 0.3,
  couple_dynamics_summary TEXT,
  common_topics           JSONB DEFAULT '[]',
  conflict_patterns       TEXT,
  emotional_patterns      TEXT,
  interaction_count       INT DEFAULT 0,
  last_personality_update TIMESTAMPTZ DEFAULT now(),
  updated_at              TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER pet_personalities_updated_at
  BEFORE UPDATE ON pet_personalities
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- One personality per pet
CREATE UNIQUE INDEX idx_pet_personalities_pet_id ON pet_personalities(pet_id);
