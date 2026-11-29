/**
 * Targets and progress status. Pure functions.
 * A Targets object is { calories, calorieTolerancePct, proteinMin, proteinMax }.
 * Saved targets are versioned by `effectiveFrom` date, so past days are always
 * judged against the targets you had on that day.
 */
import { DEFAULT_TARGETS } from '../config.js';

/** Returns a list of problems (empty if valid). */
export function validateTargets(t) {
  const errors = [];
  const pos = (v) => Number.isFinite(v) && v > 0;
  if (!pos(t.calories)) errors.push('Calorie target must be above 0.');
  if (!(Number.isFinite(t.calorieTolerancePct) && t.calorieTolerancePct >= 0 && t.calorieTolerancePct <= 50))
    errors.push('Tolerance must be between 0 and 50%.');
  if (!pos(t.proteinMin)) errors.push('Protein minimum must be above 0.');
  if (!pos(t.proteinMax)) errors.push('Protein maximum must be above 0.');
  if (pos(t.proteinMin) && pos(t.proteinMax) && t.proteinMin > t.proteinMax) errors.push('Protein minimum cannot be above the maximum.');
  return errors;
}

/**
 * Targets in force on `date`: the latest saved version with effectiveFrom <= date,
 * otherwise the defaults from config.js.
 */
export function targetsFor(date, versions = [], defaults = DEFAULT_TARGETS) {
  let best = null;
  for (const v of versions) {
    if (v.effectiveFrom <= date && (!best || v.effectiveFrom > best.effectiveFrom)) best = v;
  }
  if (!best) return { ...defaults };
  const { effectiveFrom, ...t } = best;
  return { ...defaults, ...t };
}

/** Add or replace the version for `effectiveFrom` (one version per day). */
export function upsertVersion(versions, effectiveFrom, targets) {
  const errors = validateTargets(targets);
  if (errors.length) throw new Error(errors.join(' '));
  const v = { effectiveFrom, ...targets };
  return [...versions.filter((x) => x.effectiveFrom !== effectiveFrom), v].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
}

/**
 * Protein status. Uses whole grams, the same rounding the screen shows, so
 * "100 g" never appears as "below range".
 * @returns {'below'|'in'|'above'}
 */
export function proteinStatus(grams, t) {
  const g = Math.round(Number(grams) || 0);
  if (g < t.proteinMin) return 'below';
  if (g <= t.proteinMax) return 'in';
  return 'above';
}

export const PROTEIN_STATUS_LABEL = { below: 'Below range', in: 'In range', above: 'Above range' };

/** Protein bar geometry: the bar fills against the maximum; a marker shows the minimum. */
export function proteinBar(grams, t) {
  const g = Math.max(0, Number(grams) || 0);
  return {
    fillPct: Math.min(100, (g / t.proteinMax) * 100),
    minMarkerPct: Math.min(100, (t.proteinMin / t.proteinMax) * 100),
    toMin: Math.max(0, t.proteinMin - Math.round(g)),
    overBy: Math.max(0, Math.round(g) - t.proteinMax),
    status: proteinStatus(g, t),
  };
}

/** Calorie band that counts as "on target". */
export function calorieBand(t) {
  const d = (t.calories * t.calorieTolerancePct) / 100;
  return { low: t.calories - d, high: t.calories + d };
}

/**
 * Calorie progress for the day.
 * status: 'under' (below the band), 'on' (within ± tolerance), 'over' (above the band).
 */
export function calorieProgress(kcal, t) {
  const k = Math.max(0, Math.round(Number(kcal) || 0));
  const band = calorieBand(t);
  let status = 'on';
  if (k < Math.round(band.low)) status = 'under';
  else if (k > Math.round(band.high)) status = 'over';
  return {
    eaten: k,
    remaining: t.calories - k, // negative = over the target
    fillPct: Math.min(100, (k / t.calories) * 100),
    status,
    band,
  };
}

/** True if the day's kcal counts as hitting the calorie target (used by history). */
export const hitCalories = (kcal, t) => calorieProgress(kcal, t).status === 'on';
export const hitProtein = (g, t) => proteinStatus(g, t) === 'in';
