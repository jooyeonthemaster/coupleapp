-- ============================================================================
-- Migration 008: Pets
-- Virtual pet owned by each couple
-- ============================================================================

CREATE TABLE pets (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  species         pet_species NOT NULL,
  stage           pet_stage DEFAULT 'egg',
  experience      INT DEFAULT 0,
  level           INT DEFAULT 1,
  hunger          INT DEFAULT 80,
  mood            INT DEFAULT 80,
  energy          INT DEFAULT 80,
  equipped_items  JSONB DEFAULT '[]',
  hatched_at      TIMESTAMPTZ,
  last_fed_at     TIMESTAMPTZ,
  last_played_at  TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER pets_updated_at
  BEFORE UPDATE ON pets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- One pet per couple
CREATE UNIQUE INDEX idx_pets_couple_id ON pets(couple_id);
