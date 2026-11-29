import { describe, it, expect } from 'vitest';
import { BUILT_IN_FOODS, CATEGORIES } from '../src/data/library.js';
import {
  mergeLibrary, diffOverride, searchLibrary, gramsFor, nutritionForGrams,
  entryFieldsFromLibrary, makeCustomFood, findPortion,
} from '../src/domain/library.js';
import { macroKcal } from '../src/domain/nutrition.js';

const byId = new Map(BUILT_IN_FOODS.map((f) => [f.id, f]));

describe('built-in library data', () => {
  it('has unique ids', () => {
    expect(new Set(BUILT_IN_FOODS.map((f) => f.id)).size).toBe(BUILT_IN_FOODS.length);
  });

  it.each(BUILT_IN_FOODS.map((f) => [f.id, f]))('%s is well-formed', (_id, f) => {
    expect(CATEGORIES[f.category]).toBeDefined();
    expect(f.portions.length).toBeGreaterThan(0);
    for (const p of f.portions) expect(p.grams).toBeGreaterThan(0);
    const def = f.portions.find((p) => p.key === f.defaultPortion);
    expect(def).toBeDefined();
    expect(f.per.grams).toBe(def.grams);
    for (const k of ['kcal', 'protein', 'carbs', 'fat']) expect(f.per[k]).toBeGreaterThanOrEqual(0);
  });

  // Catches typos: listed kcal should agree with 4/4/9 from the macros (within 10% or 5 kcal).
  it.each(BUILT_IN_FOODS.map((f) => [f.id, f]))('%s kcal matches its macros', (_id, f) => {
    const calc = macroKcal(f.per).total;
    expect(Math.abs(calc - f.per.kcal)).toBeLessThanOrEqual(Math.max(5, f.per.kcal * 0.1));
  });

  it('covers every food asked for', () => {
    const required = [
      'roti', 'phulka', 'paratha-plain', 'paratha-aloo', 'puri', 'naan', 'rice', 'dal-toor', 'dal-moong', 'dal-masoor',
      'dal-chana', 'rajma', 'chole', 'paneer-palak', 'paneer-butter-masala', 'sabzi-aloo', 'sabzi-bhindi', 'curd',
      'raita', 'idli', 'dosa-plain', 'dosa-masala', 'upma', 'poha', 'sambar', 'rasam', 'khichdi', 'biryani-veg',
      'biryani-chicken', 'chicken-curry', 'egg-bhurji', 'egg-boiled', 'sprouts', 'chai-milk-sugar', 'chai-milk',
      'chai-black-sugar', 'chai-black', 'lassi-sweet', 'buttermilk', 'banana', 'samosa', 'pakoda', 'laddoo-besan', 'jalebi',
    ];
    expect(required.filter((id) => !byId.has(id))).toEqual([]);
  });

  it('roti has small/medium/large and rice has katori and cup', () => {
    expect(byId.get('roti').portions.map((p) => p.key)).toEqual(['small', 'medium', 'large']);
    expect(byId.get('rice').portions.map((p) => p.key)).toEqual(expect.arrayContaining(['katori', 'cup']));
  });
});

describe('portion maths', () => {
  const roti = byId.get('roti'); // medium 40 g = 96 kcal
  it('scales by portion weight × quantity', () => {
    expect(gramsFor(roti, 'large', 2)).toBe(110);
    expect(nutritionForGrams(roti, 80).kcal).toBeCloseTo(192);
  });
  it('supports grams as a portion', () => {
    expect(gramsFor(roti, 'g', 60)).toBe(60);
  });
  it('treats zero or invalid quantity as 0 g', () => {
    expect(gramsFor(roti, 'medium', 0)).toBe(0);
    expect(gramsFor(roti, 'medium', 'abc')).toBe(0);
  });
  it('falls back to the default portion for an unknown key', () => {
    expect(findPortion(roti, 'nope').key).toBe('medium');
  });
  it('builds entry fields with rounded nutrition and a readable amount', () => {
    const f = entryFieldsFromLibrary(byId.get('rice'), { portionKey: 'katori', quantity: 1.5 });
    expect(f).toMatchObject({ libraryItemId: 'rice', unit: 'katori', quantity: 1.5, grams: 195, amountLabel: '1.5 katori' });
    expect(f.nutrition.kcal).toBe(267);
  });
  it('uses weighed grams when given instead of the portion weight', () => {
    const f = entryFieldsFromLibrary(roti, { portionKey: 'medium', quantity: 1, grams: 50 });
    expect(f.grams).toBe(50);
    expect(f.nutrition.kcal).toBe(120);
  });
});

describe('mergeLibrary and overrides', () => {
  const roti = byId.get('roti');
  it('applies only overridden fields and marks the item edited', () => {
    const merged = mergeLibrary(BUILT_IN_FOODS, [{ id: 'roti', per: { ...roti.per, kcal: 110 } }], []);
    const r = merged.find((i) => i.id === 'roti');
    expect(r.per.kcal).toBe(110);
    expect(r.name).toBe(roti.name);
    expect(r.edited).toBe(true);
  });
  it('ignores unknown fields in an override', () => {
    const merged = mergeLibrary(BUILT_IN_FOODS, [{ id: 'roti', builtIn: false, source: 'x' }]);
    expect(merged.find((i) => i.id === 'roti').builtIn).toBe(true);
  });
  it('appends custom foods as non-built-in', () => {
    const custom = makeCustomFood({ name: 'Ragi mudde', grams: 150, nutrition: { kcal: 160, protein: 3.5, carbs: 34, fat: 0.6 } });
    const merged = mergeLibrary(BUILT_IN_FOODS, [], [custom]);
    expect(merged.at(-1)).toMatchObject({ name: 'Ragi mudde', builtIn: false, per: { grams: 150, kcal: 160 } });
  });
  it('diffOverride stores only changed fields', () => {
    expect(diffOverride(roti, { ...roti, note: 'my note' })).toEqual({ id: 'roti', note: 'my note' });
    expect(diffOverride(roti, { ...roti })).toEqual({ id: 'roti' });
  });
  it('makeCustomFood requires a name and defaults weight to 100 g', () => {
    expect(() => makeCustomFood({ name: ' ' })).toThrow();
    expect(makeCustomFood({ name: 'X', nutrition: {} }).per.grams).toBe(100);
  });
});

describe('searchLibrary', () => {
  const ids = (q) => searchLibrary(BUILT_IN_FOODS, q).map((i) => i.id);
  it('ranks name-prefix matches first', () => {
    expect(ids('roti')[0]).toBe('roti');
  });
  it('finds foods by regional alias', () => {
    expect(ids('chapati')).toContain('roti');
    expect(ids('avalakki')).toContain('poha');
    expect(ids('togari')).toContain('dal-toor');
  });
  it('matches multiple words in any order, case-insensitively', () => {
    expect(ids('DAL moong')).toContain('dal-moong');
  });
  it('returns everything for an empty query and nothing for nonsense', () => {
    expect(ids('').length).toBe(BUILT_IN_FOODS.length);
    expect(ids('xyzzy')).toEqual([]);
  });
});

describe('review fixes', () => {
  it('searches and keys non-Latin names (Hindi / Kannada)', () => {
    const custom = makeCustomFood({ name: 'रागी मुद्दे', nutrition: { kcal: 160 }, grams: 150 });
    const kn = makeCustomFood({ name: 'ರಾಗಿ ಮುದ್ದೆ', nutrition: { kcal: 160 }, grams: 150 });
    const list = mergeLibrary(BUILT_IN_FOODS, [], [custom, kn]);
    expect(searchLibrary(list, 'रागी').map((i) => i.id)).toEqual([custom.id]);
    expect(searchLibrary(list, 'ರಾಗಿ').map((i) => i.id)).toEqual([kn.id]);
  });
  it('mergeLibrary skips broken custom foods and invalid overrides instead of crashing', () => {
    const merged = mergeLibrary(BUILT_IN_FOODS, [{ id: 'roti', portions: [] }], [{ id: 'bad', name: 'Bad' }]);
    expect(merged.find((i) => i.id === 'roti').portions).toHaveLength(3);
    expect(merged.find((i) => i.id === 'bad')).toBeUndefined();
  });
  it('labels a weighed amount with its grams', () => {
    const f = entryFieldsFromLibrary(byId.get('roti'), { portionKey: 'medium', quantity: 1, grams: 52 });
    expect(f.amountLabel).toBe('52 g (weighed)');
  });
});
