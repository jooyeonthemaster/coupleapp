export interface Diary {
  id: string;
  couple_id: string;
  author_id: string;
  title: string;
  content: string;
  mood: string | null;
  weather: string | null;
  photos: string[];
  is_shared: boolean;
  ai_sentiment: number | null;
  ai_summary: string | null;
  ai_tags: string[] | null;
  pet_comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiaryCreatePayload {
  title: string;
  content: string;
  mood?: string | null;
  weather?: string | null;
  photos?: string[];
  is_shared?: boolean;
}

export interface DiaryUpdatePayload {
  title?: string;
  content?: string;
  mood?: string | null;
  weather?: string | null;
  photos?: string[];
  is_shared?: boolean;
}

export interface CalendarEvent {
  id: string;
  couple_id: string;
  created_by: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  all_day: boolean;
  color: string | null;
  reminder_minutes: number | null;
  repeat_type: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  location: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarEventCreatePayload {
  title: string;
  description?: string | null;
  start_date: string;
  end_date?: string | null;
  all_day?: boolean;
  color?: string | null;
  reminder_minutes?: number | null;
  repeat_type?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  location?: string | null;
}

export interface CalendarEventUpdatePayload {
  title?: string;
  description?: string | null;
  start_date?: string;
  end_date?: string | null;
  all_day?: boolean;
  color?: string | null;
  reminder_minutes?: number | null;
  repeat_type?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  location?: string | null;
}

export interface Photo {
  id: string;
  couple_id: string;
  uploaded_by: string;
  url: string;
  thumbnail_url: string | null;
  caption: string | null;
  taken_at: string | null;
  location: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number;
  created_at: string;
}

export interface TimeCapsule {
  id: string;
  couple_id: string;
  created_by: string;
  title: string;
  content: string;
  photos: string[];
  open_date: string;
  is_opened: boolean;
  opened_at: string | null;
  created_at: string;
}

export interface TimeCapsuleCreatePayload {
  title: string;
  content: string;
  photos?: string[];
  open_date: string;
}

export interface BucketListItem {
  id: string;
  couple_id: string;
  created_by: string;
  title: string;
  description: string | null;
  category: string | null;
  is_completed: boolean;
  completed_at: string | null;
  target_date: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface BucketItemCreatePayload {
  title: string;
  description?: string | null;
  category?: string | null;
  target_date?: string | null;
}

export interface BucketItemUpdatePayload {
  title?: string;
  description?: string | null;
  category?: string | null;
  is_completed?: boolean;
  completed_at?: string | null;
  target_date?: string | null;
  photo_url?: string | null;
}
