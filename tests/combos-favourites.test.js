import { describe, it, expect } from 'vitest';
import { BUILT_IN_FOODS } from '../src/data/library.js';
import { buildComboEntries, comboTotal, COMBO_DEFAULTS } from '../src/domain/combos.js';
import { makeFavourite, favouriteToEntries } from '../src/domain/favourites.js';
import { makeEntry } from '../src/domain/entries.js';

describe('dal-rice-roti combo', () => {
  it('builds one entry per non-zero part', () => {
    const parts = buildComboEntries({ ...COMBO_DEFAULTS, rotis: 3, riceKatori: 1, dalKatori: 1 }, BUILT_IN_FOODS);
    expect(parts.map((p) => p.libraryItemId)).toEqual(['roti', 'rice', 'dal-toor']);
    expect(parts[0]).toMatchObject({ quantity: 3, grams: 120, source: 'combo' });
  });
  it('totals: 2 medium roti + 1 katori rice + 1 katori toor dal', () => {
    const total = comboTotal(buildComboEntries(COMBO_DEFAULTS, BUILT_IN_FOODS));
    expect(total.kcal).toBe(96 * 2 + 178 + 140);
  });
  it('skips zero parts and adds sabzi and curd when chosen', () => {
    const parts = buildComboEntries(
      { ...COMBO_DEFAULTS, rotis: 0, riceKatori: 0, sabziId: 'sabzi-bhindi', sabziKatori: 0.5, curdKatori: 1 },
      BUILT_IN_FOODS,
    );
    expect(parts.map((p) => p.libraryItemId)).toEqual(['dal-toor', 'sabzi-bhindi', 'curd']);
  });
  it('falls back to the default portion when the roti size does not exist (paratha has sizes; naan does not)', () => {
    const parts = buildComboEntries({ ...COMBO_DEFAULTS, rotiId: 'naan', riceKatori: 0, dalKatori: 0 }, BUILT_IN_FOODS);
    expect(parts[0]).toMatchObject({ libraryItemId: 'naan', portionKey: 'piece', quantity: 2 });
  });
});

describe('favourites', () => {
  const e1 = makeEntry({ date: '2026-11-28', mealType: 'breakfast', name: 'Idli', nutrition: { kcal: 57 }, quantity: 3 });
  it('stores templates without id/date/meal', () => {
    const fav = makeFavourite('My usual breakfast', 'breakfast', [e1]);
    expect(fav.items[0]).not.toHaveProperty('id');
    expect(fav.items[0]).not.toHaveProperty('date');
    expect(fav.items[0]).toMatchObject({ name: 'Idli', quantity: 3 });
  });
  it('logs into a new date and meal as valid, distinct entries', () => {
    const fav = makeFavourite('Usual', 'breakfast', [e1, e1]);
    const made = favouriteToEntries(fav, '2026-11-29', 'snack').map(makeEntry);
    expect(made.every((e) => e.date === '2026-11-29' && e.mealType === 'snack')).toBe(true);
    expect(new Set(made.map((e) => e.id)).size).toBe(2);
  });
  it('requires a name and at least one item', () => {
    expect(() => makeFavourite('', 'lunch', [e1])).toThrow();
    expect(() => makeFavourite('X', 'lunch', [])).toThrow();
  });
});
