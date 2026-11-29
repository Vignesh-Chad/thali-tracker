/** Macro energy breakdown for charts: kcal from protein, carbs and fat, with whole-number percentages that add to 100. */
import { macroKcal, normalize } from './nutrition.js';

export const MACROS = [
  { key: 'protein', label: 'Protein' },
  { key: 'carbs', label: 'Carbs' },
  { key: 'fat', label: 'Fat' },
];

/**
 * Round shares so they add up to exactly 100 (largest remainder method).
 * Returns zeros when the total is 0.
 */
export function roundPercents(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, rem: r - Math.floor(r) })).sort((a, b) => b.rem - a.rem);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

/**
 * @returns {{ parts: {key,label,grams,kcal,share,pct}[], totalKcal: number }}
 *   share: exact 0..1 (for widths); pct: whole-number % (for labels, sums to 100)
 */
export function macroBreakdown(n) {
  const x = normalize(n);
  const mk = macroKcal(x);
  const kcals = MACROS.map((m) => mk[m.key]);
  const pcts = roundPercents(kcals);
  return {
    totalKcal: mk.total,
    parts: MACROS.map((m, i) => ({
      ...m,
      grams: x[m.key],
      kcal: kcals[i],
      share: mk.total > 0 ? kcals[i] / mk.total : 0,
      pct: pcts[i],
    })),
  };
}
