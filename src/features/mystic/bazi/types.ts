export type HeavenlyStem =
  | '甲' | '乙' | '丙' | '丁' | '戊'
  | '己' | '庚' | '辛' | '壬' | '癸';

export type EarthlyBranch =
  | '子' | '丑' | '寅' | '卯' | '辰' | '巳'
  | '午' | '未' | '申' | '酉' | '戌' | '亥';

export type Element = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

export type YinYang = 'yin' | 'yang';

export interface Pillar {
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  stemElement: Element;
  branchElement: Element;
  yinYang: YinYang;
}

export interface BaZiChart {
  yearPillar: Pillar;
  monthPillar: Pillar;
  dayPillar: Pillar;
  hourPillar: Pillar | null;
}

export interface ElementBalance {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
}

export type ElementInteraction = 'generating' | 'overcoming' | 'neutral';

export interface CompatibilityResult {
  score: number;
  strengths: string[];
  challenges: string[];
  elementHarmony: Record<Element, ElementInteraction>;
}

export const STEM_NAMES: Record<HeavenlyStem, string> = {
  '甲': 'Jia',
  '乙': 'Yi',
  '丙': 'Bing',
  '丁': 'Ding',
  '戊': 'Wu',
  '己': 'Ji',
  '庚': 'Geng',
  '辛': 'Xin',
  '壬': 'Ren',
  '癸': 'Gui',
};

export const BRANCH_NAMES: Record<EarthlyBranch, string> = {
  '子': 'Zi',
  '丑': 'Chou',
  '寅': 'Yin',
  '卯': 'Mao',
  '辰': 'Chen',
  '巳': 'Si',
  '午': 'Wu',
  '未': 'Wei',
  '申': 'Shen',
  '酉': 'You',
  '戌': 'Xu',
  '亥': 'Hai',
};

export const BRANCH_ANIMALS: Record<EarthlyBranch, string> = {
  '子': 'Rat',
  '丑': 'Ox',
  '寅': 'Tiger',
  '卯': 'Rabbit',
  '辰': 'Dragon',
  '巳': 'Snake',
  '午': 'Horse',
  '未': 'Goat',
  '申': 'Monkey',
  '酉': 'Rooster',
  '戌': 'Dog',
  '亥': 'Pig',
};

export const ELEMENT_COLORS: Record<Element, string> = {
  wood: '#14B8A6',
  fire: '#EF4444',
  earth: '#D97706',
  metal: '#94A3B8',
  water: '#3B82F6',
};

export const ELEMENT_EMOJI: Record<Element, string> = {
  wood: '🌿',
  fire: '🔥',
  earth: '🏔',
  metal: '⚔',
  water: '💧',
};
