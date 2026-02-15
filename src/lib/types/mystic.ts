export interface BaZiPillar {
  heavenly_stem: string;
  earthly_branch: string;
  hidden_stems: string[];
  element: string;
  animal: string;
}

export interface BaZiChart {
  year_pillar: BaZiPillar;
  month_pillar: BaZiPillar;
  day_pillar: BaZiPillar;
  hour_pillar: BaZiPillar | null;
  day_master: string;
  day_master_element: string;
}

export interface ElementBalance {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
  dominant: string;
  deficient: string;
}

export interface DestinyReading {
  id: string;
  user_id: string;
  bazi_chart: BaZiChart;
  element_balance: ElementBalance;
  personality_summary: string;
  career_guidance: string;
  relationship_guidance: string;
  health_guidance: string;
  lucky_elements: string[];
  lucky_colors: string[];
  lucky_numbers: number[];
  compatibility_score: number | null;
  created_at: string;
}

export interface DailyFortune {
  id: string;
  couple_id: string;
  fortune_date: string;
  summary: string;
  overall_score: number;
  lucky_color: string;
  lucky_number: number;
  emoji: string;
  detailed_reading: string | null;
  love_score: number | null;
  communication_score: number | null;
  activity_score: number | null;
  advice: string;
  element_energy: string | null;
  model_used: string | null;
  language: string;
  viewed_by_a: boolean;
  viewed_by_b: boolean;
  created_at: string;
}

export type TarotSpread = 'single' | 'three_card' | 'celtic_cross' | 'love';

export interface TarotCard {
  name: string;
  arcana: 'major' | 'minor';
  suit: string | null;
  number: number;
  is_reversed: boolean;
  image_key: string;
}

export interface TarotReading {
  id: string;
  user_id: string;
  spread_type: TarotSpread;
  question: string | null;
  cards: TarotCard[];
  interpretation: string;
  advice: string;
  created_at: string;
}

export interface FaceReading {
  id: string;
  user_id: string;
  image_url: string;
  face_shape: string;
  forehead_reading: string;
  eye_reading: string;
  nose_reading: string;
  mouth_reading: string;
  overall_fortune: string;
  personality_traits: string[];
  created_at: string;
}

export interface PalmReading {
  id: string;
  user_id: string;
  image_url: string;
  hand_type: 'left' | 'right';
  life_line: string;
  heart_line: string;
  head_line: string;
  fate_line: string | null;
  overall_reading: string;
  created_at: string;
}

export interface MBTIAnalysis {
  id: string;
  user_id: string;
  mbti_type: string;
  description: string;
  strengths: string[];
  weaknesses: string[];
  love_style: string;
  communication_style: string;
  partner_compatibility: {
    partner_mbti: string;
    compatibility_score: number;
    tips: string[];
  } | null;
  created_at: string;
}
