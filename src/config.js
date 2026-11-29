/**
 * ─────────────────────────────────────────────────────────────
 *  THALI TRACKER CONFIG: change your targets here.
 * ─────────────────────────────────────────────────────────────
 * These are the defaults. Values you change in Settings are saved in the
 * browser and take priority over these, starting from the day you change them.
 */
export const DEFAULT_TARGETS = {
  /** Daily calorie target (kcal). */
  calories: 1900,
  /** A day counts as "on calorie target" if it is within ± this % of the target. */
  calorieTolerancePct: 10,
  /** Protein range in grams. Below min = "below range"; above max = "above range". */
  proteinMin: 100,
  proteinMax: 150,
};

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

/**
 * Default meal type picked when you open "Add food", based on the hour.
 * Each entry means: from this hour onwards (24-hour clock).
 */
export const MEAL_BY_HOUR = [
  { from: 0, meal: 'breakfast' },
  { from: 11, meal: 'lunch' },
  { from: 16, meal: 'snack' },
  { from: 19, meal: 'dinner' },
];

/** Household measures in ml (or grams for solid pieces). Used to convert units. */
export const UNIT_ML = {
  katori: 150,
  cup: 240,
  glass: 250,
  tbsp: 15,
  tsp: 5,
};

/** kcal per gram of each macro (Atwater factors). */
export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 };
