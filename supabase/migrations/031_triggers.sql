-- ============================================================================
-- Migration 031: Triggers
-- Business logic triggers for automation and data consistency
-- ============================================================================

-- -------------------------------------------------------
-- 1. Auto-create profile on auth.users INSERT
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name, email, birth_date)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'New User'),
    NEW.email,
    COALESCE(
      (NEW.raw_user_meta_data->>'birth_date')::date,
      CURRENT_DATE
    )
  );

  -- Initialize currency wallet
  INSERT INTO user_currency (user_id, coins, gems)
  VALUES (NEW.id, 100, 5);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- -------------------------------------------------------
-- 2. Couple completion: when user_b joins, update both profiles
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_couple_linked()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire when user_b_id changes from NULL to a value
  IF OLD.user_b_id IS NULL AND NEW.user_b_id IS NOT NULL THEN
    -- Set couple status to active
    NEW.status := 'active';
    NEW.linked_at := now();

    -- Update both profiles with couple_id
    UPDATE profiles SET couple_id = NEW.id WHERE id = NEW.user_a_id;
    UPDATE profiles SET couple_id = NEW.id WHERE id = NEW.user_b_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_couple_linked
  BEFORE UPDATE ON couples
  FOR EACH ROW
  EXECUTE FUNCTION handle_couple_linked();

-- -------------------------------------------------------
-- 3. Stats counter: increment chat count on new message
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_chat_message_insert()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE couples
  SET total_chat_count = total_chat_count + 1,
      last_activity_at = now()
  WHERE id = NEW.couple_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_chat_message_insert
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION handle_chat_message_insert();

-- -------------------------------------------------------
-- 4. Stats counter: decrement chat count on message delete
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_chat_message_delete()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE couples
  SET total_chat_count = GREATEST(total_chat_count - 1, 0)
  WHERE id = OLD.couple_id;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_chat_message_delete
  AFTER DELETE ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION handle_chat_message_delete();

-- -------------------------------------------------------
-- 5. Stats counter: increment diary count
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_diary_insert()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE couples
  SET total_diary_count = total_diary_count + 1,
      last_activity_at = now()
  WHERE id = NEW.couple_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_diary_insert
  AFTER INSERT ON diaries
  FOR EACH ROW
  EXECUTE FUNCTION handle_diary_insert();

-- -------------------------------------------------------
-- 6. Stats counter: decrement diary count
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_diary_delete()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE couples
  SET total_diary_count = GREATEST(total_diary_count - 1, 0)
  WHERE id = OLD.couple_id;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_diary_delete
  AFTER DELETE ON diaries
  FOR EACH ROW
  EXECUTE FUNCTION handle_diary_delete();

-- -------------------------------------------------------
-- 7. Stats counter: increment conflict count
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_conflict_insert()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE couples
  SET total_conflict_count = total_conflict_count + 1
  WHERE id = NEW.couple_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_conflict_insert
  AFTER INSERT ON conflicts
  FOR EACH ROW
  EXECUTE FUNCTION handle_conflict_insert();

-- -------------------------------------------------------
-- 8. Stats counter: decrement conflict count
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_conflict_delete()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE couples
  SET total_conflict_count = GREATEST(total_conflict_count - 1, 0)
  WHERE id = OLD.couple_id;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_conflict_delete
  AFTER DELETE ON conflicts
  FOR EACH ROW
  EXECUTE FUNCTION handle_conflict_delete();

-- -------------------------------------------------------
-- 9. Currency transaction processing: atomic balance update
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION process_currency_transaction()
RETURNS TRIGGER AS $$
DECLARE
  current_balance INT;
  new_balance INT;
BEGIN
  -- Lock the row for atomic update
  IF NEW.currency_type = 'coin' THEN
    SELECT coins INTO current_balance
    FROM user_currency
    WHERE user_id = NEW.user_id
    FOR UPDATE;

    new_balance := current_balance + NEW.amount;

    IF new_balance < 0 THEN
      RAISE EXCEPTION 'Insufficient coins. Current: %, Attempted: %', current_balance, NEW.amount;
    END IF;

    UPDATE user_currency
    SET coins = new_balance,
        lifetime_coins = CASE WHEN NEW.amount > 0
          THEN lifetime_coins + NEW.amount
          ELSE lifetime_coins
        END
    WHERE user_id = NEW.user_id;

    NEW.balance_after := new_balance;

  ELSIF NEW.currency_type = 'gem' THEN
    SELECT gems INTO current_balance
    FROM user_currency
    WHERE user_id = NEW.user_id
    FOR UPDATE;

    new_balance := current_balance + NEW.amount;

    IF new_balance < 0 THEN
      RAISE EXCEPTION 'Insufficient gems. Current: %, Attempted: %', current_balance, NEW.amount;
    END IF;

    UPDATE user_currency
    SET gems = new_balance,
        lifetime_gems = CASE WHEN NEW.amount > 0
          THEN lifetime_gems + NEW.amount
          ELSE lifetime_gems
        END
    WHERE user_id = NEW.user_id;

    NEW.balance_after := new_balance;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_currency_transaction
  BEFORE INSERT ON currency_transactions
  FOR EACH ROW
  EXECUTE FUNCTION process_currency_transaction();

-- -------------------------------------------------------
-- 10. Pet experience gain on couple activity
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION grant_pet_experience()
RETURNS TRIGGER AS $$
DECLARE
  v_couple_id UUID;
  v_exp_gain INT;
  v_current_exp INT;
  v_current_level INT;
  v_new_exp INT;
  v_new_level INT;
  v_new_stage pet_stage;
BEGIN
  -- Determine couple_id from the triggering table
  v_couple_id := NEW.couple_id;
  v_exp_gain := 5;  -- base experience per activity

  -- Vary exp by activity type
  IF TG_TABLE_NAME = 'chat_messages' THEN
    v_exp_gain := 2;
  ELSIF TG_TABLE_NAME = 'diaries' THEN
    v_exp_gain := 15;
  ELSIF TG_TABLE_NAME = 'photos' THEN
    v_exp_gain := 10;
  ELSIF TG_TABLE_NAME = 'daily_questions' THEN
    v_exp_gain := 8;
  END IF;

  -- Get current pet stats
  SELECT experience, level INTO v_current_exp, v_current_level
  FROM pets
  WHERE couple_id = v_couple_id;

  -- If no pet exists, do nothing
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  v_new_exp := v_current_exp + v_exp_gain;
  -- Level up formula: 100 * level^1.5 exp needed per level
  v_new_level := v_current_level;

  WHILE v_new_exp >= (100 * power(v_new_level, 1.5))::int LOOP
    v_new_exp := v_new_exp - (100 * power(v_new_level, 1.5))::int;
    v_new_level := v_new_level + 1;
  END LOOP;

  -- Determine stage based on level
  v_new_stage := CASE
    WHEN v_new_level >= 50 THEN 'special'::pet_stage
    WHEN v_new_level >= 30 THEN 'adult'::pet_stage
    WHEN v_new_level >= 15 THEN 'teen'::pet_stage
    WHEN v_new_level >= 5  THEN 'baby'::pet_stage
    ELSE 'egg'::pet_stage
  END;

  UPDATE pets
  SET experience = v_new_exp,
      level = v_new_level,
      stage = v_new_stage
  WHERE couple_id = v_couple_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach pet experience triggers to activity tables
CREATE TRIGGER on_chat_pet_exp
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION grant_pet_experience();

CREATE TRIGGER on_diary_pet_exp
  AFTER INSERT ON diaries
  FOR EACH ROW
  EXECUTE FUNCTION grant_pet_experience();

CREATE TRIGGER on_photo_pet_exp
  AFTER INSERT ON photos
  FOR EACH ROW
  EXECUTE FUNCTION grant_pet_experience();

CREATE TRIGGER on_daily_question_pet_exp
  AFTER INSERT ON daily_questions
  FOR EACH ROW
  EXECUTE FUNCTION grant_pet_experience();
