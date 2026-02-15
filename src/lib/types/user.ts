export interface Profile {
  id: string;
  email: string;
  name: string;
  nickname: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  birth_time: string | null;
  birth_location: string | null;
  lunar_birth: boolean;
  gender: 'male' | 'female' | 'other' | null;
  mbti: string | null;
  couple_id: string | null;
  is_premium: boolean;
  premium_expires_at: string | null;
  language: string;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: {
    id: string;
    email: string;
    app_metadata: Record<string, unknown>;
    user_metadata: Record<string, unknown>;
  };
}

export interface ProfileUpdatePayload {
  name?: string;
  nickname?: string;
  avatar_url?: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_location?: string | null;
  lunar_birth?: boolean;
  gender?: 'male' | 'female' | 'other' | null;
  mbti?: string | null;
  language?: string;
}
