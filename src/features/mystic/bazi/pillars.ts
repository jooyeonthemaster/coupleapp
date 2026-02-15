import type { HeavenlyStem, Pillar } from './types';
import { getStemByIndex, getStemIndex } from './stems';
import { getBranchByIndex } from './branches';

/**
 * Sexagenary cycle: Maps a cycle index (0-59) to a stem+branch pair.
 * stem index = cycleIndex % 10
 * branch index = cycleIndex % 12
 */
function pillarFromCycleIndex(cycleIndex: number): Pillar {
  const normalizedCycle = ((cycleIndex % 60) + 60) % 60;
  const stemInfo = getStemByIndex(normalizedCycle % 10);
  const branchInfo = getBranchByIndex(normalizedCycle % 12);

  return {
    stem: stemInfo.character,
    branch: branchInfo.character,
    stemElement: stemInfo.element,
    branchElement: branchInfo.element,
    yinYang: stemInfo.yinYang,
  };
}

/**
 * Calculate the Year Pillar from a Gregorian year.
 *
 * The Chinese New Year varies between Jan 21 and Feb 20, but for simplicity
 * this uses the common BaZi approximation where the year changes at Li Chun
 * (Feb 4). For precise calculations, the exact Li Chun date/time should be used.
 *
 * Cycle index formula: (year - 4) % 60
 * Example: 1984 -> (1984 - 4) % 60 = 0 -> 甲子 (Jiazi, Wood Rat)
 */
export function calculateYearPillar(year: number): Pillar {
  const cycleIndex = (year - 4) % 60;
  return pillarFromCycleIndex(cycleIndex);
}

/**
 * Calculate the Month Pillar.
 *
 * The month number here is the Chinese solar month (1-12), where:
 * Month 1 (寅) starts around Feb 4 (Li Chun).
 *
 * The month stem is derived from the year stem using the "Five Tigers Escape" method:
 * If year stem index is 0 or 5 (甲 or 己): month 1 stem is 丙 (index 2)
 * If year stem index is 1 or 6 (乙 or 庚): month 1 stem is 戊 (index 4)
 * If year stem index is 2 or 7 (丙 or 辛): month 1 stem is 庚 (index 6)
 * If year stem index is 3 or 8 (丁 or 壬): month 1 stem is 壬 (index 8)
 * If year stem index is 4 or 9 (戊 or 癸): month 1 stem is 甲 (index 0)
 *
 * Month branch: month 1 = 寅 (index 2), month 2 = 卯 (index 3), etc.
 */
export function calculateMonthPillar(
  year: number,
  month: number,
  yearStem: HeavenlyStem,
): Pillar {
  const yearStemIdx = getStemIndex(yearStem);
  const yearStemGroup = yearStemIdx % 5;

  // Starting stem index for month 1 (寅月) based on year stem group
  const monthStartStems = [2, 4, 6, 8, 0];
  const startStemIdx = monthStartStems[yearStemGroup];

  const monthStemIdx = (startStemIdx + (month - 1)) % 10;
  const monthBranchIdx = (month + 1) % 12; // month 1 -> branch 2 (寅)

  const stemInfo = getStemByIndex(monthStemIdx);
  const branchInfo = getBranchByIndex(monthBranchIdx);

  return {
    stem: stemInfo.character,
    branch: branchInfo.character,
    stemElement: stemInfo.element,
    branchElement: branchInfo.element,
    yinYang: stemInfo.yinYang,
  };
}

/**
 * Calculate the Day Pillar using Julian Day Number.
 *
 * The day pillar repeats on a 60-day sexagenary cycle. We use the standard
 * Julian Day Number (JDN) calculation and a known reference point.
 *
 * Reference: Jan 1, 1900 (JDN 2415021) was day cycle index 0 (甲子).
 * Actual reference: 甲子 day = JDN 11 (Julian proleptic). A more practical
 * reference: March 1, 2000 (JDN 2451605) corresponds to cycle index 12.
 */
export function calculateDayPillar(date: Date): Pillar {
  const jdn = gregorianToJDN(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  );

  // Reference: JDN 2451911 = Jan 1, 2001 = cycle index 58 (壬戌)
  // So cycle index = (jdn - 2451911 + 58) % 60
  const cycleIndex = ((jdn - 2451911 + 58) % 60 + 60) % 60;
  return pillarFromCycleIndex(cycleIndex);
}

/**
 * Calculate the Hour Pillar from the hour (0-23) and day stem.
 *
 * Each Chinese "hour" (shi chen) is 2 real hours:
 * 子 (23-1), 丑 (1-3), 寅 (3-5), 卯 (5-7), 辰 (7-9), 巳 (9-11),
 * 午 (11-13), 未 (13-15), 申 (15-17), 酉 (17-19), 戌 (19-21), 亥 (21-23)
 *
 * Hour stem is derived from day stem using "Five Rats Escape" method:
 * Similar to month stem derivation but for hours.
 */
export function calculateHourPillar(
  hour: number,
  dayStem: HeavenlyStem,
): Pillar | null {
  if (hour < 0 || hour > 23) return null;

  // Map 24-hour to branch index
  // 23:00-01:00 = 子 (0), 01:00-03:00 = 丑 (1), etc.
  const hourBranchIdx = hour === 23 ? 0 : Math.floor((hour + 1) / 2);

  const dayStemIdx = getStemIndex(dayStem);
  const dayStemGroup = dayStemIdx % 5;

  // Starting stem index for hour 子 based on day stem group
  // 甲/己 day -> 甲 hour start (0)
  // 乙/庚 day -> 丙 hour start (2)
  // 丙/辛 day -> 戊 hour start (4)
  // 丁/壬 day -> 庚 hour start (6)
  // 戊/癸 day -> 壬 hour start (8)
  const hourStartStems = [0, 2, 4, 6, 8];
  const startStemIdx = hourStartStems[dayStemGroup];

  const hourStemIdx = (startStemIdx + hourBranchIdx) % 10;

  const stemInfo = getStemByIndex(hourStemIdx);
  const branchInfo = getBranchByIndex(hourBranchIdx);

  return {
    stem: stemInfo.character,
    branch: branchInfo.character,
    stemElement: stemInfo.element,
    branchElement: branchInfo.element,
    yinYang: stemInfo.yinYang,
  };
}

/**
 * Convert Gregorian date to Julian Day Number.
 * Algorithm from Meeus, "Astronomical Algorithms".
 */
function gregorianToJDN(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;

  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Determine the Chinese solar month from a Gregorian date.
 * Approximate boundaries using the midpoint of each solar term.
 * Month 1 (寅) starts around Feb 4.
 */
export function getChineseMonth(date: Date): number {
  const month = date.getMonth() + 1; // 1-12
  const day = date.getDate();

  // Approximate Li Chun boundaries (start of each Chinese month)
  // Month 1 = ~Feb 4, Month 2 = ~Mar 6, Month 3 = ~Apr 5, etc.
  const boundaries = [
    { gMonth: 2, gDay: 4 },   // Month 1
    { gMonth: 3, gDay: 6 },   // Month 2
    { gMonth: 4, gDay: 5 },   // Month 3
    { gMonth: 5, gDay: 6 },   // Month 4
    { gMonth: 6, gDay: 6 },   // Month 5
    { gMonth: 7, gDay: 7 },   // Month 6
    { gMonth: 8, gDay: 7 },   // Month 7
    { gMonth: 9, gDay: 8 },   // Month 8
    { gMonth: 10, gDay: 8 },  // Month 9
    { gMonth: 11, gDay: 7 },  // Month 10
    { gMonth: 12, gDay: 7 },  // Month 11
    { gMonth: 1, gDay: 6 },   // Month 12
  ];

  // Find which Chinese month this date falls into
  for (let i = boundaries.length - 1; i >= 0; i--) {
    const b = boundaries[i];
    if (month > b.gMonth || (month === b.gMonth && day >= b.gDay)) {
      return ((i) % 12) + 1;
    }
  }

  // Before Feb 4: still the 12th month of the previous year
  return 12;
}

/**
 * Get the Chinese year considering Li Chun (Feb 4).
 * Before Feb 4, the Chinese year is the previous Gregorian year.
 */
export function getChineseYear(date: Date): number {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if (month < 2 || (month === 2 && day < 4)) {
    return date.getFullYear() - 1;
  }
  return date.getFullYear();
}
