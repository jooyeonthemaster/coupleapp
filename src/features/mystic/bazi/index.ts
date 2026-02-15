import type { BaZiChart } from './types';
import { calculateYearPillar, calculateMonthPillar, calculateDayPillar, calculateHourPillar, getChineseYear, getChineseMonth } from './pillars';

export type { BaZiChart, Pillar, ElementBalance, CompatibilityResult, Element, YinYang, HeavenlyStem, EarthlyBranch } from './types';
export { STEM_NAMES, BRANCH_NAMES, BRANCH_ANIMALS, ELEMENT_COLORS, ELEMENT_EMOJI } from './types';
export { getStemInfo, HEAVENLY_STEMS, areStemsCombining, areStemsClashing } from './stems';
export { getBranchInfo, EARTHLY_BRANCHES, areBranchesCombining, areBranchesClashing, getPeachBlossom } from './branches';
export { isGenerating, isOvercoming, getElementInteraction, getElementHarmonyScore, ELEMENT_ORDER } from './elements';
export { calculateYearPillar, calculateMonthPillar, calculateDayPillar, calculateHourPillar } from './pillars';
export { calculateElementBalance, calculateCompatibility, getDominantAndDeficient } from './compatibility';

/**
 * Main entry point: Calculate a complete BaZi (Four Pillars of Destiny) chart
 * from a birth date and optional birth time.
 *
 * @param birthDate - The birth date as a JavaScript Date object
 * @param birthTime - Optional birth time in "HH:mm" format (24-hour). Null if unknown.
 * @param _timezone - Reserved for future timezone adjustment (currently unused)
 * @returns A complete BaZi chart with year, month, day, and optionally hour pillars
 */
export function calculateBaZi(
  birthDate: Date,
  birthTime: string | null,
  _timezone?: string,
): BaZiChart {
  // Determine the Chinese calendar year and month
  const chineseYear = getChineseYear(birthDate);
  const chineseMonth = getChineseMonth(birthDate);

  // Calculate each pillar
  const yearPillar = calculateYearPillar(chineseYear);
  const monthPillar = calculateMonthPillar(chineseYear, chineseMonth, yearPillar.stem);
  const dayPillar = calculateDayPillar(birthDate);

  let hourPillar = null;
  if (birthTime) {
    const [hoursStr] = birthTime.split(':');
    const hours = parseInt(hoursStr, 10);
    if (!isNaN(hours) && hours >= 0 && hours <= 23) {
      hourPillar = calculateHourPillar(hours, dayPillar.stem);
    }
  }

  return {
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
  };
}
