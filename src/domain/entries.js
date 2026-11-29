/** Building and checking FoodEntry records. See docs/DESIGN.md §3.3. */
import { MEAL_TYPES, MEAL_BY_HOUR } from '../config.js';
import { isValidISODate } from '../lib/date.js';
import { newId } from '../lib/id.js';
import { normalize } from './nutrition.js';

export function defaultMealForHour(hour) {
  let meal = MEAL_BY_HOUR[0].meal;
  for (const slot of MEAL_BY_HOUR) if (hour >= slot.from) meal = slot.meal;
  return meal;
}

/** Create a new entry with defaults filled in. Throws if it is invalid. */
export function makeEntry(fields) {
  const entry = {
    id: fields.id ?? newId('e'),
    date: fields.date,
    mealType: fields.mealType,
    name: String(fields.name ?? '').trim(),
    source: fields.source ?? 'manual',
    libraryItemId: fields.libraryItemId ?? null,
    portionKey: fields.portionKey ?? null,
    amountLabel: fields.amountLabel ?? null,
    quantity: fields.quantity ?? null,
    unit: fields.unit ?? null,
    grams: fields.grams ?? null,
    nutrition: normalize(fields.nutrition),
    isEstimate: Boolean(fields.isEstimate),
    estimate: fields.estimate ?? null,
    createdAt: fields.createdAt ?? Date.now(),
  };
  const errors = validateEntry(entry);
  if (errors.length) throw new Error(errors.join('; '));
  return entry;
}

/** Returns a list of problems (empty if the entry is valid). */
export function validateEntry(e) {
  const errors = [];
  if (!e || typeof e !== 'object') return ['not an object'];
  if (!e.id) errors.push('missing id');
  if (!isValidISODate(e.date)) errors.push('invalid date');
  if (!MEAL_TYPES.includes(e.mealType)) errors.push('invalid meal type');
  if (!e.name || !String(e.name).trim()) errors.push('name is required');
  if (!e.nutrition || typeof e.nutrition !== 'object') errors.push('missing nutrition');
  if (e.isEstimate && !e.estimate) errors.push('estimate details missing');
  return errors;
}

/** Group a day's entries by meal, in MEAL_TYPES order, oldest first within a meal. */
export function groupByMeal(entries) {
  const groups = Object.fromEntries(MEAL_TYPES.map((m) => [m, []]));
  for (const e of entries) (groups[e.mealType] ?? groups.snack).push(e);
  for (const m of MEAL_TYPES) groups[m].sort((a, b) => a.createdAt - b.createdAt);
  return groups;
}
