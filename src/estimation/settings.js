/**
 * ─────────────────────────────────────────────────────────────
 *  ESTIMATION SETTINGS: tune these numbers freely.
 * ─────────────────────────────────────────────────────────────
 * Nothing in the UI hard-codes these values; change them here and every
 * estimate (and the slider labels) follows. Run `npm test` afterwards: the
 * tests check the logic (e.g. low ≤ mid ≤ high), not these exact values,
 * except where noted.
 */

/** Portion size multipliers when you pick Small / Medium / Large. */
export const SIZE_FACTORS = { small: 0.7, medium: 1, large: 1.4 };

/**
 * "How much of the main food (rice, roti, the dish itself)?" slider.
 * Applied to the whole portion.
 */
export const AMOUNT_FACTORS = { less: 0.8, normal: 1, more: 1.25 };

/**
 * Extra oil or ghee added on top (beyond what the recipe already assumes),
 * in grams of fat for the whole entry. 1 tsp ≈ 5 g, 1 tbsp ≈ 15 g; fat = 9 kcal/g.
 * (A test checks that 1 tsp adds 45 kcal and 1 tbsp adds 135 kcal.)
 */
export const FAT_ADDED_G = { none: 0, tsp: 5, tbsp: 15 };
export const FAT_ADDED_LABEL = { none: 'None', tsp: '1 tsp', tbsp: '1 tbsp' };

/**
 * Uncertainty band (±) used when the base is known more precisely than a
 * category guess:
 *  - library: a library food whose portion you eyeballed (recipes vary)
 *  - correction: a value you saved yourself
 */
export const BANDS = { library: 0.15, correction: 0.1 };

/** Grams per household unit, used to convert e.g. "1 plate" of a katori-based dish. */
export const UNIT_GRAMS = { katori: 150, bowl: 250, plate: 250, cup: 150, glass: 250, handful: 30, tbsp: 15, tsp: 5 };

/** Units offered for counting, per base unit of a category/food. */
export const COUNT_UNITS = {
  katori: ['katori', 'bowl', 'plate', 'cup'],
  bowl: ['bowl', 'katori', 'plate'],
  plate: ['plate', 'katori', 'bowl'],
  cup: ['cup', 'glass', 'katori'],
  glass: ['glass', 'cup'],
  handful: ['handful', 'katori'],
  piece: ['piece'],
};
