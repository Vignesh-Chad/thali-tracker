/**
 * Daily totals, split into precisely-logged vs estimated food.
 * Estimated entries carry estimate.low / estimate.high; their `nutrition` is the midpoint.
 */
import { sum, ZERO } from './nutrition.js';

const isEstimated = (e) => Boolean(e.isEstimate && e.estimate?.low && e.estimate?.high);

/**
 * @returns {{
 *   total, precise, estimated,           // Nutrition (estimated uses midpoints)
 *   range: { low, high },                // whole-day Nutrition range (precise counted exactly)
 *   estimatedShare,                      // 0..1 of total kcal that is estimated
 *   count, estimatedCount
 * }}
 */
export function dayTotals(entries = []) {
  const precise = entries.filter((e) => !isEstimated(e));
  const est = entries.filter(isEstimated);
  const p = sum(precise.map((e) => e.nutrition));
  const e = sum(est.map((x) => x.nutrition));
  const total = sum([p, e]);
  const low = sum([p, ...est.map((x) => x.estimate.low)]);
  const high = sum([p, ...est.map((x) => x.estimate.high)]);
  return {
    total,
    precise: p,
    estimated: est.length ? e : { ...ZERO },
    range: { low, high },
    estimatedShare: total.kcal > 0 ? e.kcal / total.kcal : 0,
    count: entries.length,
    estimatedCount: est.length,
  };
}
