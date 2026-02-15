export interface ChatMessage {
  id: string;
  couple_id: string;
  sender_id: string;
  content: string;
  message_type: 'text' | 'image' | 'emoji' | 'voice' | 'system';
  media_url: string | null;
  reply_to_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface ChatMessageCreatePayload {
  content: string;
  message_type?: 'text' | 'image' | 'emoji' | 'voice';
  media_url?: string | null;
  reply_to_id?: string | null;
}

export interface DailyQuestion {
  id: string;
  date: string;
  question: string;
  category: string;
  options: string[] | null;
  pet_comment: string | null;
}

export interface DailyQuestionAnswer {
  id: string;
  question_id: string;
  user_id: string;
  couple_id: string;
  answer: string;
  created_at: string;
}

export interface BalanceGame {
  id: string;
  date: string;
  question: string;
  option_a: string;
  option_b: string;
  category: string;
  pet_comment: string | null;
}

export interface BalanceGameChoice {
  id: string;
  game_id: string;
  user_id: string;
  couple_id: string;
  choice: 'a' | 'b';
  created_at: string;
}

export interface Conflict {
  id: string;
  couple_id: string;
  title: string;
  status: 'open' | 'deliberating' | 'resolved' | 'retrial';
  plaintiff_id: string;
  defendant_id: string;
  plaintiff_argument: string | null;
  defendant_argument: string | null;
  verdict: string | null;
  verdict_winner_id: string | null;
  retrial_count: number;
  created_at: string;
  resolved_at: string | null;
}

export interface ConflictCreatePayload {
  title: string;
  plaintiff_argument: string;
}

export interface ConflictArgumentPayload {
  argument: string;
}

export interface WeeklyReport {
  id: string;
  couple_id: string;
  week_start: string;
  week_end: string;
  chat_count: number;
  question_count: number;
  diary_count: number;
  event_count: number;
  pet_interactions: number;
  love_score: number;
  highlights: string[];
  suggestions: string[];
  created_at: string;
}

export interface MonthlyReport {
  id: string;
  couple_id: string;
  month: string;
  total_chats: number;
  total_diaries: number;
  total_events: number;
  conflicts_resolved: number;
  missions_completed: number;
  average_love_score: number;
  growth_summary: string;
  monthly_highlights: string[];
  created_at: string;
}

export interface DailyMission {
  id: string;
  couple_id: string;
  user_id: string;
  date: string;
  title: string;
  description: string;
  category: string;
  points: number;
  is_completed: boolean;
  completed_at: string | null;
}
