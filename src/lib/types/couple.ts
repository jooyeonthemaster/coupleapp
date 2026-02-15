export interface Couple {
  id: string;
  user1_id: string;
  user2_id: string;
  anniversary_date: string | null;
  couple_name: string | null;
  pet_id: string | null;
  streak_days: number;
  status: 'active' | 'pending' | 'dissolved';
  created_at: string;
  updated_at: string;
}

export interface PartnerProfile {
  id: string;
  name: string;
  nickname: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  gender: 'male' | 'female' | 'other' | null;
  mbti: string | null;
}

export interface InviteCode {
  code: string;
  created_by: string;
  couple_id: string;
  expires_at: string;
  used: boolean;
  used_by: string | null;
}

export interface CoupleUpdatePayload {
  anniversary_date?: string | null;
  couple_name?: string | null;
}
