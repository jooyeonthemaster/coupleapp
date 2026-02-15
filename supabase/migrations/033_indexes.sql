-- ============================================================================
-- Migration 033: Performance Indexes
-- Additional indexes for query optimization beyond those created inline
-- ============================================================================

-- -------------------------------------------------------
-- Profiles
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON profiles(last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_premium ON profiles(is_premium) WHERE is_premium = true;

-- -------------------------------------------------------
-- Couples
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_couples_last_activity ON couples(last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_couples_anniversary ON couples(anniversary_date);
CREATE INDEX IF NOT EXISTS idx_couples_streak ON couples(streak_days DESC);

-- -------------------------------------------------------
-- Chat Messages
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender ON chat_messages(sender_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_pet ON chat_messages(couple_id) WHERE is_pet_message = true;
CREATE INDEX IF NOT EXISTS idx_chat_messages_media ON chat_messages(couple_id) WHERE media_url IS NOT NULL;

-- -------------------------------------------------------
-- Pet Conversations
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_pet_conversations_user ON pet_conversations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pet_conversations_pet ON pet_conversations(pet_id, created_at DESC);

-- -------------------------------------------------------
-- Diaries
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_diaries_shared ON diaries(couple_id, diary_date DESC) WHERE is_shared = true;
CREATE INDEX IF NOT EXISTS idx_diaries_sentiment ON diaries(couple_id, ai_sentiment) WHERE ai_sentiment IS NOT NULL;

-- -------------------------------------------------------
-- Calendar Events
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_calendar_events_recurring ON calendar_events(couple_id) WHERE is_recurring = true;
CREATE INDEX IF NOT EXISTS idx_calendar_events_widget ON calendar_events(couple_id, event_date) WHERE show_on_widget = true;
CREATE INDEX IF NOT EXISTS idx_calendar_events_remind ON calendar_events(event_date, event_time) WHERE remind_before_minutes IS NOT NULL;

-- -------------------------------------------------------
-- Photos
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_photos_location ON photos(couple_id) WHERE latitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_photos_uploader ON photos(uploader_id, created_at DESC);

-- -------------------------------------------------------
-- Time Capsules
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_time_capsules_open_date ON time_capsules(open_date) WHERE is_opened = false;
CREATE INDEX IF NOT EXISTS idx_time_capsules_creator ON time_capsules(creator_id);

-- -------------------------------------------------------
-- Bucket List
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_bucket_list_category ON bucket_list(couple_id, category);
CREATE INDEX IF NOT EXISTS idx_bucket_list_completed ON bucket_list(couple_id, completed_at DESC) WHERE is_completed = true;

-- -------------------------------------------------------
-- Destiny Readings
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_destiny_readings_year ON destiny_readings(couple_id, reading_year DESC);

-- -------------------------------------------------------
-- Daily Fortunes
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_daily_fortunes_unviewed_a ON daily_fortunes(couple_id, fortune_date DESC) WHERE viewed_by_a = false;
CREATE INDEX IF NOT EXISTS idx_daily_fortunes_unviewed_b ON daily_fortunes(couple_id, fortune_date DESC) WHERE viewed_by_b = false;

-- -------------------------------------------------------
-- Tarot Readings
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_tarot_readings_spread ON tarot_readings(couple_id, spread_type);

-- -------------------------------------------------------
-- Conflicts
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_conflicts_active ON conflicts(couple_id) WHERE status IN ('in_progress', 'judging');
CREATE INDEX IF NOT EXISTS idx_conflicts_initiator ON conflicts(initiator_id);

-- -------------------------------------------------------
-- Balance Games
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_balance_games_unanswered ON balance_games(couple_id, game_date)
  WHERE user_a_choice IS NULL OR user_b_choice IS NULL;

-- -------------------------------------------------------
-- Daily Missions
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_daily_missions_incomplete ON daily_missions(couple_id, mission_date)
  WHERE completed_at IS NULL;

-- -------------------------------------------------------
-- Relationship Reports
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_relationship_reports_type ON relationship_reports(couple_id, report_type);
CREATE INDEX IF NOT EXISTS idx_relationship_reports_unviewed ON relationship_reports(couple_id)
  WHERE viewed_by_a = false OR viewed_by_b = false;

-- -------------------------------------------------------
-- Subscriptions
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_subscriptions_platform ON subscriptions(platform, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_store_txn ON subscriptions(store_transaction_id);

-- -------------------------------------------------------
-- Usage Tracking
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_daily_usage_date ON daily_usage(usage_date DESC);
CREATE INDEX IF NOT EXISTS idx_monthly_usage_month ON monthly_usage(usage_month DESC);

-- -------------------------------------------------------
-- Currency Transactions
-- -------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_currency_transactions_date ON currency_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_currency_transactions_txn_type ON currency_transactions(user_id, transaction_type);
