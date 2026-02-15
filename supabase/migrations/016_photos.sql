-- ============================================================================
-- Migration 016: Photos
-- Photo gallery for the couple with AI tagging and location
-- ============================================================================

CREATE TABLE photos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id       UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  uploader_id     UUID NOT NULL REFERENCES profiles(id),
  storage_path    TEXT NOT NULL,
  thumbnail_path  TEXT,
  width           INT,
  height          INT,
  file_size       INT,
  ai_tags         JSONB DEFAULT '[]',
  ai_description  TEXT,
  latitude        FLOAT,
  longitude       FLOAT,
  location_name   TEXT,
  diary_id        UUID REFERENCES diaries(id),
  event_id        UUID REFERENCES calendar_events(id),
  taken_at        TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_photos_couple
  ON photos(couple_id, created_at DESC);

CREATE INDEX idx_photos_diary
  ON photos(diary_id)
  WHERE diary_id IS NOT NULL;

CREATE INDEX idx_photos_event
  ON photos(event_id)
  WHERE event_id IS NOT NULL;

CREATE INDEX idx_photos_taken_at
  ON photos(couple_id, taken_at DESC);
