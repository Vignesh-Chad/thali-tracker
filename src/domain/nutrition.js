/**
 * Nutrition maths. Pure functions, no UI and no storage.
 * A Nutrition object is { kcal, protein, carbs, fat }: kcal, then grams.
 */
import { KCAL_PER_GRAM } from '../config.js';

export const ZERO = Object.freeze({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
const KEYS = ['kcal', 'protein', 'carbs', 'fat'];

/** Make a clean Nutrition object: missing, negative or non-numeric values become 0. */
export function normalize(n = {}) {
  const out = {};
  for (const k of KEYS) {
    const v = Number(n[k]);
    out[k] = Number.isFinite(v) && v > 0 ? v : 0;
  }
  return out;
}

/** Multiply every field by a factor (e.g. 1.5 katori). */
export function multiply(n, factor) {
  const f = Number.isFinite(factor) && factor > 0 ? factor : 0;
  const src = normalize(n);
  return { kcal: src.kcal * f, protein: src.protein * f, carbs: src.carbs * f, fat: src.fat * f };
}

/** Scale per-serving nutrition (for servingGrams) to an eaten weight in grams. */
export function scaleToGrams(perServing, servingGrams, grams) {
  if (!(servingGrams > 0)) return { ...ZERO };
  return multiply(perServing, grams / servingGrams);
}

/** Add up a list of Nutrition objects. */
export function sum(list) {
  return list.reduce(
    (acc, n) => {
      const x = normalize(n);
      return {
        kcal: acc.kcal + x.kcal,
        protein: acc.protein + x.protein,
        carbs: acc.carbs + x.carbs,
        fat: acc.fat + x.fat,
      };
    },
    { ...ZERO },
  );
}

/**
 * kcal from each macro using 4/4/9. The total can differ slightly from the
 * listed kcal because of fibre, alcohol and rounding in food tables.
 */
export function macroKcal(n) {
  const x = normalize(n);
  const protein = x.protein * KCAL_PER_GRAM.protein;
  const carbs = x.carbs * KCAL_PER_GRAM.carbs;
  const fat = x.fat * KCAL_PER_GRAM.fat;
  return { protein, carbs, fat, total: protein + carbs + fat };
}

/** Round for display/storage: kcal to whole numbers, grams to 1 decimal. */
export function round(n) {
  const x = normalize(n);
  const r1 = (v) => Math.round(v * 10) / 10;
  return { kcal: Math.round(x.kcal), protein: r1(x.protein), carbs: r1(x.carbs), fat: r1(x.fat) };
}
