-- ============================================================================
-- Migration 026: Relationship Reports
-- AI-generated periodic reports on couple health and engagement
-- ============================================================================

CREATE TABLE relationship_reports (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  report_type           report_type NOT NULL,
  report_period_start   DATE NOT NULL,
  report_period_end     DATE NOT NULL,
  -- Scores (0-100)
  overall_score         INT,
  communication_score   INT,
  emotional_score       INT,
  activity_score        INT,
  growth_score          INT,
  -- Content
  summary               TEXT NOT NULL,
  highlights            JSONB DEFAULT '[]',
  areas_of_growth       JSONB DEFAULT '[]',
  recommendations       JSONB DEFAULT '[]',
  mood_distribution     JSONB DEFAULT '{}',
  activity_stats        JSONB DEFAULT '{}',
  -- Engagement metrics
  chat_count            INT DEFAULT 0,
  diary_count           INT DEFAULT 0,
  photo_count           INT DEFAULT 0,
  date_count            INT DEFAULT 0,
  conflict_count        INT DEFAULT 0,
  mission_completion_rate FLOAT DEFAULT 0,
  -- Meta
  pet_commentary        TEXT,
  model_used            TEXT,
  language              TEXT DEFAULT 'en',
  viewed_by_a           BOOLEAN DEFAULT false,
  viewed_by_b           BOOLEAN DEFAULT false,
  created_at            TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_relationship_reports_couple
  ON relationship_reports(couple_id, created_at DESC);

CREATE UNIQUE INDEX idx_relationship_reports_period
  ON relationship_reports(couple_id, report_type, report_period_start);
