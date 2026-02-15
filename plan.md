# Technical Architecture & Feature Specification v1.0

---

## 1. System Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                        Client (Expo)                         │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌─────────────────┐  │
│  │ Expo    │ │ Zustand  │ │ i18next  │ │ RevenueCat SDK │  │
│  │ Router  │ │ Store    │ │          │ │                 │  │
│  └────┬────┘ └────┬─────┘ └────┬─────┘ └────────┬────────┘  │
│       └───────────┴────────────┴─────────────────┘           │
│                           │                                   │
│  ┌────────────────────────┴──────────────────────────────┐   │
│  │              Supabase Client SDK                       │   │
│  │  (Auth / Realtime / Storage / PostgREST / Edge Fn)    │   │
│  └────────────────────────┬──────────────────────────────┘   │
└───────────────────────────┼──────────────────────────────────┘
                            │ HTTPS / WSS
┌───────────────────────────┼──────────────────────────────────┐
│                     Supabase Cloud                            │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌───────────────┐  │
│  │ Auth     │ │ Realtime │ │ Storage   │ │ Edge          │  │
│  │ (GoTrue)│ │ (Phoenix)│ │ (S3)      │ │ Functions     │  │
│  └────┬─────┘ └────┬─────┘ └─────┬─────┘ └──────┬────────┘  │
│       └─────────────┴─────────────┘              │           │
│  ┌────────────────────────────────────┐          │           │
│  │         PostgreSQL                  │          │           │
│  │  (RLS enabled, all tables)         │          │           │
│  └────────────────────────────────────┘          │           │
└──────────────────────────────────────────────────┼───────────┘
                                                   │
                            ┌──────────────────────┴───────┐
                            │       External APIs           │
                            │  ┌─────────┐ ┌─────────────┐ │
                            │  │ Claude  │ │ Google      │ │
                            │  │ API     │ │ Places API  │ │
                            │  └─────────┘ └─────────────┘ │
                            │  ┌─────────┐ ┌─────────────┐ │
                            │  │ FCM     │ │ RevenueCat  │ │
                            │  │         │ │ Backend     │ │
                            │  └─────────┘ └─────────────┘ │
                            └──────────────────────────────┘
```

### Core Principle

* **모든 AI 호출은 Supabase Edge Function을 통해** — 클라이언트에서 직접 Claude API 호출 금지 (API Key 보호, 비용 제어, 로깅)
* **모든 데이터 접근은 RLS(Row Level Security)로** — 커플 단위 데이터 격리
* **Realtime은 최소화** — 푸시 알림 + 폴링 우선, Realtime은 채팅/갈등판결 등 진짜 필요한 곳만

---

## 2. Tech Stack Detail

### 2-1. Frontend

| Package                      | Version | Purpose                           |
| ---------------------------- | ------- | --------------------------------- |
| expo                         | ~52     | Core framework                    |
| expo-router                  | v4      | File-based routing                |
| zustand                      | ^5      | Global state management           |
| @tanstack/react-query        | ^5      | Server state, caching, sync       |
| i18next                      | ^24     | i18n framework                    |
| react-i18next                | ^15     | React bindings for i18n           |
| expo-localization            | ~16     | Device locale detection           |
| @supabase/supabase-js        | ^2      | Supabase client                   |
| react-native-purchases       | ^8      | RevenueCat SDK                    |
| expo-camera                  | ~16     | Face/Palm reading camera          |
| expo-image-picker            | ~16     | Photo selection                   |
| expo-notifications           | ~0.29   | Push notification handling        |
| expo-secure-store            | ~14     | Secure token storage              |
| expo-haptics                 | ~14     | Haptic feedback (pet interaction) |
| react-native-reanimated      | ^3      | Animations (pet, tarot, etc.)     |
| react-native-gesture-handler | ^2      | Gesture (pet touch, card swipe)   |
| lottie-react-native          | ^7      | Lottie animations (pet)           |
| date-fns                     | ^4      | Date manipulation                 |
| date-fns-tz                  | ^3      | Timezone handling                 |
| zod                          | ^3      | Runtime type validation           |

### 2-2. Backend (Supabase)

| Component                    | Purpose                                   |
| ---------------------------- | ----------------------------------------- |
| PostgreSQL 15+               | Primary database                          |
| PostgREST                    | Auto-generated REST API from DB schema    |
| GoTrue                       | Auth (email, Google, Apple OAuth)         |
| Realtime                     | WebSocket pub/sub (chat, conflict)        |
| Storage                      | Photo album, profile images               |
| Edge Functions (Deno)        | AI proxy, business logic, cron jobs       |
| pg_cron                      | Scheduled jobs (daily fortune generation) |
| pgvector (optional, Phase 3) | AI embedding search for diary/chat        |

### 2-3. External Services

| Service                  | Purpose                   | Pricing                       |
| ------------------------ | ------------------------- | ----------------------------- |
| Claude API (Sonnet 4)    | All AI features           | Per token                     |
| Claude API (Haiku 4)     | Simple responses, caching | Per token (cheaper)           |
| Firebase Cloud Messaging | Push notifications        | Free                          |
| RevenueCat               | Subscription management   | Free under $2.5K MRR, then 1% |
| Google Places API        | Date recommendation       | $17/1000 requests             |
| Mixpanel                 | Analytics                 | Free tier 20M events/mo       |
| Sentry                   | Error tracking            | Free tier                     |

---

## 3. Authentication & Authorization

### 3-1. Auth Flow

```
Client                    Supabase Auth              Database
  │                           │                         │
  ├─ signInWithOAuth ────────►│                         │
  │  (Google / Apple)         │                         │
  │                           ├─ Create/Get user ──────►│
  │                           │                         │
  │◄─ Session (JWT) ─────────┤                         │
  │                           │                         │
  ├─ On first login ─────────►│                         │
  │  check profiles table     │◄── RLS check ──────────┤
  │                           │                         │
  │  if no profile:           │                         │
  ├─ INSERT profiles ────────►│── INSERT + trigger ────►│
  │  (name, birthdate, etc)   │   (auto-create pet_id) │
  │                           │                         │
```

### 3-2. Auth Providers

```typescript
// supabase auth config
{
  providers: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      // expo-auth-session으로 OAuth flow 처리
    },
    apple: {
      // iOS only, Apple Sign In requirement
    },
    email: {
      // OTP (magic link) — 비밀번호 없음
      // 이메일 인증 필수
    }
  },
  // JWT expiry: 1 hour
  // Refresh token: 30 days
}
```

### 3-3. Row Level Security (RLS) Policy Pattern

모든 테이블에 적용되는 기본 패턴:

```sql
-- 사용자는 자기 couple의 데이터만 접근 가능
CREATE POLICY "couple_isolation" ON diaries
  FOR ALL
  USING (
    couple_id = (
      SELECT couple_id FROM profiles
      WHERE id = auth.uid()
    )
  );

-- 프로필은 본인 것만 수정, 같은 커플 것은 읽기만
CREATE POLICY "profile_read_couple" ON profiles
  FOR SELECT
  USING (
    couple_id = (
      SELECT couple_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "profile_update_self" ON profiles
  FOR UPDATE
  USING (id = auth.uid());
```

---

## 4. Database Schema (Complete)

### 4-1. Core Tables

```sql
------------------------------------------------------------
-- PROFILES
------------------------------------------------------------
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  couple_id UUID REFERENCES couples(id),
  
  -- Basic Info
  display_name TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  
  -- Birth Data (for BaZi/Destiny)
  birth_date DATE NOT NULL,
  birth_time TIME,                    -- NULL if unknown
  birth_time_known BOOLEAN DEFAULT false,
  birth_timezone TEXT,                -- e.g. 'Asia/Seoul', 'America/New_York'
  gender TEXT CHECK (gender IN ('male', 'female', 'non-binary', 'prefer_not_to_say')),
  
  -- Preferences
  mbti TEXT CHECK (char_length(mbti) = 4),  -- e.g. 'INFP'
  language TEXT DEFAULT 'en',         -- ISO 639-1
  timezone TEXT DEFAULT 'UTC',        -- User's current timezone
  
  -- Notification
  fcm_token TEXT,
  notification_enabled BOOLEAN DEFAULT true,
  notification_morning BOOLEAN DEFAULT true,   -- Daily fortune push
  notification_evening BOOLEAN DEFAULT true,   -- Daily question push
  
  -- Subscription
  is_premium BOOLEAN DEFAULT false,
  premium_expires_at TIMESTAMPTZ,
  
  -- Meta
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  last_active_at TIMESTAMPTZ DEFAULT now(),
  onboarding_completed BOOLEAN DEFAULT false
);

------------------------------------------------------------
-- COUPLES
------------------------------------------------------------
CREATE TABLE couples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Linking
  invite_code TEXT UNIQUE NOT NULL,   -- 6-digit alphanumeric
  user_a_id UUID REFERENCES profiles(id),
  user_b_id UUID REFERENCES profiles(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'disconnected')),
  
  -- Anniversary
  anniversary_date DATE,              -- 만난 날
  
  -- Couple Stats (denormalized for performance)
  total_diary_count INT DEFAULT 0,
  total_conflict_count INT DEFAULT 0,
  total_chat_count INT DEFAULT 0,
  streak_days INT DEFAULT 0,          -- 연속 활동 일수
  last_activity_at TIMESTAMPTZ,
  
  -- Meta
  created_at TIMESTAMPTZ DEFAULT now(),
  linked_at TIMESTAMPTZ               -- 커플 연결 완료 시점
);

-- Invite code generator trigger
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS TRIGGER AS $$
BEGIN
  NEW.invite_code := upper(substr(md5(random()::text), 1, 6));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_invite_code
  BEFORE INSERT ON couples
  FOR EACH ROW EXECUTE FUNCTION generate_invite_code();
```

### 4-2. Pet System Tables

```sql
------------------------------------------------------------
-- PETS
------------------------------------------------------------
CREATE TABLE pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  -- Identity
  name TEXT NOT NULL,
  species TEXT NOT NULL,               -- 'penguin', 'cat', 'bunny', 'fox', 'dragon'
  
  -- Growth
  stage TEXT DEFAULT 'egg' CHECK (stage IN ('egg', 'baby', 'teen', 'adult', 'special')),
  experience INT DEFAULT 0,
  level INT DEFAULT 1,
  
  -- Status (0~100)
  hunger INT DEFAULT 80,
  mood INT DEFAULT 80,
  energy INT DEFAULT 80,
  
  -- Appearance
  equipped_items JSONB DEFAULT '[]',   -- [{item_id, slot}]
  background_id UUID,
  home_items JSONB DEFAULT '[]',
  
  -- Meta
  hatched_at TIMESTAMPTZ,
  last_fed_at TIMESTAMPTZ,
  last_played_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- PET PERSONALITY (AI 성격 시스템)
------------------------------------------------------------
CREATE TABLE pet_personalities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  
  -- Personality Axes (0.0 ~ 1.0)
  warmth FLOAT DEFAULT 0.5,           -- 차가운(0) ↔ 따뜻한(1)
  humor FLOAT DEFAULT 0.5,            -- 진지한(0) ↔ 유머러스(1)
  energy_level FLOAT DEFAULT 0.5,     -- 차분한(0) ↔ 활발한(1)
  empathy FLOAT DEFAULT 0.5,          -- 논리적(0) ↔ 공감적(1)
  sass FLOAT DEFAULT 0.3,             -- 순한(0) ↔ 까칠한(1)
  curiosity FLOAT DEFAULT 0.5,        -- 무관심(0) ↔ 호기심(1)
  mystical FLOAT DEFAULT 0.5,         -- 현실적(0) ↔ 신비로운(1)
  
  -- Speaking Style
  emoji_frequency FLOAT DEFAULT 0.5,  -- 이모지 사용 빈도
  sentence_length TEXT DEFAULT 'medium' CHECK (sentence_length IN ('short', 'medium', 'long')),
  formality FLOAT DEFAULT 0.3,        -- 캐주얼(0) ↔ 포멀(1)
  
  -- Learned Patterns (AI가 축적)
  couple_dynamics_summary TEXT,        -- "이 커플은 대화가 많고 유머러스한 편. A는 감정 표현이 직접적이고 B는 내향적"
  common_topics JSONB DEFAULT '[]',   -- ["travel", "food", "career"]
  conflict_patterns TEXT,             -- "주로 가사분담과 시간 관리로 갈등. A가 먼저 화해 시도하는 편"
  emotional_patterns TEXT,            -- "주말에 함께 활동 후 감정 상태가 좋아짐"
  
  -- Update tracking
  interaction_count INT DEFAULT 0,    -- 총 인터랙션 횟수
  last_personality_update TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- PET ITEMS (꾸미기 아이템)
------------------------------------------------------------
CREATE TABLE pet_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name TEXT NOT NULL,
  name_i18n JSONB DEFAULT '{}',       -- {"en": "Santa Hat", "ko": "산타 모자", "ja": "サンタ帽子"}
  description TEXT,
  description_i18n JSONB DEFAULT '{}',
  
  category TEXT NOT NULL CHECK (category IN (
    'hat', 'clothes', 'accessory', 'shoes',
    'background', 'home_furniture', 'home_decoration'
  )),
  slot TEXT,                           -- 'head', 'body', 'feet', 'bg', etc.
  
  rarity TEXT DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  
  -- Acquisition
  price_type TEXT CHECK (price_type IN ('coin', 'gem', 'iap', 'reward', 'event')),
  price_amount INT,
  iap_product_id TEXT,                -- RevenueCat product ID
  
  -- Availability
  is_available BOOLEAN DEFAULT true,
  event_id TEXT,                      -- NULL = always available
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  
  -- Asset
  image_url TEXT NOT NULL,
  preview_url TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- USER OWNED ITEMS
------------------------------------------------------------
CREATE TABLE user_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  item_id UUID NOT NULL REFERENCES pet_items(id),
  acquired_at TIMESTAMPTZ DEFAULT now(),
  acquisition_method TEXT,             -- 'purchase', 'reward', 'event', 'gift'
  
  UNIQUE(user_id, item_id)
);
```

### 4-3. Communication Tables

```sql
------------------------------------------------------------
-- PET CONVERSATIONS (AI 펫 대화)
------------------------------------------------------------
CREATE TABLE pet_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  pet_id UUID NOT NULL REFERENCES pets(id),
  user_id UUID NOT NULL REFERENCES profiles(id),  -- 누가 말걸었는지
  
  -- Conversation
  session_id UUID NOT NULL,            -- 대화 세션 그룹핑
  role TEXT NOT NULL CHECK (role IN ('user', 'pet')),
  content TEXT NOT NULL,
  
  -- AI Meta
  model_used TEXT,                     -- 'sonnet-4', 'haiku-4'
  tokens_input INT,
  tokens_output INT,
  
  -- Context used
  context_snapshot JSONB,              -- 이 응답에 사용된 컨텍스트 요약 (디버깅용)
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for session grouping
CREATE INDEX idx_pet_conv_session ON pet_conversations(session_id, created_at);
CREATE INDEX idx_pet_conv_couple ON pet_conversations(couple_id, created_at DESC);

------------------------------------------------------------
-- COUPLE CHAT (커플 채팅 — Phase 2)
------------------------------------------------------------
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  
  -- Content
  content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'image', 'voice', 'pet_interjection')),
  content TEXT,
  media_url TEXT,                      -- Storage path for image/voice
  
  -- Status
  read_at TIMESTAMPTZ,                -- 상대방이 읽은 시간
  
  -- AI (펫 끼어들기용)
  is_pet_message BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Realtime subscription용
CREATE INDEX idx_chat_couple ON chat_messages(couple_id, created_at DESC);

------------------------------------------------------------
-- DAILY QUESTIONS (1일 1질문)
------------------------------------------------------------
CREATE TABLE daily_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  -- Question
  question_text TEXT NOT NULL,
  question_text_i18n JSONB DEFAULT '{}',
  category TEXT CHECK (category IN (
    'emotions', 'memories', 'future', 'values',
    'daily', 'spicy', 'deep', 'fun'
  )),
  
  -- Answers
  answer_a_user_id UUID REFERENCES profiles(id),
  answer_a_text TEXT,
  answer_a_at TIMESTAMPTZ,
  
  answer_b_user_id UUID REFERENCES profiles(id),
  answer_b_text TEXT,
  answer_b_at TIMESTAMPTZ,
  
  -- Pet Comment (양쪽 답변 후 생성)
  pet_comment TEXT,
  
  -- AI Generation
  is_ai_generated BOOLEAN DEFAULT false,  -- true면 AI 맞춤 질문
  generation_context TEXT,                 -- 왜 이 질문을 생성했는지
  
  question_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX idx_daily_q_couple_date ON daily_questions(couple_id, question_date);
```

### 4-4. Record/Memory Tables

```sql
------------------------------------------------------------
-- DIARIES (커플 다이어리)
------------------------------------------------------------
CREATE TABLE diaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id),
  
  -- Content
  title TEXT,
  content TEXT NOT NULL,
  mood TEXT CHECK (mood IN (
    'happy', 'loved', 'excited', 'grateful', 'calm',
    'sad', 'angry', 'anxious', 'tired', 'neutral'
  )),
  
  -- Media
  photo_urls JSONB DEFAULT '[]',       -- ["storage/path1.jpg", ...]
  
  -- AI Analysis
  ai_sentiment FLOAT,                 -- -1.0 (negative) ~ 1.0 (positive)
  ai_summary TEXT,                    -- 한줄 요약
  ai_tags JSONB DEFAULT '[]',         -- ["date", "travel", "anniversary"]
  
  -- Pet Response
  pet_comment TEXT,                   -- 펫의 코멘트
  
  -- Visibility
  is_shared BOOLEAN DEFAULT true,     -- false면 작성자만 볼 수 있음
  
  diary_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- CALENDAR EVENTS
------------------------------------------------------------
CREATE TABLE calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES profiles(id),
  
  title TEXT NOT NULL,
  description TEXT,
  
  -- DateTime
  event_date DATE NOT NULL,
  event_time TIME,
  is_all_day BOOLEAN DEFAULT true,
  
  -- Recurrence
  is_recurring BOOLEAN DEFAULT false,
  recurrence_type TEXT CHECK (recurrence_type IN ('yearly', 'monthly', 'weekly')),
  
  -- Type
  event_type TEXT DEFAULT 'general' CHECK (event_type IN (
    'anniversary', 'birthday', 'dday', 'date',
    'general', 'reminder', 'milestone'
  )),
  
  -- D-day
  is_dday BOOLEAN DEFAULT false,
  dday_count_type TEXT CHECK (dday_count_type IN ('count_up', 'count_down')),
  show_on_widget BOOLEAN DEFAULT false,
  
  -- Notification
  remind_before_minutes INT,          -- NULL = no reminder
  
  color TEXT DEFAULT '#FF6B6B',
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- PHOTOS (사진 앨범)
------------------------------------------------------------
CREATE TABLE photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  uploader_id UUID NOT NULL REFERENCES profiles(id),
  
  -- File
  storage_path TEXT NOT NULL,          -- Supabase Storage path
  thumbnail_path TEXT,
  
  -- Metadata
  width INT,
  height INT,
  file_size INT,                       -- bytes
  
  -- AI Tags
  ai_tags JSONB DEFAULT '[]',
  ai_description TEXT,
  
  -- Location (optional)
  latitude FLOAT,
  longitude FLOAT,
  location_name TEXT,
  
  -- Link to diary/event
  diary_id UUID REFERENCES diaries(id),
  event_id UUID REFERENCES calendar_events(id),
  
  taken_at TIMESTAMPTZ,                -- EXIF date if available
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- TIME CAPSULES
------------------------------------------------------------
CREATE TABLE time_capsules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES profiles(id),
  
  -- Content (encrypted at rest)
  content_text TEXT,
  photo_urls JSONB DEFAULT '[]',
  voice_url TEXT,
  
  -- Schedule
  open_date DATE NOT NULL,             -- 이 날짜에 열림
  is_opened BOOLEAN DEFAULT false,
  opened_at TIMESTAMPTZ,
  
  -- Notification
  notify_on_open BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- BUCKET LIST
------------------------------------------------------------
CREATE TABLE bucket_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES profiles(id),
  
  title TEXT NOT NULL,
  description TEXT,
  category TEXT CHECK (category IN (
    'travel', 'food', 'experience', 'milestone', 'challenge', 'other'
  )),
  
  -- Completion
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  completion_photo_url TEXT,
  completion_note TEXT,
  
  -- Link
  diary_id UUID REFERENCES diaries(id), -- 완료 시 다이어리 자동 연동
  
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 4-5. Mystic Layer Tables

```sql
------------------------------------------------------------
-- DESTINY READINGS (사주/BaZi 궁합)
------------------------------------------------------------
CREATE TABLE destiny_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  -- Input (BaZi 계산 원본)
  user_a_pillars JSONB NOT NULL,       -- {year: {stem, branch}, month: {...}, day: {...}, hour: {...}}
  user_b_pillars JSONB NOT NULL,
  user_a_elements JSONB NOT NULL,      -- {wood: 2, fire: 1, earth: 0, metal: 3, water: 2}
  user_b_elements JSONB NOT NULL,
  
  -- Result
  compatibility_score INT,             -- 0~100
  overall_reading TEXT NOT NULL,        -- AI generated full reading
  
  -- Detailed Sections
  element_analysis TEXT,               -- 오행 상성/상극 분석
  strengths TEXT,                      -- 커플 강점
  challenges TEXT,                     -- 주의사항
  yearly_forecast TEXT,                -- 올해 커플운
  monthly_forecasts JSONB,             -- [{month: 1, forecast: "..."}, ...]
  caution_periods JSONB,               -- [{from: "2026-03", to: "2026-05", reason: "..."}]
  advice TEXT,                         -- AI 종합 조언
  
  -- Comparison with Western
  western_comparison TEXT,             -- 서양 별자리와 비교 설명
  
  -- Reading language
  language TEXT DEFAULT 'en',
  
  -- Version (연간 갱신)
  reading_year INT NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX idx_destiny_couple_year ON destiny_readings(couple_id, reading_year);

------------------------------------------------------------
-- DAILY FORTUNES (일일 커플운)
------------------------------------------------------------
CREATE TABLE daily_fortunes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  -- Fortune Content
  fortune_date DATE NOT NULL,
  
  -- Basic (free)
  summary TEXT NOT NULL,               -- 한줄 요약
  overall_score INT,                   -- 1~5 별점
  lucky_color TEXT,
  lucky_number INT,
  emoji TEXT,                          -- 오늘의 이모지
  
  -- Detailed (premium)
  detailed_reading TEXT,               -- 상세 풀이
  love_score INT,                      -- 1~5
  communication_score INT,             -- 1~5
  activity_score INT,                  -- 1~5
  advice TEXT,                         -- 오늘의 조언
  element_energy TEXT,                 -- "Metal energy dominant today"
  
  -- Generation
  model_used TEXT,
  language TEXT DEFAULT 'en',
  
  -- User interaction
  viewed_by_a BOOLEAN DEFAULT false,
  viewed_by_b BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX idx_fortune_couple_date ON daily_fortunes(couple_id, fortune_date);

------------------------------------------------------------
-- FACE READINGS (관상)
------------------------------------------------------------
CREATE TABLE face_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),  -- 누구 얼굴인지
  
  -- Input (이미지는 서버에 저장하지 않음 — 프라이버시)
  -- 분석 결과만 저장
  
  -- Results
  personality_traits JSONB,            -- [{trait: "Natural Leader", description: "..."}, ...]
  relationship_style TEXT,             -- 연애 스타일 분석
  compatibility_note TEXT,             -- 커플 관상 궁합 (파트너 데이터 있으면)
  
  overall_reading TEXT,                -- 전체 리딩
  
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- PALM READINGS (손금)
------------------------------------------------------------
CREATE TABLE palm_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),
  
  -- Results
  heart_line TEXT,                     -- 감정선 분석
  head_line TEXT,                      -- 두뇌선 분석
  life_line TEXT,                      -- 생명선 분석
  fate_line TEXT,                      -- 운명선 분석
  love_line_detail TEXT,               -- 사랑 관련 상세
  
  relationship_prediction TEXT,        -- 관계 예측
  compatibility_note TEXT,             -- 커플 손금 궁합
  
  overall_reading TEXT,
  
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- TAROT READINGS
------------------------------------------------------------
CREATE TABLE tarot_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),
  
  -- Cards Drawn
  spread_type TEXT NOT NULL CHECK (spread_type IN (
    'single', 'three_card', 'couple_spread', 'celtic_cross'
  )),
  cards JSONB NOT NULL,                -- [{position: "past", card: "The Lovers", reversed: false}, ...]
  
  -- Reading
  individual_readings JSONB,           -- 각 카드별 해석
  overall_reading TEXT NOT NULL,        -- 종합 리딩
  couple_advice TEXT,                  -- 커플 조언
  
  language TEXT DEFAULT 'en',
  reading_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- MBTI ANALYSIS
------------------------------------------------------------
CREATE TABLE mbti_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  user_a_mbti TEXT NOT NULL,
  user_b_mbti TEXT NOT NULL,
  
  -- BaZi + MBTI 융합 분석
  combined_analysis TEXT,              -- 동양+서양 융합 분석
  communication_guide TEXT,            -- 소통 가이드
  conflict_patterns TEXT,              -- 예상 갈등 패턴
  growth_opportunities TEXT,           -- 성장 포인트
  
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 4-6. Conflict & Social Tables

```sql
------------------------------------------------------------
-- CONFLICTS (갈등 판결)
------------------------------------------------------------
CREATE TABLE conflicts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  initiator_id UUID NOT NULL REFERENCES profiles(id),
  
  -- Status
  status TEXT DEFAULT 'in_progress' CHECK (status IN (
    'in_progress',   -- 양쪽 의견 수집 중
    'judging',       -- AI 판결 중
    'resolved',      -- 판결 완료
    'retrial'        -- 재심 요청됨
  )),
  
  -- Topic
  topic TEXT NOT NULL,                 -- 갈등 주제 요약
  category TEXT CHECK (category IN (
    'chores', 'communication', 'time', 'money',
    'jealousy', 'family', 'future', 'lifestyle', 'other'
  )),
  
  -- Verdict
  verdict_text TEXT,                   -- AI 판결문
  verdict_summary TEXT,                -- 한줄 요약
  verdict_winner TEXT CHECK (verdict_winner IN ('user_a', 'user_b', 'both', 'neither')),
  user_a_analysis TEXT,                -- A 입장 분석
  user_b_analysis TEXT,                -- B 입장 분석
  resolution_suggestion TEXT,          -- 해결 제안
  
  -- Context used
  past_conflicts_referenced JSONB DEFAULT '[]',  -- 참조된 과거 갈등 ID 목록
  personality_context_used BOOLEAN DEFAULT false,
  destiny_context_used BOOLEAN DEFAULT false,
  
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

------------------------------------------------------------
-- CONFLICT MESSAGES (갈등 채팅)
------------------------------------------------------------
CREATE TABLE conflict_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conflict_id UUID NOT NULL REFERENCES conflicts(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  
  role TEXT NOT NULL CHECK (role IN ('user', 'pet')),  -- pet = AI 중재/질문
  content TEXT NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- BALANCE GAMES
------------------------------------------------------------
CREATE TABLE balance_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  -- Question
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  category TEXT CHECK (category IN ('fun', 'deep', 'spicy', 'lifestyle', 'hypothetical')),
  is_ai_generated BOOLEAN DEFAULT false,
  
  -- Answers
  user_a_choice TEXT CHECK (user_a_choice IN ('a', 'b')),
  user_a_answered_at TIMESTAMPTZ,
  user_b_choice TEXT CHECK (user_b_choice IN ('a', 'b')),
  user_b_answered_at TIMESTAMPTZ,
  
  -- Pet comment
  pet_comment TEXT,                    -- 둘 다 답변 후
  
  game_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- DAILY MISSIONS
------------------------------------------------------------
CREATE TABLE daily_missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  -- Mission
  title TEXT NOT NULL,
  title_i18n JSONB DEFAULT '{}',
  description TEXT,
  description_i18n JSONB DEFAULT '{}',
  mission_type TEXT CHECK (mission_type IN (
    'photo', 'message', 'call', 'activity', 'surprise', 'reflection'
  )),
  
  -- AI Customization
  is_ai_generated BOOLEAN DEFAULT false,
  generation_reason TEXT,              -- 왜 이 미션을 생성했는지
  
  -- Completion
  is_completed BOOLEAN DEFAULT false,
  completed_by UUID REFERENCES profiles(id),
  completed_at TIMESTAMPTZ,
  completion_proof TEXT,               -- photo URL or text
  
  -- Reward
  reward_exp INT DEFAULT 10,
  reward_coins INT DEFAULT 5,
  
  mission_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- RELATIONSHIP REPORTS
------------------------------------------------------------
CREATE TABLE relationship_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  
  report_type TEXT NOT NULL CHECK (report_type IN ('weekly', 'monthly', 'yearly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  
  -- Metrics
  metrics JSONB NOT NULL,              -- {chat_count, diary_count, conflict_count, mission_completion_rate, ...}
  
  -- AI Analysis
  highlights TEXT,                     -- 이 기간 하이라이트
  growth_areas TEXT,                   -- 성장한 부분
  suggestions TEXT,                    -- 다음 기간 제안
  pet_comment TEXT,                    -- 펫의 코멘트
  
  language TEXT DEFAULT 'en',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX idx_report_couple_type_period 
  ON relationship_reports(couple_id, report_type, period_start);
```

### 4-7. Monetization Tables

```sql
------------------------------------------------------------
-- SUBSCRIPTIONS (RevenueCat webhook 수신)
------------------------------------------------------------
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  
  -- RevenueCat Data
  rc_customer_id TEXT NOT NULL,
  rc_entitlement TEXT,                 -- 'premium'
  product_id TEXT,                     -- 'monthly_699', 'annual_4999'
  
  -- Status
  status TEXT CHECK (status IN ('active', 'expired', 'cancelled', 'billing_issue')),
  
  -- Dates
  purchased_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  
  -- Store
  store TEXT CHECK (store IN ('app_store', 'play_store')),
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

------------------------------------------------------------
-- USAGE TRACKING (무료 유저 사용량 제한)
------------------------------------------------------------
CREATE TABLE daily_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  usage_date DATE NOT NULL,
  
  pet_chat_count INT DEFAULT 0,        -- 일일 펫 대화 횟수 (무료: 5)
  tarot_count INT DEFAULT 0,           -- 일일 타로 (무료: 1)
  face_reading_count INT DEFAULT 0,    -- 관상 (무료: 0, 최초 1회 체험)
  palm_reading_count INT DEFAULT 0,    -- 손금 (무료: 0, 최초 1회 체험)
  diary_photo_count INT DEFAULT 0,     -- 다이어리 사진 (무료: 2)
  conflict_count INT DEFAULT 0,        -- 갈등 판결 (무료: 월 3회 → daily_usage 아닌 monthly로 별도 관리)
  
  UNIQUE(user_id, usage_date)
);

CREATE TABLE monthly_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  usage_month TEXT NOT NULL,           -- '2026-02' format
  
  conflict_count INT DEFAULT 0,        -- 월간 갈등 판결 (무료: 3)
  
  UNIQUE(user_id, usage_month)
);

------------------------------------------------------------
-- COIN/GEM BALANCE (인앱 가상화폐)
------------------------------------------------------------
CREATE TABLE user_currency (
  user_id UUID PRIMARY KEY REFERENCES profiles(id),
  coins INT DEFAULT 0,                 -- 무료 재화 (활동 보상)
  gems INT DEFAULT 0,                  -- 유료 재화 (IAP)
  
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE currency_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  
  currency_type TEXT CHECK (currency_type IN ('coin', 'gem')),
  amount INT NOT NULL,                 -- 양수=획득, 음수=사용
  balance_after INT NOT NULL,
  
  reason TEXT NOT NULL,                -- 'daily_checkin', 'mission_complete', 'item_purchase', 'iap', etc.
  reference_id UUID,                   -- 관련 미션/아이템 ID
  
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## 5. Supabase Edge Functions (API Layer)

### 5-1. Function Map

```
/functions
├── ai/
│   ├── pet-chat/index.ts           # 펫 대화
│   ├── conflict-judge/index.ts      # 갈등 판결
│   ├── daily-fortune/index.ts       # 일일 운세 생성
│   ├── destiny-reading/index.ts     # 사주 궁합 분석
│   ├── face-reading/index.ts        # 관상 분석
│   ├── palm-reading/index.ts        # 손금 분석
│   ├── tarot-reading/index.ts       # 타로 리딩
│   ├── daily-question/index.ts      # 일일 질문 생성
│   ├── relationship-report/index.ts # 관계 리포트 생성
│   └── pet-personality-update/index.ts  # 펫 성격 업데이트 (cron)
│
├── bazi/
│   └── calculate/index.ts           # 사주 팔자 계산 (순수 로직)
│
├── webhook/
│   ├── revenuecat/index.ts          # 구독 상태 동기화
│   └── scheduled/index.ts           # pg_cron 트리거
│
├── usage/
│   └── check-limit/index.ts         # 사용량 제한 체크
│
└── shared/
    ├── ai-client.ts                 # Claude API wrapper
    ├── context-builder.ts           # AI 컨텍스트 빌더
    ├── bazi-engine.ts               # BaZi 계산 엔진
    ├── usage-guard.ts               # 사용량 가드
    └── types.ts                     # 공유 타입
```

### 5-2. AI Client Wrapper

```typescript
// shared/ai-client.ts

interface AICallOptions {
  model?: 'sonnet' | 'haiku';
  maxTokens?: number;
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  coupleId: string;           // 로깅용
  feature: string;            // 'pet_chat' | 'conflict' | 'fortune' | etc.
}

interface AIResponse {
  content: string;
  model: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;               // USD
}

const MODEL_MAP = {
  sonnet: 'claude-sonnet-4-20250514',
  haiku: 'claude-haiku-4-5-20251001',
};

// 기능별 모델 매핑
const FEATURE_MODEL: Record<string, 'sonnet' | 'haiku'> = {
  pet_chat: 'sonnet',          // 성격 일관성 중요 → Sonnet
  conflict_judge: 'sonnet',    // 복잡한 판단 → Sonnet
  destiny_reading: 'sonnet',   // 긴 분석 → Sonnet
  face_reading: 'sonnet',      // Vision + 분석 → Sonnet
  palm_reading: 'sonnet',      // Vision + 분석 → Sonnet
  tarot_reading: 'haiku',      // 카드 해석 → Haiku로 충분
  daily_fortune: 'haiku',      // 짧은 운세 → Haiku
  daily_question: 'haiku',     // 질문 생성 → Haiku
  balance_game: 'haiku',       // 질문 생성 → Haiku
  pet_comment: 'haiku',        // 짧은 코멘트 → Haiku
  mission: 'haiku',            // 미션 생성 → Haiku
};

export async function callAI(options: AICallOptions): Promise<AIResponse> {
  const model = options.model || FEATURE_MODEL[options.feature] || 'haiku';
  
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL_MAP[model],
      max_tokens: options.maxTokens || 1024,
      system: options.systemPrompt,
      messages: options.messages,
    }),
  });
  
  const data = await response.json();
  
  // Log usage for cost tracking
  await logAIUsage({
    coupleId: options.coupleId,
    feature: options.feature,
    model: MODEL_MAP[model],
    tokensInput: data.usage.input_tokens,
    tokensOutput: data.usage.output_tokens,
  });
  
  return {
    content: data.content[0].text,
    model: MODEL_MAP[model],
    tokensInput: data.usage.input_tokens,
    tokensOutput: data.usage.output_tokens,
    cost: calculateCost(model, data.usage),
  };
}
```

### 5-3. Context Builder (핵심 기술)

```typescript
// shared/context-builder.ts

interface CoupleContext {
  coupleProfile: string;        // 커플 기본 정보
  petPersonality: string;       // 펫 성격 요약
  recentHistory: string;        // 최근 활동 요약
  destinyContext: string;       // 사주/운세 컨텍스트
  conflictHistory: string;      // 갈등 패턴 요약
}

export async function buildCoupleContext(
  coupleId: string,
  feature: string,
  options?: { includeDestiny?: boolean; includeConflicts?: boolean }
): Promise<CoupleContext> {
  
  const supabase = createClient();
  
  // 1. Couple Profile
  const { data: couple } = await supabase
    .from('couples')
    .select(`
      *,
      profiles:profiles(display_name, birth_date, birth_time, gender, mbti, language)
    `)
    .eq('id', coupleId)
    .single();
  
  const coupleProfile = formatCoupleProfile(couple);
  
  // 2. Pet Personality
  const { data: pet } = await supabase
    .from('pets')
    .select('*, pet_personalities(*)')
    .eq('couple_id', coupleId)
    .single();
  
  const petPersonality = formatPetPersonality(pet);
  
  // 3. Recent History (최근 7일 활동 요약)
  const recentHistory = await getRecentHistory(coupleId, 7);
  
  // 4. Destiny Context (선택적)
  let destinyContext = '';
  if (options?.includeDestiny) {
    const { data: destiny } = await supabase
      .from('destiny_readings')
      .select('compatibility_score, element_analysis, strengths, challenges')
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
  
    if (destiny) {
      destinyContext = `[Destiny Compatibility: ${destiny.compatibility_score}/100] ${destiny.element_analysis}`;
    }
  }
  
  // 5. Conflict History (선택적)
  let conflictHistory = '';
  if (options?.includeConflicts) {
    const { data: conflicts } = await supabase
      .from('conflicts')
      .select('topic, category, verdict_summary, created_at')
      .eq('couple_id', coupleId)
      .eq('status', 'resolved')
      .order('created_at', { ascending: false })
      .limit(5);
  
    if (conflicts?.length) {
      conflictHistory = formatConflictHistory(conflicts);
    }
  }
  
  return { coupleProfile, petPersonality, recentHistory, destinyContext, conflictHistory };
}

// 최근 활동 요약 (토큰 절약을 위해 압축)
async function getRecentHistory(coupleId: string, days: number): Promise<string> {
  // 최근 다이어리 3건의 ai_summary
  // 최근 갈등 2건의 verdict_summary
  // 최근 질문/답변 3건
  // 미션 완료율
  // → 모두 합쳐서 ~300 토큰 이내로 요약
  
  // 실제 구현: 각 테이블에서 SELECT → 포맷팅
  return `[Recent: ...]`;
}
```

---

## 6. Feature Specifications (Detailed)

### 6-1. AI Pet Chat

#### Endpoint

`POST /functions/v1/ai/pet-chat`

#### Request

```typescript
{
  coupleId: string;
  userId: string;
  sessionId: string;      // 대화 세션 ID (새 대화면 새로 생성)
  message: string;
  language: string;       // 'en' | 'ko' | 'ja'
}
```

#### System Prompt Structure

```
You are {petName}, a {species} pet belonging to {userA} and {userB}.

[PERSONALITY]
{pet_personalities 테이블에서 로드}
- Warmth: {warmth}/1.0
- Humor: {humor}/1.0
- Energy: {energy_level}/1.0
- Empathy: {empathy}/1.0
- Sass: {sass}/1.0
- Emoji frequency: {emoji_frequency}/1.0
- Speaking style: {sentence_length}, formality {formality}/1.0

[COUPLE CONTEXT]
{coupleProfile}

[RECENT HISTORY]
{recentHistory}

[DESTINY CONTEXT]
{destinyContext}

[RULES]
- Respond as {petName}, a cute {species} with the above personality
- Stay in character consistently
- Reference couple's history naturally when relevant
- Use {language} language
- Keep responses concise (2-4 sentences usually)
- You can bring up destiny/fortune info when it fits naturally
- Never give medical, legal, or financial advice
- Be supportive but not a therapist replacement
```

#### 사용량 제한 로직

```typescript
async function checkPetChatLimit(userId: string, isPremium: boolean): Promise<boolean> {
  if (isPremium) return true;
  
  const today = new Date().toISOString().split('T')[0];
  const { data } = await supabase
    .from('daily_usage')
    .select('pet_chat_count')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .single();
  
  return (data?.pet_chat_count || 0) < 5; // 무료: 일 5회
}
```

#### 펫 성격 업데이트 (Cron Job — 주 1회)

```typescript
// pet-personality-update/index.ts
// pg_cron으로 매주 월요일 새벽 3시 실행

async function updatePetPersonality(petId: string) {
  // 1. 지난 주 모든 pet_conversations 로드
  // 2. 모든 diaries의 ai_sentiment 통계
  // 3. 갈등 빈도/유형 분석
  // 4. Claude에게 성격 파라미터 업데이트 요청
  
  const prompt = `
    Based on the following couple's interaction data from the past week,
    suggest updated personality parameters for their pet.
  
    Current personality: {current params}
  
    This week's data:
    - Conversations: {summary}
    - Diary sentiments: {avg sentiment, mood distribution}
    - Conflicts: {count, categories}
    - Activity level: {mission completion, check-in frequency}
  
    Return updated parameters as JSON:
    {warmth, humor, energy_level, empathy, sass, curiosity, mystical,
     emoji_frequency, sentence_length, formality,
     couple_dynamics_summary, common_topics, conflict_patterns, emotional_patterns}
  
    Rules:
    - Changes should be gradual (max ±0.1 per week per axis)
    - couple_dynamics_summary should be updated with new observations
    - Keep personality coherent and consistent
  `;
  
  // Claude 호출 → DB 업데이트
}
```

---

### 6-2. Conflict Resolution (AI Judge)

#### Flow

```
1. User A initiates conflict → creates conflict record (status: in_progress)
2. User A writes their side
3. AI pet asks clarifying questions to A (1-2 questions)
4. User B receives notification "Your partner wants your side of the story"
5. User B writes their side
6. AI pet asks clarifying questions to B (1-2 questions)
7. AI generates verdict → status: resolved
8. Both users see verdict simultaneously
9. Optional: retrial request (premium or ticket)
```

#### Endpoint

`POST /functions/v1/ai/conflict-judge`

#### Verdict Generation Prompt

```
You are {petName}, the AI relationship referee for {userA} and {userB}.

[COUPLE CONTEXT]
{coupleProfile}
{destinyContext}
{conflictHistory - past patterns}

[CURRENT CONFLICT]
Topic: {topic}
Category: {category}

{userA}'s Side:
{messages from user A}

{userB}'s Side:
{messages from user B}

[INSTRUCTIONS]
Generate a verdict in {language} with the following JSON structure:
{
  "verdict_summary": "한줄 요약",
  "verdict_winner": "user_a" | "user_b" | "both" | "neither",
  "user_a_analysis": "A의 입장 분석 및 타당한 점",
  "user_b_analysis": "B의 입장 분석 및 타당한 점",
  "verdict_text": "종합 판결문 (3-5 문장)",
  "resolution_suggestion": "구체적 해결 제안",
  "pattern_note": "과거 갈등 패턴과 연관성 (있으면)"
}

Rules:
- Be fair and balanced
- Reference destiny/personality context when it naturally explains dynamics
- Don't be afraid to pick a side when one is clearly more reasonable
- Suggest concrete actionable steps
- Maintain {petName}'s personality voice
- Gentle humor is okay when appropriate
- End with encouragement
```

---

### 6-3. BaZi Destiny Reading (사주 궁합)

#### BaZi Calculation Engine

```typescript
// shared/bazi-engine.ts
// 순수 로직 — AI 호출 없이 수학적 계산

interface BaZiPillars {
  year: { stem: string; branch: string; element: string; yinYang: string };
  month: { stem: string; branch: string; element: string; yinYang: string };
  day: { stem: string; branch: string; element: string; yinYang: string };
  hour: { stem: string; branch: string; element: string; yinYang: string } | null;
}

interface ElementBalance {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
}

// 천간 (Heavenly Stems)
const STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const STEM_ELEMENTS = ['wood','wood','fire','fire','earth','earth','metal','metal','water','water'];
const STEM_YINYANG = ['yang','yin','yang','yin','yang','yin','yang','yin','yang','yin'];

// 지지 (Earthly Branches)
const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const BRANCH_ELEMENTS = ['water','earth','wood','wood','earth','fire','fire','earth','metal','metal','earth','water'];

// 오행 상생 관계
const GENERATING_CYCLE = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };

// 오행 상극 관계
const OVERCOMING_CYCLE = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };

export function calculateBaZi(
  birthDate: Date,
  birthTime: string | null,  // 'HH:mm' or null
  timezone: string
): BaZiPillars {
  // 음력 변환 + 절기 기반 월주 계산
  // 년주: (year - 4) % 60 → 간지
  // 월주: 절기 기반 (입춘 ~ 경칩 = 寅月, etc.)
  // 일주: 기준일로부터 일수 계산 % 60
  // 시주: 시간대별 지지 배정 (子時=23:00~01:00, etc.)
  
  // 실제 구현은 만세력 데이터 테이블 필요
  // → npm 패키지 'lunar-calendar' 또는 자체 구현
  
  return { year, month, day, hour };
}

export function calculateElementBalance(pillars: BaZiPillars): ElementBalance {
  const balance: ElementBalance = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  
  // 각 기둥의 천간/지지 오행을 카운트
  // + 지장간(Hidden Stems) 포함
  
  return balance;
}

export function calculateCompatibility(
  pillarsA: BaZiPillars,
  pillarsB: BaZiPillars
): { score: number; details: object } {
  // 일주 천간 상성/상극 분석
  // 오행 밸런스 보완성
  // 지지 합/충/형/해 분석
  // 종합 점수 산출
  
  return { score, details };
}
```

#### AI Reading Generation

```
[BAZI DATA]
User A ({name}):
  Pillars: {year} {month} {day} {hour}
  Element Balance: Wood:{n} Fire:{n} Earth:{n} Metal:{n} Water:{n}
  Day Master: {element} {yinYang}

User B ({name}):
  Pillars: {year} {month} {day} {hour}
  Element Balance: Wood:{n} Fire:{n} Earth:{n} Metal:{n} Water:{n}
  Day Master: {element} {yinYang}

Compatibility Score: {calculated_score}/100
Key Interactions: {상생/상극/합/충 details}

[INSTRUCTIONS]
Generate a couple destiny reading in {language}.

Include:
1. overall_reading: 전체 요약 (2-3 paragraphs)
2. element_analysis: 오행 상성 분석 — 어떤 원소가 서로를 보완/충돌하는지
3. strengths: 이 커플의 운명적 강점 (3-5 points)
4. challenges: 주의해야 할 점 (2-3 points)
5. yearly_forecast: {current_year}년 커플운
6. caution_periods: 주의 시기 (array)
7. advice: 종합 조언
8. western_comparison: 서양 별자리와 비교 설명

Tone: Mystical but warm. Blend ancient wisdom with practical advice.
For English: Frame as "Ancient Eastern astrology" — explain concepts like Five Elements for Western audience.
For Korean: 전통 사주 용어 자연스럽게 사용.
```

---

### 6-4. Face Reading (관상)

#### Flow

```
1. User opens Face Reading feature
2. Camera captures face photo
3. Photo sent to Edge Function as base64
4. Edge Function sends to Claude Vision API
5. AI analyzes facial features → generates reading
6. Reading saved to DB (photo NOT saved)
7. Results displayed with sections
```

#### Endpoint

`POST /functions/v1/ai/face-reading`

#### Request

```typescript
{
  coupleId: string;
  userId: string;
  imageBase64: string;        // 촬영된 얼굴 사진
  language: string;
  partnerReadingId?: string;  // 파트너 관상 분석 ID (궁합 분석용)
}
```

#### Prompt

```
You are an AI face reading expert combining traditional Eastern physiognomy (관상/面相) with modern personality insights.

[IMAGE]
{user's face photo}

[PARTNER CONTEXT - if available]
Partner's face reading: {previous partner reading summary}

[INSTRUCTIONS]
Analyze the face in the photo and generate a reading in {language}.

Return JSON:
{
  "personality_traits": [
    {"trait": "Natural Leader", "confidence": 0.8, "description": "Your strong brow ridge and defined jawline suggest..."},
    ...3-5 traits
  ],
  "relationship_style": "분석 텍스트",
  "compatibility_note": "파트너 데이터 있으면 궁합 분석",
  "overall_reading": "종합 리딩 (2-3 paragraphs)"
}

Rules:
- Base analysis on traditional physiognomy principles (eye shape, forehead, jaw, nose, lips, etc.)
- Always maintain positive, empowering tone
- Never mention negative health predictions
- Frame as "traditional wisdom" not "scientific fact"
- If partner data available, include compatibility analysis
- CRITICAL: Do not store or reference the image beyond this analysis
- For English: Explain Eastern face reading concepts for Western audience
```

#### Privacy Safeguard

```typescript
// 얼굴 사진은 절대 서버에 저장하지 않음
// Edge Function에서 Claude API 호출 후 즉시 메모리에서 삭제
// DB에는 분석 결과 텍스트만 저장

const result = await callAI({
  // ... Claude Vision API call with image
});

// image는 어디에도 저장하지 않음
// result.content만 DB에 저장
```

---

### 6-5. Palm Reading (손금)

#### Endpoint

`POST /functions/v1/ai/palm-reading`

#### Prompt

```
You are an AI palm reading expert combining traditional Eastern palmistry (手相) with relationship insights.

[IMAGE]
{user's palm photo}

[COUPLE CONTEXT]
{coupleProfile}
{destinyContext if available}

[INSTRUCTIONS]
Analyze the palm and generate a reading in {language}.

Return JSON:
{
  "heart_line": "감정선 — 깊이, 길이, 곡선으로 분석",
  "head_line": "두뇌선 분석",
  "life_line": "생명선 분석 (건강 예측 금지 — 에너지/활력으로만)",
  "fate_line": "운명선 분석",
  "love_line_detail": "사랑과 관계에 대한 상세 분석",
  "relationship_prediction": "관계 방향성 예측",
  "compatibility_note": "파트너 손금과 비교 (있으면)",
  "overall_reading": "종합 리딩"
}

Rules:
- Focus on relationship aspects (heart line priority)
- Never predict health issues or death
- Positive and empowering tone
- "For entertainment purposes" framing
- If both partners have readings, include comparison
```

---

### 6-6. Tarot Reading

#### Card System

```typescript
// 78장 표준 타로 덱
const MAJOR_ARCANA = [
  { id: 0, name: 'The Fool', keywords: ['new beginnings', 'innocence', 'spontaneity'] },
  { id: 1, name: 'The Magician', keywords: ['manifestation', 'resourcefulness', 'power'] },
  // ... 22장
];

const MINOR_ARCANA = {
  wands: [/* Ace ~ King, 14장 */],
  cups: [/* Ace ~ King, 14장 */],
  swords: [/* Ace ~ King, 14장 */],
  pentacles: [/* Ace ~ King, 14장 */],
};

// Spread Types
const SPREADS = {
  single: {
    positions: ['Current Energy'],
    cardCount: 1,
    tier: 'free',
  },
  three_card: {
    positions: ['Past', 'Present', 'Future'],
    cardCount: 3,
    tier: 'free',
  },
  couple_spread: {
    positions: [
      'Your Energy', 
      'Partner\'s Energy', 
      'The Relationship', 
      'Challenge', 
      'Advice'
    ],
    cardCount: 5,
    tier: 'premium',
  },
  celtic_cross: {
    positions: [/* 10 positions */],
    cardCount: 10,
    tier: 'premium',
  },
};
```

#### Card Draw Logic (Server-side)

```typescript
// 카드 뽑기는 서버에서 수행 (조작 방지)
function drawCards(count: number): Array<{ card: TarotCard; reversed: boolean }> {
  const deck = [...MAJOR_ARCANA, ...allMinorArcana];
  const drawn = [];
  
  for (let i = 0; i < count; i++) {
    const randomIndex = crypto.getRandomValues(new Uint32Array(1))[0] % deck.length;
    const card = deck.splice(randomIndex, 1)[0];
    const reversed = Math.random() > 0.5;
    drawn.push({ card, reversed });
  }
  
  return drawn;
}
```

---

### 6-7. Daily Fortune Generation (Batch)

#### Cron Schedule

```sql
-- pg_cron: 매일 UTC 20:00 (한국 05:00, 미국 동부 15:00)
-- → 각 timezone의 아침까지 생성 완료
SELECT cron.schedule(
  'generate-daily-fortunes',
  '0 20 * * *',
  $$SELECT net.http_post(
    url := 'https://{project}.supabase.co/functions/v1/webhook/scheduled',
    body := '{"type": "daily_fortune"}'::jsonb
  )$$
);
```

#### Generation Strategy

```typescript
// 활성 커플만 대상 (최근 7일 활동 있는 커플)
// Haiku 모델 사용 (비용 최적화)
// 배치 처리: 100커플씩 묶어서 처리

async function generateDailyFortunes() {
  const activeCouples = await getActiveCouples(7); // 최근 7일 활동
  
  for (const batch of chunk(activeCouples, 100)) {
    await Promise.allSettled(
      batch.map(couple => generateFortuneForCouple(couple))
    );
  }
}

async function generateFortuneForCouple(couple: Couple) {
  const today = new Date();
  
  // 이미 생성되었는지 체크
  const existing = await checkExistingFortune(couple.id, today);
  if (existing) return;
  
  // BaZi 기반 오늘의 에너지 계산
  const todayPillars = calculateBaZi(today, null, 'UTC');
  const coupleElements = getCoupleElements(couple);
  
  // Haiku로 운세 생성
  const fortune = await callAI({
    model: 'haiku',
    feature: 'daily_fortune',
    systemPrompt: `Generate a couple fortune for today based on Eastern Five Elements.
      Today's energy: ${formatPillars(todayPillars)}
      Couple's elements: ${JSON.stringify(coupleElements)}
      Language: ${couple.language}
    
      Return JSON: {summary, overall_score, lucky_color, lucky_number, emoji,
                     detailed_reading, love_score, communication_score, activity_score,
                     advice, element_energy}`,
    messages: [{ role: 'user', content: 'Generate today\'s couple fortune.' }],
    coupleId: couple.id,
  });
  
  // DB 저장
  await saveFortune(couple.id, today, JSON.parse(fortune.content));
}
```

---

### 6-8. Daily Question Generation

#### Question Pool System

```typescript
// 기본 질문 풀 (200+ questions, i18n)
// + AI가 커플 상황에 맞춰 맞춤 질문 생성 (premium)

interface QuestionTemplate {
  id: string;
  category: QuestionCategory;
  text_i18n: Record<string, string>;
  follow_up_prompt?: string;    // 펫 코멘트 생성용
}

// 기본 질문 예시
const QUESTION_POOL: QuestionTemplate[] = [
  {
    id: 'q_001',
    category: 'memories',
    text_i18n: {
      en: "What's a small moment with your partner that you'll never forget?",
      ko: "파트너와의 작은 순간 중 절대 잊지 못할 것은?",
      ja: "パートナーとの忘れられない小さな瞬間は？"
    }
  },
  {
    id: 'q_002',
    category: 'future',
    text_i18n: {
      en: "If you could live anywhere in the world together, where would it be?",
      ko: "둘이 세계 어디든 살 수 있다면 어디서 살고 싶어?",
      ja: "二人で世界中どこでも住めるとしたら、どこに住みたい？"
    }
  },
  // ... 200+ questions
];

// AI 맞춤 질문 생성 (premium)
async function generateCustomQuestion(coupleId: string, language: string) {
  const context = await buildCoupleContext(coupleId, 'daily_question', {
    includeConflicts: true,
  });
  
  const result = await callAI({
    model: 'haiku',
    feature: 'daily_question',
    systemPrompt: `Generate a daily question for this couple.
      ${context.coupleProfile}
      ${context.recentHistory}
      ${context.conflictHistory}
    
      Rules:
      - If they had a recent conflict, ask something that promotes understanding
      - If they've been inactive, ask something easy and fun
      - If they're very active, try something deeper
      - Language: ${language}
      - Return: {question_text, category, generation_reason}`,
    messages: [{ role: 'user', content: 'Generate today\'s question.' }],
    coupleId,
  });
  
  return JSON.parse(result.content);
}
```

---

## 7. Internationalization (i18n)

### 7-1. Structure

```
/locales
├── en/
│   ├── common.json          # 공통 UI 텍스트
│   ├── pet.json             # 펫 관련
│   ├── mystic.json          # 운세/사주/타로
│   ├── conflict.json        # 갈등 판결
│   ├── diary.json           # 다이어리
│   ├── settings.json        # 설정
│   └── onboarding.json      # 온보딩
├── ko/
│   └── (same structure)
├── ja/
│   └── (same structure)
└── es/
    └── (same structure)
```

### 7-2. Implementation

```typescript
// i18n config
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';

i18n.use(initReactI18next).init({
  lng: Localization.locale.split('-')[0],  // 디바이스 언어
  fallbackLng: 'en',
  supportedLngs: ['en', 'ko', 'ja', 'es'],
  
  ns: ['common', 'pet', 'mystic', 'conflict', 'diary', 'settings', 'onboarding'],
  defaultNS: 'common',
  
  interpolation: {
    escapeValue: false,
  },
  
  // Lazy loading
  backend: {
    loadPath: '/locales/{{lng}}/{{ns}}.json',
  },
});
```

### 7-3. AI Response Language Control

```typescript
// AI 호출 시 항상 language 파라미터 전달
// Edge Function에서 language에 따라 시스템 프롬프트 언어 결정

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  en: 'Respond in English. Use casual, friendly tone. When explaining Eastern concepts, provide brief context for Western audience.',
  ko: '한국어로 응답해주세요. 반말/존댓말은 캐주얼한 반말 톤으로. 사주/관상 등 전통 용어는 자연스럽게 사용.',
  ja: '日本語で応答してください。カジュアルなトーンで。四柱推命や手相の用語は日本の一般的な表現を使用。',
  es: 'Responde en español. Tono casual y amigable. Explica conceptos orientales de forma accesible.',
};
```

---

## 8. Push Notification System

### 8-1. Notification Types

```typescript
type NotificationType =
  // Daily Routine
  | 'daily_fortune_ready'       // 아침: 오늘의 운세
  | 'daily_question_ready'      // 저녁: 오늘의 질문
  | 'daily_mission_ready'       // 아침: 오늘의 미션
  
  // Pet
  | 'pet_hungry'                // 펫 배고픔 (하루 미접속 시)
  | 'pet_misses_you'            // 펫이 보고싶어해요 (2일 미접속)
  | 'pet_evolved'               // 펫 진화!
  
  // Partner Activity
  | 'partner_wrote_diary'       // 파트너가 일기 씀
  | 'partner_answered_question' // 파트너가 질문 답변 → 내 답변 후 공개
  | 'partner_started_conflict'  // 파트너가 갈등 판결 요청
  | 'conflict_resolved'         // 판결 완료
  
  // Calendar
  | 'anniversary_reminder'      // 기념일 리마인더 (3일 전, 1일 전, 당일)
  | 'event_reminder'            // 일정 리마인더
  
  // Special
  | 'time_capsule_opened'       // 타임캡슐 오픈!
  | 'weekly_report_ready'       // 주간 리포트
  | 'streak_at_risk'            // 연속 활동 끊길 위험
  
  // System
  | 'partner_joined'            // 파트너가 커플 연결 완료
  | 'subscription_expiring';    // 구독 만료 3일 전

// 알림별 throttle 설정
const NOTIFICATION_THROTTLE: Record<string, number> = {
  pet_hungry: 24 * 60 * 60,        // 24시간에 1번
  pet_misses_you: 48 * 60 * 60,    // 48시간에 1번
  daily_fortune_ready: 24 * 60 * 60,
  streak_at_risk: 24 * 60 * 60,
};
```

### 8-2. FCM Integration

```typescript
// Edge Function: send-notification
import * as admin from 'firebase-admin';

async function sendPushNotification(
  userId: string,
  type: NotificationType,
  data: Record<string, string>
) {
  // 1. 유저의 FCM 토큰 + 알림 설정 확인
  const { data: profile } = await supabase
    .from('profiles')
    .select('fcm_token, notification_enabled, notification_morning, notification_evening, language')
    .eq('id', userId)
    .single();
  
  if (!profile?.fcm_token || !profile.notification_enabled) return;
  
  // 2. 시간대별 필터 (아침 알림은 현지 시간 7~9시에만)
  if (isMorningNotification(type) && !isLocalMorning(profile.timezone)) return;
  
  // 3. Throttle 체크
  if (await isThrottled(userId, type)) return;
  
  // 4. i18n 메시지 생성
  const message = getNotificationMessage(type, profile.language, data);
  
  // 5. FCM 전송
  await admin.messaging().send({
    token: profile.fcm_token,
    notification: {
      title: message.title,
      body: message.body,
    },
    data: {
      type,
      ...data,
      // Deep link 정보
      screen: getScreenForType(type),
    },
    // iOS 뱃지 카운트
    apns: {
      payload: { aps: { badge: await getUnreadCount(userId) } },
    },
  });
}
```

---

## 9. Subscription & Payment (RevenueCat)

### 9-1. Product Configuration

```typescript
// RevenueCat Products
const PRODUCTS = {
  // Subscriptions
  'premium_monthly': {
    identifier: 'rc_premium_monthly',
    priceUSD: 6.99,
    entitlements: ['premium'],
  },
  'premium_annual': {
    identifier: 'rc_premium_annual',
    priceUSD: 49.99,         // ~$4.17/month
    entitlements: ['premium'],
  },
  
  // Consumables (인앱 구매)
  'gem_pack_small': { identifier: 'rc_gems_100', gems: 100, priceUSD: 0.99 },
  'gem_pack_medium': { identifier: 'rc_gems_500', gems: 500, priceUSD: 3.99 },
  'gem_pack_large': { identifier: 'rc_gems_1200', gems: 1200, priceUSD: 7.99 },
  
  // Non-consumables
  'conflict_retrial': { identifier: 'rc_retrial', priceUSD: 0.99 },
};

// Entitlement Check
const FEATURE_REQUIREMENTS: Record<string, 'free' | 'premium'> = {
  pet_chat_unlimited: 'premium',
  detailed_fortune: 'premium',
  face_reading: 'premium',        // 첫 1회는 무료 체험
  palm_reading: 'premium',        // 첫 1회는 무료 체험
  tarot_premium_spread: 'premium',
  conflict_unlimited: 'premium',
  relationship_report: 'premium',
  ad_free: 'premium',
  diary_unlimited_photos: 'premium',
  custom_daily_question: 'premium',
  custom_daily_mission: 'premium',
};
```

### 9-2. RevenueCat Webhook Handler

```typescript
// webhook/revenuecat/index.ts
// RevenueCat에서 구독 상태 변경 시 호출

interface RCWebhookEvent {
  type: 'INITIAL_PURCHASE' | 'RENEWAL' | 'CANCELLATION' | 'EXPIRATION' | 'BILLING_ISSUE';
  app_user_id: string;
  product_id: string;
  entitlement_ids: string[];
  expiration_at_ms: number;
  store: 'APP_STORE' | 'PLAY_STORE';
}

async function handleRCWebhook(event: RCWebhookEvent) {
  const userId = event.app_user_id;
  
  switch (event.type) {
    case 'INITIAL_PURCHASE':
    case 'RENEWAL':
      await supabase.from('profiles').update({
        is_premium: true,
        premium_expires_at: new Date(event.expiration_at_ms).toISOString(),
      }).eq('id', userId);
    
      await supabase.from('subscriptions').upsert({
        user_id: userId,
        rc_customer_id: event.app_user_id,
        rc_entitlement: event.entitlement_ids[0],
        product_id: event.product_id,
        status: 'active',
        purchased_at: new Date().toISOString(),
        expires_at: new Date(event.expiration_at_ms).toISOString(),
        store: event.store.toLowerCase(),
      });
      break;
  
    case 'EXPIRATION':
    case 'CANCELLATION':
      await supabase.from('profiles').update({
        is_premium: false,
      }).eq('id', userId);
    
      await supabase.from('subscriptions').update({
        status: event.type === 'CANCELLATION' ? 'cancelled' : 'expired',
        cancelled_at: new Date().toISOString(),
      }).eq('user_id', userId).eq('status', 'active');
      break;
  
    case 'BILLING_ISSUE':
      await supabase.from('subscriptions').update({
        status: 'billing_issue',
      }).eq('user_id', userId).eq('status', 'active');
    
      // 빌링 이슈 알림 전송
      await sendPushNotification(userId, 'subscription_billing_issue', {});
      break;
  }
}
```

---

## 10. Realtime & Sync Strategy

### 10-1. Realtime 사용 대상 (최소화)

| Feature                   | Sync Method              | Reason             |
| ------------------------- | ------------------------ | ------------------ |
| Conflict Messages         | Realtime (WebSocket)     | 양쪽이 실시간 대화 |
| Couple Chat               | Realtime (WebSocket)     | Phase 2, 채팅 필수 |
| Partner Answered Question | Push + Polling           | 실시간 필요 없음   |
| Pet Status                | Polling (5분 간격)       | 실시간 불필요      |
| Diary/Calendar            | react-query invalidation | 수동 새로고침      |
| Fortune/Reading           | 캐시                     | 하루 1번 갱신      |

### 10-2. Realtime Channel Setup

```typescript
// 갈등 판결 실시간 채팅
const conflictChannel = supabase
  .channel(`conflict:${conflictId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'conflict_messages',
    filter: `conflict_id=eq.${conflictId}`,
  }, (payload) => {
    // 새 메시지 표시
    addMessage(payload.new);
  })
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'conflicts',
    filter: `id=eq.${conflictId}`,
  }, (payload) => {
    // 판결 상태 변경 감지
    if (payload.new.status === 'resolved') {
      showVerdict(payload.new);
    }
  })
  .subscribe();
```

---

## 11. Storage Architecture

### 11-1. Supabase Storage Buckets

```sql
-- Buckets
INSERT INTO storage.buckets (id, name, public) VALUES
  ('avatars', 'avatars', true),           -- 프로필 사진 (public)
  ('photos', 'photos', false),             -- 커플 사진 앨범 (private)
  ('diary-media', 'diary-media', false),   -- 다이어리 첨부 (private)
  ('time-capsules', 'time-capsules', false), -- 타임캡슐 (private)
  ('pet-assets', 'pet-assets', true),      -- 펫 에셋 (public, CDN)
  ('item-assets', 'item-assets', true);    -- 아이템 에셋 (public, CDN)

-- RLS for private buckets
CREATE POLICY "couple_photos" ON storage.objects
  FOR ALL USING (
    bucket_id = 'photos' AND
    (storage.foldername(name))[1] = (
      SELECT couple_id::text FROM profiles WHERE id = auth.uid()
    )
  );
```

### 11-2. File Path Convention

```
avatars/{user_id}/avatar.jpg
photos/{couple_id}/{year}/{month}/{uuid}.jpg
photos/{couple_id}/{year}/{month}/{uuid}_thumb.jpg
diary-media/{couple_id}/{diary_id}/{uuid}.jpg
time-capsules/{couple_id}/{capsule_id}/{uuid}.*
pet-assets/{species}/{stage}/{variant}.png
item-assets/{category}/{item_id}.png
```

### 11-3. Image Processing

```typescript
// 업로드 시 자동 처리 (Edge Function 또는 DB trigger)

async function processUploadedImage(path: string) {
  // 1. 원본 저장
  // 2. 썸네일 생성 (300x300, quality 80)
  // 3. EXIF 데이터 추출 (날짜, GPS)
  // 4. 원본에서 EXIF 위치 정보 제거 (프라이버시)
  
  // sharp 라이브러리 사용 (Edge Function에서)
}
```

---

## 12. Analytics & Logging

### 12-1. Event Tracking

```typescript
// Mixpanel Events
const EVENTS = {
  // Onboarding
  'onboarding_start': {},
  'onboarding_complete': { method: 'google' | 'apple' | 'email' },
  'couple_linked': {},
  'pet_hatched': { species: string },
  
  // Core Features
  'pet_chat_sent': { session_length: number },
  'diary_created': { has_photo: boolean, mood: string },
  'calendar_event_created': { type: string },
  'photo_uploaded': {},
  
  // Mystic Features
  'fortune_viewed': { is_premium: boolean },
  'destiny_reading_completed': {},
  'face_reading_completed': {},
  'palm_reading_completed': {},
  'tarot_reading_completed': { spread_type: string },
  
  // Social Features
  'conflict_started': { category: string },
  'conflict_resolved': { winner: string },
  'daily_question_answered': {},
  'balance_game_played': {},
  'mission_completed': { type: string },
  
  // Monetization
  'paywall_shown': { trigger: string },
  'subscription_started': { product: string },
  'subscription_cancelled': {},
  'iap_purchased': { product: string },
  
  // Engagement
  'push_notification_opened': { type: string },
  'share_to_social': { feature: string, platform: string },
};

// User Properties
const USER_PROPERTIES = {
  language: string,
  country: string,
  is_premium: boolean,
  couple_age_days: number,      // 커플 연결 후 일수
  pet_level: number,
  total_conflicts: number,
  streak_days: number,
};
```

### 12-2. AI Cost Logging

```sql
-- AI 호출 비용 추적 테이블
CREATE TABLE ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID REFERENCES couples(id),
  user_id UUID REFERENCES profiles(id),
  
  feature TEXT NOT NULL,              -- 'pet_chat', 'conflict', etc.
  model TEXT NOT NULL,                -- 'claude-sonnet-4', 'claude-haiku-4.5'
  
  tokens_input INT NOT NULL,
  tokens_output INT NOT NULL,
  estimated_cost_usd FLOAT NOT NULL,
  
  latency_ms INT,                     -- 응답 시간
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 일일 비용 집계 뷰
CREATE VIEW daily_ai_cost AS
SELECT 
  date_trunc('day', created_at) as date,
  feature,
  model,
  COUNT(*) as call_count,
  SUM(tokens_input) as total_input_tokens,
  SUM(tokens_output) as total_output_tokens,
  SUM(estimated_cost_usd) as total_cost_usd,
  AVG(latency_ms) as avg_latency_ms
FROM ai_usage_logs
GROUP BY 1, 2, 3
ORDER BY 1 DESC;
```

---

## 13. Security

### 13-1. Data Protection

```
[Client]
├── Expo SecureStore: JWT tokens, sensitive local data
├── No plaintext API keys in client bundle
├── Certificate pinning (production)
└── Biometric lock option (Phase 3)

[Transport]
├── HTTPS only (Supabase enforced)
├── WSS for Realtime
└── API key only in Edge Functions (server-side)

[Server]
├── RLS on all tables (couple-level isolation)
├── Edge Functions: API key as environment variable
├── Face/Palm images: never stored, processed in memory only
├── Encryption at rest (Supabase default)
└── Backups: Supabase managed
```

### 13-2. Rate Limiting

```typescript
// Edge Function level rate limiting
const RATE_LIMITS: Record<string, { window: number; max: number }> = {
  'pet-chat': { window: 60, max: 10 },           // 분당 10회
  'conflict-judge': { window: 3600, max: 5 },     // 시간당 5회
  'destiny-reading': { window: 86400, max: 3 },   // 일당 3회
  'face-reading': { window: 3600, max: 3 },        // 시간당 3회
  'palm-reading': { window: 3600, max: 3 },        // 시간당 3회
  'tarot-reading': { window: 3600, max: 10 },      // 시간당 10회
};
```

---

## 14. Scheduled Jobs (pg_cron)

```sql
-- 일일 운세 생성: 매일 UTC 20:00
SELECT cron.schedule('daily-fortune', '0 20 * * *', ...);

-- 일일 질문 배정: 매일 UTC 21:00
SELECT cron.schedule('daily-question', '0 21 * * *', ...);

-- 일일 미션 배정: 매일 UTC 21:00
SELECT cron.schedule('daily-mission', '0 21 * * *', ...);

-- 펫 상태 감쇠: 매 6시간
SELECT cron.schedule('pet-decay', '0 */6 * * *', ...);
-- hunger -= 5, mood -= 3, energy -= 3 (최소 0)

-- 펫 성격 업데이트: 매주 월요일 UTC 03:00
SELECT cron.schedule('pet-personality', '0 3 * * 1', ...);

-- 주간 리포트 생성: 매주 일요일 UTC 22:00
SELECT cron.schedule('weekly-report', '0 22 * * 0', ...);

-- 월간 리포트 생성: 매월 1일 UTC 22:00
SELECT cron.schedule('monthly-report', '0 22 1 * *', ...);

-- 비활성 커플 정리: 매일 UTC 04:00
-- (90일 미활동 → 알림, 180일 → 데이터 아카이브)
SELECT cron.schedule('inactive-cleanup', '0 4 * * *', ...);

-- 만료된 구독 처리: 매시간
SELECT cron.schedule('subscription-check', '0 * * * *', ...);
```

---

## 15. Error Handling & Monitoring

### 15-1. Error Categories

```typescript
// Custom error types
class AppError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    public userMessage: Record<string, string>,  // i18n
    message: string
  ) {
    super(message);
  }
}

// Error codes
const ERRORS = {
  // Auth
  AUTH_REQUIRED: new AppError('AUTH_REQUIRED', 401, { en: 'Please sign in', ko: '로그인이 필요합니다' }, 'Authentication required'),
  COUPLE_NOT_LINKED: new AppError('COUPLE_NOT_LINKED', 403, { en: 'Link with your partner first', ko: '파트너와 먼저 연결하세요' }, 'Couple not linked'),
  
  // Usage Limits
  DAILY_LIMIT_REACHED: new AppError('DAILY_LIMIT_REACHED', 429, { en: 'Daily limit reached. Upgrade to Premium!', ko: '일일 사용량 초과. 프리미엄으로 업그레이드!' }, 'Daily limit'),
  MONTHLY_LIMIT_REACHED: new AppError('MONTHLY_LIMIT_REACHED', 429, { en: 'Monthly limit reached', ko: '월간 사용량 초과' }, 'Monthly limit'),
  
  // AI
  AI_SERVICE_ERROR: new AppError('AI_SERVICE_ERROR', 503, { en: 'AI is taking a nap. Try again soon!', ko: 'AI가 잠깐 쉬고 있어요. 곧 다시 시도해주세요!' }, 'AI service error'),
  AI_TIMEOUT: new AppError('AI_TIMEOUT', 504, { en: 'Taking too long. Try again?', ko: '시간이 좀 걸리네요. 다시 해볼까요?' }, 'AI timeout'),
  
  // General
  NOT_FOUND: new AppError('NOT_FOUND', 404, { en: 'Not found', ko: '찾을 수 없습니다' }, 'Resource not found'),
  INVALID_INPUT: new AppError('INVALID_INPUT', 400, { en: 'Invalid input', ko: '잘못된 입력' }, 'Validation error'),
};
```

### 15-2. Sentry Integration

```typescript
// App entry point
import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: __DEV__ ? 'development' : 'production',
  tracesSampleRate: 0.1,      // 10% of transactions
  
  beforeSend(event) {
    // PII 제거
    if (event.user) {
      delete event.user.email;
      delete event.user.ip_address;
    }
    return event;
  },
});
```

---

## 16. Feature Flags & Remote Config

```typescript
// Feature flags for gradual rollout
interface FeatureFlags {
  // New features
  face_reading_enabled: boolean;
  palm_reading_enabled: boolean;
  couple_chat_enabled: boolean;
  
  // A/B tests
  onboarding_variant: 'A' | 'B';
  paywall_variant: 'soft' | 'hard';
  fortune_detail_level: 'short' | 'medium' | 'long';
  
  // Kill switches
  ai_enabled: boolean;            // AI 장애 시 비활성화
  destiny_reading_enabled: boolean;
  conflict_judge_enabled: boolean;
  
  // Limits (서버에서 제어)
  free_pet_chat_limit: number;    // default: 5
  free_conflict_monthly: number;  // default: 3
  free_tarot_daily: number;       // default: 1
}

// Supabase에서 Remote Config 테이블로 관리
// 또는 별도 config edge function
```

---

*Last Updated: 2026.02.15*
*Version: Technical Spec v1.0*
