/**
 * ─────────────────────────────────────────────────────────────
 *  ESTIMATOR: turns "what I ate, roughly" into a kcal/macro RANGE.
 * ─────────────────────────────────────────────────────────────
 * Pure functions, no UI and no storage. Tunable numbers live in
 * ./settings.js (multipliers, bands) and ./categories.js (category ranges).
 *
 * HOW AN ESTIMATE IS BUILT
 *  1. Pick a base, in this order of trust:
 *       a. your saved CORRECTION for this food name    → your value, ±10%
 *       b. a LIBRARY food (picked, or exact name match) → library value, ±15%
 *       c. a CATEGORY (picked by you, or matched by keyword) → the category's kcal range
 *       d. the GENERIC fallback                          → a deliberately wide range
 *     Every path except (a)/(b) records an assumption you can see and correct.
 *  2. × portion (from the controls, else from the text, e.g. "2 katori"): Small/Medium/Large (SIZE_FACTORS, or the food's own size weights),
 *     or a count of katori/plates/pieces (converted via UNIT_GRAMS if needed).
 *  3. × amount: less / normal / more (AMOUNT_FACTORS).
 *  4. + extra oil/ghee: adds fat grams × 9 kcal to low, mid and high equally.
 *  Each step is recorded in `steps` so the UI can show what each control changed.
 *
 * RESULT
 *  { name, matchKey, basis, categoryKey, libraryItemId, low, mid, high,
 *    assumptions: string[], steps: [{ key, label, kcal: [low, high] }],
 *    quantity, unit, amountLabel, input }
 *  low ≤ mid ≤ high holds for every field (tested).
 */
import { SIZE_FACTORS, AMOUNT_FACTORS, FAT_ADDED_G, FAT_ADDED_LABEL, BANDS, UNIT_GRAMS } from './settings.js';
import { CATEGORIES, FALLBACK_CATEGORY, getCategory } from './categories.js';
import { parseDescription, portionFromParse } from './parse.js';
import { normalizeText } from '../domain/library.js';
import { multiply, normalize, round } from '../domain/nutrition.js';
import { KCAL_PER_GRAM } from '../config.js';

/** Key used to look up saved corrections: the food name without portion words. */
export function correctionKey(text) {
  const p = parseDescription(text);
  return normalizeText(p.name || text);
}

/**
 * Find the best category for a description.
 * @returns {{ key: string, keyword: string } | null}
 */
const PATTERNS = Object.entries(CATEGORIES).flatMap(([key, c]) =>
  c.keywords.map((kw) => ({ key, kw, priority: c.priority, re: new RegExp(`(^|\\s)${kw.replace(/\s+/g, '\\s+')}s?(?=\\s|$)`) })),
);

export function matchCategory(text) {
  const t = ` ${normalizeText(text)} `;
  let best = null;
  for (const { key, kw, re, priority } of PATTERNS) {
    if (!re.test(t)) continue;
    if (!best || priority > best.priority || (priority === best.priority && kw.length > best.keyword.length)) {
      best = { key, keyword: kw, priority };
    }
  }
  return best && { key: best.key, keyword: best.keyword };
}

/** Exact name/alias match in the library (no fuzzy guessing; the UI offers suggestions instead). */
export function exactLibraryMatch(library, name) {
  const n = normalizeText(name);
  if (!n) return null;
  return library.find((i) => normalizeText(i.name) === n || (i.aliases ?? []).some((a) => normalizeText(a) === n)) ?? null;
}

/** Nutrition for `kcal` split by macro share of energy. */
function fromSplit(kcal, split) {
  return {
    kcal,
    protein: (kcal * split.protein) / KCAL_PER_GRAM.protein,
    carbs: (kcal * split.carbs) / KCAL_PER_GRAM.carbs,
    fat: (kcal * split.fat) / KCAL_PER_GRAM.fat,
  };
}

const band = (mid, b) => ({ low: multiply(mid, 1 - b), mid: normalize(mid), high: multiply(mid, 1 + b) });
const addFat = (n, g) => ({ ...n, kcal: n.kcal + g * KCAL_PER_GRAM.fat, fat: n.fat + g });
const kcalPair = (r) => [Math.round(r.low.kcal), Math.round(r.high.kcal)];

function resolveBase(input, parsed, ctx) {
  const library = ctx.library ?? [];
  const corrections = ctx.corrections ?? [];
  const item = input.libraryItemId ? library.find((i) => i.id === input.libraryItemId) : exactLibraryMatch(library, parsed.name);
  const displayName = item?.name ?? (parsed.name ? parsed.name.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Unnamed food');
  const key = normalizeText(item?.name ?? parsed.name);

  const corr = key ? corrections.find((c) => c.matchKey === key) : null;
  if (corr) {
    return {
      basis: 'correction', name: corr.name ?? displayName, matchKey: key, item: null, category: null,
      unit: corr.serving.unit, unitLabel: corr.serving.label, grams: corr.serving.grams,
      range: band(corr.perServing, BANDS.correction),
      assumption: `Using your saved value for “${corr.name ?? displayName}”: ${corr.serving.label} = ${Math.round(corr.perServing.kcal)} kcal (±${BANDS.correction * 100}%).`,
    };
  }

  if (item) {
    const def = item.portions.find((p) => p.key === item.defaultPortion) ?? item.portions[0];
    return {
      basis: 'library', name: item.name, matchKey: key, item, category: null,
      unit: def.unit, unitLabel: def.label, grams: def.grams,
      range: band(item.per, BANDS.library),
      assumption: `Based on library food “${item.name}” (${def.label.toLowerCase()} ≈ ${def.grams} g, ${Math.round(item.per.kcal)} kcal), ±${BANDS.library * 100}% for how it was cooked.`,
    };
  }

  let category = input.categoryKey ? getCategory(input.categoryKey) : null;
  let how = 'chosen';
  let keyword = null;
  if (!category) {
    const m = matchCategory(parsed.name);
    if (m) {
      category = getCategory(m.key);
      how = 'matched';
      keyword = m.keyword;
    }
  }
  if (!category) {
    category = FALLBACK_CATEGORY;
    how = 'fallback';
  }
  const [lo, hi] = category.kcal;
  const range = {
    low: fromSplit(lo, category.split),
    mid: fromSplit((lo + hi) / 2, category.split),
    high: fromSplit(hi, category.split),
  };
  const rangeText = `${category.portion.label} ≈ ${category.portion.grams} g, ${lo}–${hi} kcal`;
  const assumption =
    how === 'fallback'
      ? `No category matched “${displayName}”, so a generic home-cooked dish was assumed (${rangeText}). Pick a closer category to narrow it.`
      : how === 'matched'
        ? `“${displayName}” isn’t in your library, so it was estimated as “${category.label}” (${rangeText}), from the word “${keyword}”.`
        : `Estimated as “${category.label}” (${rangeText}), the category you chose.`;
  return {
    basis: 'category', name: displayName, matchKey: key, item: null, category, how,
    unit: category.portion.unit, unitLabel: category.portion.label, grams: category.portion.grams,
    range, assumption,
  };
}

/** Portion multiplier relative to the base portion, plus a readable label. */
function portionFactor(portion, base) {
  if (!portion || portion.kind === 'size') {
    const size = portion?.size ?? 'medium';
    const sized = base.item?.portions.find((p) => p.key === size);
    const def = base.item?.portions.find((p) => p.key === base.item.defaultPortion);
    const factor = sized && def ? sized.grams / def.grams : (SIZE_FACTORS[size] ?? 1);
    const label = `${size[0].toUpperCase()}${size.slice(1)} ${base.unit === 'piece' ? 'piece' : base.unitLabel.replace(/^1 /, '')}`;
    return { factor, label, quantity: 1, unit: base.unit, size };
  }
  const count = Number(portion.count) > 0 ? Number(portion.count) : 0;
  let unit = portion.unit ?? base.unit;
  let perUnit = 1;
  if (unit !== base.unit) {
    const own = base.item?.portions.find((p) => p.unit === unit);
    const g = own?.grams ?? UNIT_GRAMS[unit];
    // A unit with no known weight (e.g. "pieces" of a katori dish) is read as the base unit, and labelled as such.
    if (g && base.grams) perUnit = g / base.grams;
    else unit = base.unit;
  }
  const unitWord = unit === 'piece' ? (count === 1 ? 'piece' : 'pieces') : unit;
  return { factor: count * perUnit, label: `${count} ${unitWord}`, quantity: count, unit };
}

/**
 * @param {{ text?: string, libraryItemId?: string, categoryKey?: string,
 *           portion?: {kind:'size', size:'small'|'medium'|'large'} | {kind:'count', count:number, unit:string},
 *           amount?: 'less'|'normal'|'more', fatAdded?: 'none'|'tsp'|'tbsp' }} input
 * @param {{ library?: object[], corrections?: object[] }} ctx
 */
export function estimate(input = {}, ctx = {}) {
  const parsed = parseDescription(input.text ?? '');
  const base = resolveBase(input, parsed, ctx);
  const steps = [];
  let r = base.range;
  steps.push({ key: 'base', label: `Base: ${base.unitLabel} ${base.basis === 'category' ? base.category.label.toLowerCase() : base.name}`, kcal: kcalPair(r) });

  // A portion picked in the UI wins; otherwise use one written in the text ("2 katori …").
  const usedPortion = input.portion ?? portionFromParse(parsed) ?? { kind: 'size', size: 'medium' };
  const p = portionFactor(usedPortion, base);
  const scale = (range, f) => ({ low: multiply(range.low, f), mid: multiply(range.mid, f), high: multiply(range.high, f) });
  r = scale(r, p.factor);
  steps.push({ key: 'portion', label: `Portion: ${p.label}${p.factor !== 1 ? ` (×${round({ protein: p.factor }).protein})` : ''}`, kcal: kcalPair(r) });

  const amount = input.amount && AMOUNT_FACTORS[input.amount] ? input.amount : 'normal';
  r = scale(r, AMOUNT_FACTORS[amount]);
  steps.push({ key: 'amount', label: `Amount: ${amount}${amount !== 'normal' ? ` (×${AMOUNT_FACTORS[amount]})` : ''}`, kcal: kcalPair(r) });

  const fat = input.fatAdded && input.fatAdded in FAT_ADDED_G ? input.fatAdded : 'none';
  const g = FAT_ADDED_G[fat];
  r = { low: addFat(r.low, g), mid: addFat(r.mid, g), high: addFat(r.high, g) };
  steps.push({ key: 'fat', label: `Extra oil/ghee: ${FAT_ADDED_LABEL[fat]}${g ? ` (+${g * KCAL_PER_GRAM.fat} kcal)` : ''}`, kcal: kcalPair(r) });

  return {
    name: base.name,
    matchKey: base.matchKey,
    basis: base.basis,
    categoryKey: base.category?.key ?? null,
    libraryItemId: base.item?.id ?? null,
    low: round(r.low),
    mid: round(r.mid),
    high: round(r.high),
    assumptions: [base.assumption],
    steps,
    baseUnit: base.unit,
    baseUnitLabel: base.unitLabel,
    baseGrams: base.grams,
    portion: usedPortion,
    quantity: p.quantity,
    unit: p.unit,
    amountLabel: `≈ ${p.label}`,
    input: { ...input, amount, fatAdded: fat },
  };
}

/** Saved correction record (one serving of the base unit). */
export function makeCorrection({ name, matchKey, serving, perServing }) {
  const key = matchKey ?? normalizeText(name);
  if (!key) throw new Error('A correction needs a food name');
  const n = normalize(perServing);
  if (!(n.kcal > 0)) throw new Error('Calories must be above 0');
  return { matchKey: key, name, serving, perServing: n, updatedAt: Date.now() };
}

/** Fields for a FoodEntry from an estimate result (date and meal added by the caller). */
export function entryFieldsFromEstimate(est) {
  return {
    name: est.name,
    source: 'estimate',
    libraryItemId: est.libraryItemId,
    quantity: est.quantity,
    unit: est.unit,
    amountLabel: est.amountLabel,
    grams: null,
    nutrition: est.mid,
    isEstimate: true,
    estimate: {
      low: est.low, mid: est.mid, high: est.high,
      basis: est.basis, categoryKey: est.categoryKey, matchKey: est.matchKey,
      assumptions: est.assumptions, steps: est.steps, input: est.input,
    },
  };
}
