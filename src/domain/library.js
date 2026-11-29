/**
 * Library logic: merge built-ins with your edits and custom foods, search,
 * and turn a library item + amount into nutrition / a FoodEntry.
 */
import { scaleToGrams, round, normalize } from './nutrition.js';
import { newId } from '../lib/id.js';

/** Grams is always available as a portion, on top of each item's own portions. */
export const GRAMS_PORTION = Object.freeze({ key: 'g', label: 'Grams', unit: 'g', grams: 1 });

const EDITABLE = ['name', 'aliases', 'category', 'portions', 'defaultPortion', 'per', 'note'];

/** Problems with a library food record (empty list = usable). */
export function validateFood(f) {
  const errors = [];
  const num = (v) => Number.isFinite(v) && v >= 0;
  if (!f || typeof f !== 'object') return ['not an object'];
  if (typeof f.id !== 'string' || !f.id) errors.push('missing id');
  if (typeof f.name !== 'string' || !f.name.trim()) errors.push('missing name');
  if (!Array.isArray(f.portions) || f.portions.length === 0) errors.push('no portions');
  else if (f.portions.some((p) => !p || typeof p.key !== 'string' || !(p.grams > 0))) errors.push('a portion has no key or weight');
  else if (!f.portions.some((p) => p.key === f.defaultPortion)) errors.push('default portion not found');
  if (!f.per || !(f.per.grams > 0) || !['kcal', 'protein', 'carbs', 'fat'].every((k) => num(f.per[k]))) errors.push('nutrition missing or invalid');
  if (f.aliases != null && !Array.isArray(f.aliases)) errors.push('aliases must be a list');
  return errors;
}

/**
 * Built-ins + overrides + custom foods → one list.
 * Records that fail validateFood (e.g. from a hand-edited backup) are skipped
 * rather than crashing the app; an invalid override falls back to the built-in.
 * An override only replaces the fields it contains, and marks the item `edited`.
 */
export function mergeLibrary(builtIns, overrides = [], customFoods = []) {
  const byId = new Map(overrides.map((o) => [o.id, o]));
  const merged = builtIns.map((item) => {
    const o = byId.get(item.id);
    if (!o) return item;
    const patch = Object.fromEntries(EDITABLE.filter((k) => k in o).map((k) => [k, o[k]]));
    const next = { ...item, ...patch, edited: true };
    return validateFood(next).length ? item : next;
  });
  const builtInIds = new Set(builtIns.map((b) => b.id));
  const custom = customFoods.filter((c) => !builtInIds.has(c?.id) && validateFood(c).length === 0);
  return [...merged, ...custom.map((c) => ({ ...c, builtIn: false }))];
}

/** Work out the override record for an edited built-in: only fields that differ. */
export function diffOverride(original, edited) {
  const o = { id: original.id };
  for (const k of EDITABLE) {
    if (JSON.stringify(original[k]) !== JSON.stringify(edited[k])) o[k] = edited[k];
  }
  return o;
}

export const normalizeText = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // drop Latin accents only (é → e); Indic vowel signs are kept
    .replace(/[^\p{L}\p{M}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Search by name and aliases. Every word you type must match the start of some
 * word in the name/aliases. Ranking: name starts with the query, then any name
 * word starts with it, then alias matches.
 */
export function searchLibrary(items, query) {
  const q = normalizeText(query);
  if (!q) return items;
  const qWords = q.split(' ');
  const scored = [];
  for (const item of items) {
    const name = normalizeText(item.name);
    const aliases = (item.aliases ?? []).map(normalizeText);
    const words = [name, ...aliases].join(' ').split(' ');
    const allMatch = qWords.every((qw) => words.some((w) => w.startsWith(qw)));
    if (!allMatch) continue;
    let score = 3;
    if (name.startsWith(q)) score = 0;
    else if (qWords.every((qw) => name.split(' ').some((w) => w.startsWith(qw)))) score = 1;
    else if (aliases.some((a) => a.startsWith(q))) score = 2;
    scored.push({ item, score });
  }
  return scored.sort((a, b) => a.score - b.score || a.item.name.localeCompare(b.item.name)).map((s) => s.item);
}

export function portionsFor(item) {
  return [...item.portions, GRAMS_PORTION];
}

export function findPortion(item, key) {
  return portionsFor(item).find((p) => p.key === key) ?? item.portions.find((p) => p.key === item.defaultPortion);
}

/** Grams eaten for `quantity` of the given portion. */
export function gramsFor(item, portionKey, quantity) {
  const p = findPortion(item, portionKey);
  const q = Number(quantity);
  return Number.isFinite(q) && q > 0 ? p.grams * q : 0;
}

/** Nutrition for an amount in grams. */
export function nutritionForGrams(item, grams) {
  return scaleToGrams(item.per, item.per.grams, grams);
}

/** Readable amount, e.g. "2 × Medium", "1.5 katori", "80 g". */
export function describeAmount(item, portionKey, quantity) {
  const p = findPortion(item, portionKey);
  const q = Number(quantity);
  if (p.key === 'g') return `${q} g`;
  if (['small', 'medium', 'large'].includes(p.key)) return `${q} ${p.unit}${q === 1 ? '' : 's'} (${p.label.toLowerCase()})`;
  return `${q} ${p.label.toLowerCase()}`;
}

/**
 * Fields for a FoodEntry (date and meal added by the caller).
 * `grams` can be given to override the portion weight (e.g. you weighed it).
 */
export function entryFieldsFromLibrary(item, { portionKey, quantity, grams }) {
  const p = findPortion(item, portionKey);
  const g = grams ?? gramsFor(item, p.key, quantity);
  return {
    name: item.name,
    source: 'library',
    libraryItemId: item.id,
    portionKey: p.key,
    quantity: Number(quantity),
    unit: p.unit,
    // If you typed a weighed amount, say so; otherwise "1 piece (medium)" would hide it.
    amountLabel:
      grams != null && Math.round(grams) !== Math.round(gramsFor(item, p.key, quantity))
        ? `${Math.round(g)} g (weighed)`
        : describeAmount(item, p.key, quantity),
    grams: Math.round(g),
    nutrition: round(nutritionForGrams(item, g)),
  };
}

/** Build a custom food from a simple form: one serving and its nutrition. */
export function makeCustomFood({ id, name, category = 'extra', servingLabel, unit = 'piece', grams, nutrition, aliases = [], note = '' }) {
  const n = normalize(nutrition);
  const g = Number(grams) > 0 ? Number(grams) : 100;
  if (!String(name ?? '').trim()) throw new Error('Name is required');
  return {
    id: id ?? newId('food'),
    name: String(name).trim(),
    category,
    aliases,
    portions: [{ key: 'serving', label: servingLabel?.trim() || `1 ${unit}`, unit, grams: g }],
    defaultPortion: 'serving',
    per: { grams: g, ...n },
    note,
    source: 'custom',
    builtIn: false,
  };
}
