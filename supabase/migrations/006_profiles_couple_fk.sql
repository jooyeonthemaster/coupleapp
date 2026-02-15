-- ============================================================================
-- Migration 006: Profiles Couple FK
-- Add foreign key from profiles.couple_id to couples.id
-- (Deferred because couples table depends on profiles which depends on couples)
-- ============================================================================

ALTER TABLE profiles ADD CONSTRAINT profiles_couple_id_fk
  FOREIGN KEY (couple_id) REFERENCES couples(id) ON DELETE SET NULL;
