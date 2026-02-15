import type { HeavenlyStem, Element, YinYang } from './types';

export interface StemInfo {
  character: HeavenlyStem;
  element: Element;
  yinYang: YinYang;
  meaning: string;
}

export const HEAVENLY_STEMS: StemInfo[] = [
  { character: '甲', element: 'wood',  yinYang: 'yang', meaning: 'Growing tree' },
  { character: '乙', element: 'wood',  yinYang: 'yin',  meaning: 'Flexible vine' },
  { character: '丙', element: 'fire',  yinYang: 'yang', meaning: 'Blazing sun' },
  { character: '丁', element: 'fire',  yinYang: 'yin',  meaning: 'Candle flame' },
  { character: '戊', element: 'earth', yinYang: 'yang', meaning: 'Mountain' },
  { character: '己', element: 'earth', yinYang: 'yin',  meaning: 'Garden soil' },
  { character: '庚', element: 'metal', yinYang: 'yang', meaning: 'Sword' },
  { character: '辛', element: 'metal', yinYang: 'yin',  meaning: 'Jewelry' },
  { character: '壬', element: 'water', yinYang: 'yang', meaning: 'Ocean' },
  { character: '癸', element: 'water', yinYang: 'yin',  meaning: 'Rain' },
];

const STEM_ORDER: HeavenlyStem[] = [
  '甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸',
];

export function getStemInfo(stem: HeavenlyStem): StemInfo {
  const info = HEAVENLY_STEMS.find((s) => s.character === stem);
  if (!info) throw new Error(`Unknown stem: ${stem}`);
  return info;
}

export function getStemByIndex(index: number): StemInfo {
  const normalized = ((index % 10) + 10) % 10;
  return HEAVENLY_STEMS[normalized];
}

export function getStemIndex(stem: HeavenlyStem): number {
  return STEM_ORDER.indexOf(stem);
}

/**
 * Determine if two stems have a "he" (combination) relationship.
 * The classical pairings: 甲-己, 乙-庚, 丙-辛, 丁-壬, 戊-癸
 */
export function areStemsCombining(a: HeavenlyStem, b: HeavenlyStem): boolean {
  const pairs: [HeavenlyStem, HeavenlyStem][] = [
    ['甲', '己'],
    ['乙', '庚'],
    ['丙', '辛'],
    ['丁', '壬'],
    ['戊', '癸'],
  ];
  return pairs.some(
    ([x, y]) => (a === x && b === y) || (a === y && b === x),
  );
}

/**
 * Determine if two stems clash.
 * Stems clash when they are of the same element but opposite polarity and 6 apart.
 * Classical clashes: 甲-庚, 乙-辛, 丙-壬, 丁-癸
 */
export function areStemsClashing(a: HeavenlyStem, b: HeavenlyStem): boolean {
  const clashes: [HeavenlyStem, HeavenlyStem][] = [
    ['甲', '庚'],
    ['乙', '辛'],
    ['丙', '壬'],
    ['丁', '癸'],
  ];
  return clashes.some(
    ([x, y]) => (a === x && b === y) || (a === y && b === x),
  );
}
