-- ============================================================================
-- Migration 032: Row Level Security Policies
-- Enable RLS on all tables and define access policies
-- ============================================================================

-- -------------------------------------------------------
-- Enable RLS on ALL tables
-- -------------------------------------------------------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE pet_personalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE pet_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE pet_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE diaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE bucket_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE destiny_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_fortunes ENABLE ROW LEVEL SECURITY;
ALTER TABLE face_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE palm_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarot_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE mbti_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE conflict_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationship_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_currency ENABLE ROW LEVEL SECURITY;
ALTER TABLE currency_transactions ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------
-- PROFILES: read self + partner, update self only
-- -------------------------------------------------------
CREATE POLICY profiles_select ON profiles
  FOR SELECT USING (
    id = auth.uid()
    OR couple_id = get_my_couple_id()
  );

CREATE POLICY profiles_insert ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY profiles_update ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY profiles_delete ON profiles
  FOR DELETE USING (id = auth.uid());

-- -------------------------------------------------------
-- COUPLES: read/update if member, insert if creator
-- -------------------------------------------------------
CREATE POLICY couples_select ON couples
  FOR SELECT USING (
    user_a_id = auth.uid()
    OR user_b_id = auth.uid()
  );

CREATE POLICY couples_insert ON couples
  FOR INSERT WITH CHECK (user_a_id = auth.uid());

CREATE POLICY couples_update ON couples
  FOR UPDATE USING (
    user_a_id = auth.uid()
    OR user_b_id = auth.uid()
  );

CREATE POLICY couples_delete ON couples
  FOR DELETE USING (user_a_id = auth.uid());

-- -------------------------------------------------------
-- PET ITEMS: public read, no user write (admin-only catalog)
-- -------------------------------------------------------
CREATE POLICY pet_items_select ON pet_items
  FOR SELECT USING (true);

-- -------------------------------------------------------
-- USER ITEMS: user owns their items
-- -------------------------------------------------------
CREATE POLICY user_items_select ON user_items
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY user_items_insert ON user_items
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY user_items_delete ON user_items
  FOR DELETE USING (user_id = auth.uid());

-- -------------------------------------------------------
-- COUPLE-SCOPED TABLES (using get_my_couple_id())
-- Applies to: pets, pet_personalities, chat_messages,
--   pet_conversations, daily_questions, diaries, calendar_events,
--   photos, bucket_list, destiny_readings, daily_fortunes,
--   face_readings, palm_readings, tarot_readings, mbti_analyses,
--   conflicts, conflict_messages, balance_games, daily_missions,
--   relationship_reports
-- -------------------------------------------------------

-- PETS
CREATE POLICY pets_select ON pets
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY pets_insert ON pets
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

CREATE POLICY pets_update ON pets
  FOR UPDATE USING (couple_id = get_my_couple_id());

CREATE POLICY pets_delete ON pets
  FOR DELETE USING (couple_id = get_my_couple_id());

-- PET PERSONALITIES
CREATE POLICY pet_personalities_select ON pet_personalities
  FOR SELECT USING (
    pet_id IN (SELECT id FROM pets WHERE couple_id = get_my_couple_id())
  );

CREATE POLICY pet_personalities_insert ON pet_personalities
  FOR INSERT WITH CHECK (
    pet_id IN (SELECT id FROM pets WHERE couple_id = get_my_couple_id())
  );

CREATE POLICY pet_personalities_update ON pet_personalities
  FOR UPDATE USING (
    pet_id IN (SELECT id FROM pets WHERE couple_id = get_my_couple_id())
  );

-- CHAT MESSAGES
CREATE POLICY chat_messages_select ON chat_messages
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY chat_messages_insert ON chat_messages
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND sender_id = auth.uid()
  );

CREATE POLICY chat_messages_update ON chat_messages
  FOR UPDATE USING (couple_id = get_my_couple_id());

CREATE POLICY chat_messages_delete ON chat_messages
  FOR DELETE USING (
    couple_id = get_my_couple_id()
    AND sender_id = auth.uid()
  );

-- PET CONVERSATIONS
CREATE POLICY pet_conversations_select ON pet_conversations
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY pet_conversations_insert ON pet_conversations
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND user_id = auth.uid()
  );

-- DAILY QUESTIONS
CREATE POLICY daily_questions_select ON daily_questions
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY daily_questions_insert ON daily_questions
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

CREATE POLICY daily_questions_update ON daily_questions
  FOR UPDATE USING (couple_id = get_my_couple_id());

-- DIARIES
CREATE POLICY diaries_select ON diaries
  FOR SELECT USING (
    couple_id = get_my_couple_id()
    AND (is_shared = true OR author_id = auth.uid())
  );

CREATE POLICY diaries_insert ON diaries
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND author_id = auth.uid()
  );

CREATE POLICY diaries_update ON diaries
  FOR UPDATE USING (
    couple_id = get_my_couple_id()
    AND author_id = auth.uid()
  );

CREATE POLICY diaries_delete ON diaries
  FOR DELETE USING (
    couple_id = get_my_couple_id()
    AND author_id = auth.uid()
  );

-- CALENDAR EVENTS
CREATE POLICY calendar_events_select ON calendar_events
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY calendar_events_insert ON calendar_events
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND creator_id = auth.uid()
  );

CREATE POLICY calendar_events_update ON calendar_events
  FOR UPDATE USING (couple_id = get_my_couple_id());

CREATE POLICY calendar_events_delete ON calendar_events
  FOR DELETE USING (
    couple_id = get_my_couple_id()
    AND creator_id = auth.uid()
  );

-- PHOTOS
CREATE POLICY photos_select ON photos
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY photos_insert ON photos
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND uploader_id = auth.uid()
  );

CREATE POLICY photos_update ON photos
  FOR UPDATE USING (couple_id = get_my_couple_id());

CREATE POLICY photos_delete ON photos
  FOR DELETE USING (
    couple_id = get_my_couple_id()
    AND uploader_id = auth.uid()
  );

-- TIME CAPSULES: couple members can see their capsules exist,
-- but content columns should be filtered in the application layer.
-- The open_date check is enforced on UPDATE (to mark as opened).
CREATE POLICY time_capsules_select ON time_capsules
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY time_capsules_insert ON time_capsules
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND creator_id = auth.uid()
  );

CREATE POLICY time_capsules_update ON time_capsules
  FOR UPDATE USING (
    couple_id = get_my_couple_id()
    AND (is_opened = true OR open_date <= CURRENT_DATE)
  );

CREATE POLICY time_capsules_delete ON time_capsules
  FOR DELETE USING (
    couple_id = get_my_couple_id()
    AND creator_id = auth.uid()
  );

-- BUCKET LIST
CREATE POLICY bucket_list_select ON bucket_list
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY bucket_list_insert ON bucket_list
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND creator_id = auth.uid()
  );

CREATE POLICY bucket_list_update ON bucket_list
  FOR UPDATE USING (couple_id = get_my_couple_id());

CREATE POLICY bucket_list_delete ON bucket_list
  FOR DELETE USING (couple_id = get_my_couple_id());

-- DESTINY READINGS
CREATE POLICY destiny_readings_select ON destiny_readings
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY destiny_readings_insert ON destiny_readings
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

-- DAILY FORTUNES
CREATE POLICY daily_fortunes_select ON daily_fortunes
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY daily_fortunes_insert ON daily_fortunes
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

CREATE POLICY daily_fortunes_update ON daily_fortunes
  FOR UPDATE USING (couple_id = get_my_couple_id());

-- FACE READINGS
CREATE POLICY face_readings_select ON face_readings
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY face_readings_insert ON face_readings
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND user_id = auth.uid()
  );

-- PALM READINGS
CREATE POLICY palm_readings_select ON palm_readings
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY palm_readings_insert ON palm_readings
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND user_id = auth.uid()
  );

-- TAROT READINGS
CREATE POLICY tarot_readings_select ON tarot_readings
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY tarot_readings_insert ON tarot_readings
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND user_id = auth.uid()
  );

-- MBTI ANALYSES
CREATE POLICY mbti_analyses_select ON mbti_analyses
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY mbti_analyses_insert ON mbti_analyses
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

-- CONFLICTS
CREATE POLICY conflicts_select ON conflicts
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY conflicts_insert ON conflicts
  FOR INSERT WITH CHECK (
    couple_id = get_my_couple_id()
    AND initiator_id = auth.uid()
  );

CREATE POLICY conflicts_update ON conflicts
  FOR UPDATE USING (couple_id = get_my_couple_id());

-- CONFLICT MESSAGES
CREATE POLICY conflict_messages_select ON conflict_messages
  FOR SELECT USING (
    conflict_id IN (
      SELECT id FROM conflicts WHERE couple_id = get_my_couple_id()
    )
  );

CREATE POLICY conflict_messages_insert ON conflict_messages
  FOR INSERT WITH CHECK (
    conflict_id IN (
      SELECT id FROM conflicts WHERE couple_id = get_my_couple_id()
    )
    AND sender_id = auth.uid()
  );

-- BALANCE GAMES
CREATE POLICY balance_games_select ON balance_games
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY balance_games_insert ON balance_games
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

CREATE POLICY balance_games_update ON balance_games
  FOR UPDATE USING (couple_id = get_my_couple_id());

-- DAILY MISSIONS
CREATE POLICY daily_missions_select ON daily_missions
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY daily_missions_insert ON daily_missions
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

CREATE POLICY daily_missions_update ON daily_missions
  FOR UPDATE USING (couple_id = get_my_couple_id());

-- RELATIONSHIP REPORTS
CREATE POLICY relationship_reports_select ON relationship_reports
  FOR SELECT USING (couple_id = get_my_couple_id());

CREATE POLICY relationship_reports_insert ON relationship_reports
  FOR INSERT WITH CHECK (couple_id = get_my_couple_id());

CREATE POLICY relationship_reports_update ON relationship_reports
  FOR UPDATE USING (couple_id = get_my_couple_id());

-- -------------------------------------------------------
-- USER-SCOPED TABLES (user_id = auth.uid())
-- -------------------------------------------------------

-- SUBSCRIPTIONS
CREATE POLICY subscriptions_select ON subscriptions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY subscriptions_insert ON subscriptions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY subscriptions_update ON subscriptions
  FOR UPDATE USING (user_id = auth.uid());

-- DAILY USAGE
CREATE POLICY daily_usage_select ON daily_usage
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY daily_usage_insert ON daily_usage
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY daily_usage_update ON daily_usage
  FOR UPDATE USING (user_id = auth.uid());

-- MONTHLY USAGE
CREATE POLICY monthly_usage_select ON monthly_usage
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY monthly_usage_insert ON monthly_usage
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY monthly_usage_update ON monthly_usage
  FOR UPDATE USING (user_id = auth.uid());

-- USER CURRENCY
CREATE POLICY user_currency_select ON user_currency
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY user_currency_insert ON user_currency
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY user_currency_update ON user_currency
  FOR UPDATE USING (user_id = auth.uid());

-- CURRENCY TRANSACTIONS
CREATE POLICY currency_transactions_select ON currency_transactions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY currency_transactions_insert ON currency_transactions
  FOR INSERT WITH CHECK (user_id = auth.uid());
