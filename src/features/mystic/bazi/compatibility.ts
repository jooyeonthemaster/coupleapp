import type {
  BaZiChart,
  ElementBalance,
  CompatibilityResult,
  Element,
  ElementInteraction,
} from './types';
import { getStemInfo, areStemsCombining, areStemsClashing } from './stems';
import {
  getBranchInfo,
  areBranchesCombining,
  areBranchesClashing,
} from './branches';
import {
  getElementInteraction,
  getElementHarmonyScore,
  ELEMENT_ORDER,
} from './elements';

/**
 * Calculate the element balance from a BaZi chart.
 * Counts the weight of each element present in all pillars, including
 * hidden stems within branches.
 */
export function calculateElementBalance(chart: BaZiChart): ElementBalance {
  const balance: ElementBalance = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0,
  };

  const pillars = [
    chart.yearPillar,
    chart.monthPillar,
    chart.dayPillar,
    chart.hourPillar,
  ].filter(Boolean) as NonNullable<typeof chart.hourPillar>[];

  for (const pillar of pillars) {
    // Heavenly stem contributes 1.0
    balance[pillar.stemElement] += 1.0;

    // Earthly branch main element contributes 0.8
    balance[pillar.branchElement] += 0.8;

    // Hidden stems contribute 0.3 each
    const branchInfo = getBranchInfo(pillar.branch);
    for (const hiddenStem of branchInfo.hiddenStems) {
      const stemInfo = getStemInfo(hiddenStem);
      balance[stemInfo.element] += 0.3;
    }
  }

  // Round to 1 decimal place
  for (const el of ELEMENT_ORDER) {
    balance[el] = Math.round(balance[el] * 10) / 10;
  }

  return balance;
}

/**
 * Get the dominant and deficient elements from a balance.
 */
export function getDominantAndDeficient(balance: ElementBalance): {
  dominant: Element;
  deficient: Element;
} {
  let maxEl: Element = 'wood';
  let minEl: Element = 'wood';
  let maxVal = 0;
  let minVal = Infinity;

  for (const el of ELEMENT_ORDER) {
    if (balance[el] > maxVal) {
      maxVal = balance[el];
      maxEl = el;
    }
    if (balance[el] < minVal) {
      minVal = balance[el];
      minEl = el;
    }
  }

  return { dominant: maxEl, deficient: minEl };
}

/**
 * Calculate compatibility between two BaZi charts.
 *
 * The score is derived from multiple factors:
 * 1. Day Stem harmony (the most important factor in relationship compatibility)
 * 2. Element balance complementarity
 * 3. Branch interactions (combinations and clashes)
 * 4. Overall element harmony
 */
export function calculateCompatibility(
  chartA: BaZiChart,
  chartB: BaZiChart,
): CompatibilityResult {
  let score = 50; // Start at neutral
  const strengths: string[] = [];
  const challenges: string[] = [];

  // 1. Day Stem analysis (weight: 30 points max)
  const dayStemA = chartA.dayPillar.stem;
  const dayStemB = chartB.dayPillar.stem;
  const stemInfoA = getStemInfo(dayStemA);
  const stemInfoB = getStemInfo(dayStemB);

  if (areStemsCombining(dayStemA, dayStemB)) {
    score += 25;
    strengths.push('Day stems form a natural combination - deep innate connection');
  } else if (areStemsClashing(dayStemA, dayStemB)) {
    score -= 15;
    challenges.push('Day stems clash - may experience friction in daily life');
  }

  // Day stem element interaction
  const dayStemHarmony = getElementHarmonyScore(
    stemInfoA.element,
    stemInfoB.element,
  );
  score += Math.round((dayStemHarmony - 60) * 0.2);

  if (stemInfoA.element === stemInfoB.element) {
    strengths.push('Same day master element - natural understanding');
  }

  // 2. Element balance complementarity (weight: 20 points max)
  const balanceA = calculateElementBalance(chartA);
  const balanceB = calculateElementBalance(chartB);
  const { dominant: domA, deficient: defA } = getDominantAndDeficient(balanceA);
  const { dominant: domB, deficient: defB } = getDominantAndDeficient(balanceB);

  if (domA === defB || domB === defA) {
    score += 15;
    strengths.push('Your element strengths complement each other\'s weaknesses');
  }

  // Check if one partner's strong element generates the other's weak element
  const genScore = calculateGeneratingComplementarity(balanceA, balanceB);
  score += Math.round(genScore * 0.1);

  // 3. Branch interactions (weight: 15 points max)
  const branchPairsToCheck: [
    { label: string; branchA: typeof chartA.dayPillar.branch; branchB: typeof chartB.dayPillar.branch },
  ][] = [];

  // Day branches are most important
  if (areBranchesCombining(chartA.dayPillar.branch, chartB.dayPillar.branch)) {
    score += 12;
    strengths.push('Day branches form a harmony - strong emotional bond');
  } else if (areBranchesClashing(chartA.dayPillar.branch, chartB.dayPillar.branch)) {
    score -= 10;
    challenges.push('Day branches clash - need patience in daily interactions');
  }

  // Year branches (social/family compatibility)
  if (areBranchesCombining(chartA.yearPillar.branch, chartB.yearPillar.branch)) {
    score += 8;
    strengths.push('Year branches harmonize - families blend well together');
  } else if (areBranchesClashing(chartA.yearPillar.branch, chartB.yearPillar.branch)) {
    score -= 5;
    challenges.push('Year branches conflict - may face generational differences');
  }

  // Month branches (career/lifestyle)
  if (areBranchesCombining(chartA.monthPillar.branch, chartB.monthPillar.branch)) {
    score += 5;
    strengths.push('Month branches align - compatible life goals');
  }

  // 4. Element harmony overview
  const elementHarmony: Record<Element, ElementInteraction> = {
    wood: 'neutral',
    fire: 'neutral',
    earth: 'neutral',
    metal: 'neutral',
    water: 'neutral',
  };

  for (const el of ELEMENT_ORDER) {
    const interaction = getElementInteraction(stemInfoA.element, stemInfoB.element);
    // Compare each element's strength in both charts
    const diff = Math.abs(balanceA[el] - balanceB[el]);
    if (diff > 2) {
      elementHarmony[el] = 'overcoming';
    } else if (diff < 1) {
      elementHarmony[el] = 'generating';
    }
  }

  // Yin-Yang balance bonus
  if (stemInfoA.yinYang !== stemInfoB.yinYang) {
    score += 5;
    strengths.push('Complementary Yin-Yang energy - balance in the relationship');
  }

  // Clamp and provide fallback messages
  score = Math.max(0, Math.min(100, score));

  if (strengths.length === 0) {
    strengths.push('Unique pairing with room for growth together');
  }
  if (challenges.length === 0) {
    challenges.push('Generally harmonious with minor adjustments needed');
  }

  return {
    score,
    strengths,
    challenges,
    elementHarmony,
  };
}

/**
 * Helper: Calculate how well the generating cycle works between two balance profiles.
 * Returns a score from -10 to +10.
 */
function calculateGeneratingComplementarity(
  a: ElementBalance,
  b: ElementBalance,
): number {
  let complementScore = 0;

  // For each element that A is strong in, check if it generates an element B needs
  for (const el of ELEMENT_ORDER) {
    const aStrength = a[el];
    const bStrength = b[el];

    // If A has surplus and B has deficit, that is complementary
    if (aStrength > 2 && bStrength < 1) {
      complementScore += 3;
    } else if (bStrength > 2 && aStrength < 1) {
      complementScore += 3;
    }
  }

  return Math.min(10, complementScore);
}
