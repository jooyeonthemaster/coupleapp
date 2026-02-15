import type { EarthlyBranch, HeavenlyStem, Element } from './types';

export interface BranchInfo {
  character: EarthlyBranch;
  element: Element;
  animal: string;
  animalEmoji: string;
  hiddenStems: HeavenlyStem[];
  monthRange: string;
  hourRange: string;
}

export const EARTHLY_BRANCHES: BranchInfo[] = [
  {
    character: '子', element: 'water', animal: 'Rat', animalEmoji: '🐀',
    hiddenStems: ['癸'],
    monthRange: 'Dec', hourRange: '23:00-01:00',
  },
  {
    character: '丑', element: 'earth', animal: 'Ox', animalEmoji: '🐂',
    hiddenStems: ['己', '癸', '辛'],
    monthRange: 'Jan', hourRange: '01:00-03:00',
  },
  {
    character: '寅', element: 'wood', animal: 'Tiger', animalEmoji: '🐅',
    hiddenStems: ['甲', '丙', '戊'],
    monthRange: 'Feb', hourRange: '03:00-05:00',
  },
  {
    character: '卯', element: 'wood', animal: 'Rabbit', animalEmoji: '🐇',
    hiddenStems: ['乙'],
    monthRange: 'Mar', hourRange: '05:00-07:00',
  },
  {
    character: '辰', element: 'earth', animal: 'Dragon', animalEmoji: '🐉',
    hiddenStems: ['戊', '乙', '癸'],
    monthRange: 'Apr', hourRange: '07:00-09:00',
  },
  {
    character: '巳', element: 'fire', animal: 'Snake', animalEmoji: '🐍',
    hiddenStems: ['丙', '庚', '戊'],
    monthRange: 'May', hourRange: '09:00-11:00',
  },
  {
    character: '午', element: 'fire', animal: 'Horse', animalEmoji: '🐴',
    hiddenStems: ['丁', '己'],
    monthRange: 'Jun', hourRange: '11:00-13:00',
  },
  {
    character: '未', element: 'earth', animal: 'Goat', animalEmoji: '🐐',
    hiddenStems: ['己', '丁', '乙'],
    monthRange: 'Jul', hourRange: '13:00-15:00',
  },
  {
    character: '申', element: 'metal', animal: 'Monkey', animalEmoji: '🐒',
    hiddenStems: ['庚', '壬', '戊'],
    monthRange: 'Aug', hourRange: '15:00-17:00',
  },
  {
    character: '酉', element: 'metal', animal: 'Rooster', animalEmoji: '🐓',
    hiddenStems: ['辛'],
    monthRange: 'Sep', hourRange: '17:00-19:00',
  },
  {
    character: '戌', element: 'earth', animal: 'Dog', animalEmoji: '🐕',
    hiddenStems: ['戊', '辛', '丁'],
    monthRange: 'Oct', hourRange: '19:00-21:00',
  },
  {
    character: '亥', element: 'water', animal: 'Pig', animalEmoji: '🐖',
    hiddenStems: ['壬', '甲'],
    monthRange: 'Nov', hourRange: '21:00-23:00',
  },
];

const BRANCH_ORDER: EarthlyBranch[] = [
  '子', '丑', '寅', '卯', '辰', '巳',
  '午', '未', '申', '酉', '戌', '亥',
];

export function getBranchInfo(branch: EarthlyBranch): BranchInfo {
  const info = EARTHLY_BRANCHES.find((b) => b.character === branch);
  if (!info) throw new Error(`Unknown branch: ${branch}`);
  return info;
}

export function getBranchByIndex(index: number): BranchInfo {
  const normalized = ((index % 12) + 12) % 12;
  return EARTHLY_BRANCHES[normalized];
}

export function getBranchIndex(branch: EarthlyBranch): number {
  return BRANCH_ORDER.indexOf(branch);
}

/**
 * Six Harmonies (Liu He): Pairs of branches that combine.
 * 子-丑, 寅-亥, 卯-戌, 辰-酉, 巳-申, 午-未
 */
export function areBranchesCombining(a: EarthlyBranch, b: EarthlyBranch): boolean {
  const pairs: [EarthlyBranch, EarthlyBranch][] = [
    ['子', '丑'],
    ['寅', '亥'],
    ['卯', '戌'],
    ['辰', '酉'],
    ['巳', '申'],
    ['午', '未'],
  ];
  return pairs.some(
    ([x, y]) => (a === x && b === y) || (a === y && b === x),
  );
}

/**
 * Six Clashes (Liu Chong): Pairs of branches that clash (opposite directions).
 * 子-午, 丑-未, 寅-申, 卯-酉, 辰-戌, 巳-亥
 */
export function areBranchesClashing(a: EarthlyBranch, b: EarthlyBranch): boolean {
  const clashes: [EarthlyBranch, EarthlyBranch][] = [
    ['子', '午'],
    ['丑', '未'],
    ['寅', '申'],
    ['卯', '酉'],
    ['辰', '戌'],
    ['巳', '亥'],
  ];
  return clashes.some(
    ([x, y]) => (a === x && b === y) || (a === y && b === x),
  );
}

/**
 * Three Harmonies (San He): Groups of three branches that form a triangle.
 * 申-子-辰 (water), 亥-卯-未 (wood), 寅-午-戌 (fire), 巳-酉-丑 (metal)
 */
export function getTriangleGroup(branch: EarthlyBranch): {
  group: EarthlyBranch[];
  element: Element;
} | null {
  const groups: { group: EarthlyBranch[]; element: Element }[] = [
    { group: ['申', '子', '辰'], element: 'water' },
    { group: ['亥', '卯', '未'], element: 'wood' },
    { group: ['寅', '午', '戌'], element: 'fire' },
    { group: ['巳', '酉', '丑'], element: 'metal' },
  ];
  return groups.find((g) => g.group.includes(branch)) ?? null;
}

/**
 * Peach Blossom (Tao Hua): Romance/attraction indicator.
 * From day branch: 寅-午-戌 -> 卯, 巳-酉-丑 -> 午, 申-子-辰 -> 酉, 亥-卯-未 -> 子
 */
export function getPeachBlossom(dayBranch: EarthlyBranch): EarthlyBranch {
  if (['寅', '午', '戌'].includes(dayBranch)) return '卯';
  if (['巳', '酉', '丑'].includes(dayBranch)) return '午';
  if (['申', '子', '辰'].includes(dayBranch)) return '酉';
  return '子'; // 亥, 卯, 未
}
