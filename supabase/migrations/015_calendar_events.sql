-- ============================================================================
-- Migration 015: Calendar Events
-- Couple calendar with anniversaries, D-days, reminders, and dates
-- ============================================================================

CREATE TABLE calendar_events (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id             UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id            UUID NOT NULL REFERENCES profiles(id),
  title                 TEXT NOT NULL,
  description           TEXT,
  event_date            DATE NOT NULL,
  event_time            TIME,
  is_all_day            BOOLEAN DEFAULT true,
  is_recurring          BOOLEAN DEFAULT false,
  recurrence_type       TEXT CHECK (recurrence_type IN ('yearly', 'monthly', 'weekly')),
  event_type            event_type DEFAULT 'general',
  is_dday               BOOLEAN DEFAULT false,
  dday_count_type       TEXT CHECK (dday_count_type IN ('count_up', 'count_down')),
  show_on_widget        BOOLEAN DEFAULT false,
  remind_before_minutes INT,
  color                 TEXT DEFAULT '#FF6B6B',
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER calendar_events_updated_at
  BEFORE UPDATE ON calendar_events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX idx_calendar_events_couple_date
  ON calendar_events(couple_id, event_date);

CREATE INDEX idx_calendar_events_type
  ON calendar_events(couple_id, event_type);

CREATE INDEX idx_calendar_events_dday
  ON calendar_events(couple_id)
  WHERE is_dday = true;
