import type { Element, ElementInteraction } from './types';

/**
 * The Five Elements Generating Cycle (Sheng):
 * Wood -> Fire -> Earth -> Metal -> Water -> Wood
 *
 * Wood fuels Fire, Fire creates Earth (ash), Earth bears Metal,
 * Metal collects Water, Water nourishes Wood.
 */
const GENERATING_CYCLE: Record<Element, Element> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

/**
 * The Five Elements Overcoming Cycle (Ke):
 * Wood -> Earth -> Water -> Fire -> Metal -> Wood
 *
 * Wood parts Earth, Earth dams Water, Water quenches Fire,
 * Fire melts Metal, Metal chops Wood.
 */
const OVERCOMING_CYCLE: Record<Element, Element> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

/**
 * Returns true if element `a` generates element `b`.
 */
export function isGenerating(a: Element, b: Element): boolean {
  return GENERATING_CYCLE[a] === b;
}

/**
 * Returns true if element `a` overcomes element `b`.
 */
export function isOvercoming(a: Element, b: Element): boolean {
  return OVERCOMING_CYCLE[a] === b;
}

/**
 * Returns the element that `source` generates.
 */
export function getGeneratingElement(source: Element): Element {
  return GENERATING_CYCLE[source];
}

/**
 * Returns the element that `source` overcomes (controls).
 */
export function getOvercomingElement(source: Element): Element {
  return OVERCOMING_CYCLE[source];
}

/**
 * Returns the element that generates `target`.
 */
export function getParentElement(target: Element): Element {
  const entries = Object.entries(GENERATING_CYCLE) as [Element, Element][];
  const parent = entries.find(([, child]) => child === target);
  return parent![0];
}

/**
 * Returns the element that overcomes `target`.
 */
export function getControllerElement(target: Element): Element {
  const entries = Object.entries(OVERCOMING_CYCLE) as [Element, Element][];
  const controller = entries.find(([, victim]) => victim === target);
  return controller![0];
}

/**
 * Determine the interaction type between two elements.
 */
export function getElementInteraction(a: Element, b: Element): ElementInteraction {
  if (a === b) return 'neutral';
  if (isGenerating(a, b) || isGenerating(b, a)) return 'generating';
  if (isOvercoming(a, b) || isOvercoming(b, a)) return 'overcoming';
  return 'neutral';
}

/**
 * Calculate harmony score between two elements (0-100).
 * Same element: 80, Generating: 90, Overcoming: 40, Neutral: 60
 */
export function getElementHarmonyScore(a: Element, b: Element): number {
  if (a === b) return 80;
  if (isGenerating(a, b) || isGenerating(b, a)) return 90;
  if (isOvercoming(a, b) || isOvercoming(b, a)) return 40;
  return 60;
}

/**
 * All five elements in cycle order.
 */
export const ELEMENT_ORDER: Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];
