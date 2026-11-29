import { describe, it, expect } from 'vitest';
import { estimate, matchCategory, makeCorrection, entryFieldsFromEstimate, correctionKey, exactLibraryMatch } from '../src/estimation/estimator.js';
import { parseDescription } from '../src/estimation/parse.js';
import { CATEGORIES, FALLBACK_CATEGORY, categoryOptions } from '../src/estimation/categories.js';
import { SIZE_FACTORS, AMOUNT_FACTORS, UNIT_GRAMS } from '../src/estimation/settings.js';
import { BUILT_IN_FOODS } from '../src/data/library.js';
import { makeEntry } from '../src/domain/entries.js';
import { dayTotals } from '../src/domain/totals.js';

const ctx = { library: BUILT_IN_FOODS, corrections: [] };
const FIELDS = ['kcal', 'protein', 'carbs', 'fat'];

describe('category data', () => {
  it.each(Object.entries(CATEGORIES))('%s is well-formed', (_k, c) => {
    expect(c.kcal[0]).toBeGreaterThan(0);
    expect(c.kcal[0]).toBeLessThan(c.kcal[1]);
    expect(c.split.protein + c.split.carbs + c.split.fat).toBeCloseTo(1, 5);
    expect(c.portion.grams).toBeGreaterThan(0);
    expect(c.keywords.length).toBeGreaterThan(0);
    expect([1, 2, 3]).toContain(c.priority);
  });
  it('offers every category plus the fallback as a choice', () => {
    expect(categoryOptions()).toHaveLength(Object.keys(CATEGORIES).length + 1);
  });
});

describe('range invariant: low ≤ mid ≤ high', () => {
  const inputs = [
    { text: 'paneer butter masala' },
    { text: 'something odd' },
    { text: 'chicken 65', portion: { kind: 'size', size: 'large' }, amount: 'more', fatAdded: 'tbsp' },
    { text: 'rajma', portion: { kind: 'count', count: 2, unit: 'katori' }, amount: 'less' },
    { libraryItemId: 'roti', portion: { kind: 'size', size: 'small' }, fatAdded: 'tsp' },
    { text: 'samosa', portion: { kind: 'count', count: 3, unit: 'piece' } },
  ];
  it.each(inputs.map((i) => [JSON.stringify(i), i]))('%s', (_s, input) => {
    const e = estimate(input, ctx);
    for (const f of FIELDS) {
      expect(e.low[f]).toBeLessThanOrEqual(e.mid[f]);
      expect(e.mid[f]).toBeLessThanOrEqual(e.high[f]);
    }
    expect(e.low.kcal).toBeGreaterThan(0);
  });
});

describe('category matching', () => {
  it.each([
    ['paneer butter masala', 'paneer-gravy'], // ingredient (2) beats generic "masala" (1)
    ['paneer paratha', 'bread-rich'], // form (3) beats ingredient (2)
    ['chicken biryani', 'rice-mixed'],
    ['egg fried rice', 'rice-mixed'],
    ['chicken chettinad', 'meat-curry'],
    ['mixed veg curry', 'veg-gravy'],
    ['methi aloo', 'veg-dry'],
    ['onion pakodas', 'fried-snack'], // plural
    ['moong dal', 'dal'],
    ['kala chana', 'legume-gravy'], // multi-word keyword
    ['pav bhaji', 'chaat'],
    ['gajar halwa', 'sweet-pudding'],
    ['mango lassi', 'drink-sweet'],
    ['filter coffee', 'drink-milk-tea'],
    ['tomato rasam', 'soup-thin'],
  ])('“%s” → %s', (text, key) => expect(matchCategory(text)?.key).toBe(key));

  it('matches whole words only', () => {
    expect(matchCategory('dalia')?.key).toBe('breakfast-grain'); // not "dal"
    expect(matchCategory('xyz')).toBeNull();
  });
});

describe('basis and assumptions', () => {
  it('unknown food with a keyword: category basis, names the assumption and the word', () => {
    const e = estimate({ text: 'paneer lababdar' }, ctx);
    expect(e.basis).toBe('category');
    expect(e.categoryKey).toBe('paneer-gravy');
    expect(e.low.kcal).toBe(220);
    expect(e.high.kcal).toBe(360);
    expect(e.assumptions[0]).toMatch(/Paneer dish/);
    expect(e.assumptions[0]).toMatch(/“paneer”/);
  });

  it('nothing matches: generic fallback, says so', () => {
    const e = estimate({ text: 'grandma special' }, ctx);
    expect(e.categoryKey).toBe('generic');
    expect(e.low.kcal).toBe(FALLBACK_CATEGORY.kcal[0]);
    expect(e.assumptions[0]).toMatch(/No category matched/);
  });

  it('a category you pick overrides the keyword match', () => {
    const e = estimate({ text: 'grandma special', categoryKey: 'dal' }, ctx);
    expect(e.categoryKey).toBe('dal');
    expect(e.assumptions[0]).toMatch(/you chose/);
  });

  it('exact library name or alias uses the library value ±15%', () => {
    const e = estimate({ text: 'rajma' }, ctx); // library: 180 kcal per katori
    expect(e.basis).toBe('library');
    expect(e.libraryItemId).toBe('rajma');
    expect(e.mid.kcal).toBe(180);
    expect(e.low.kcal).toBe(153);
    expect(e.high.kcal).toBe(207);
    expect(estimate({ text: 'avalakki' }, ctx).libraryItemId).toBe('poha');
  });

  it('a saved correction beats library and category, with a ±10% band', () => {
    const corr = makeCorrection({
      name: 'Paneer lababdar',
      serving: { unit: 'katori', label: '1 katori', grams: 150 },
      perServing: { kcal: 400, protein: 15, carbs: 10, fat: 33 },
    });
    const e = estimate({ text: '2 katori paneer lababdar' }, { ...ctx, corrections: [corr] });
    expect(e.basis).toBe('correction');
    expect(e.mid.kcal).toBe(800);
    expect(e.low.kcal).toBe(720);
    expect(e.high.kcal).toBe(880);
    expect(e.assumptions[0]).toMatch(/your saved value/);
  });

  it('correction key ignores portion words', () => {
    expect(correctionKey('2 katori Paneer Lababdar')).toBe('paneer lababdar');
    expect(correctionKey('small plate of biryani')).toBe('biryani');
  });

  it('library matching is exact, never fuzzy', () => {
    expect(exactLibraryMatch(BUILT_IN_FOODS, 'chicken 65')).toBeNull();
    expect(exactLibraryMatch(BUILT_IN_FOODS, 'Toor Dal')?.id).toBe('dal-toor');
  });
});

describe('controls and their effect', () => {
  const base = { text: 'paneer lababdar' }; // 220–360 per katori
  it('extra oil/ghee adds exactly 45 kcal per tsp and 135 per tbsp to low, mid and high', () => {
    const none = estimate(base, ctx);
    const tsp = estimate({ ...base, fatAdded: 'tsp' }, ctx);
    const tbsp = estimate({ ...base, fatAdded: 'tbsp' }, ctx);
    for (const k of ['low', 'mid', 'high']) {
      expect(tsp[k].kcal - none[k].kcal).toBe(45);
      expect(tbsp[k].kcal - none[k].kcal).toBe(135);
      expect(tbsp[k].fat - none[k].fat).toBeCloseTo(15, 1);
    }
  });

  it('size multipliers apply to the category range', () => {
    const l = estimate({ ...base, portion: { kind: 'size', size: 'large' } }, ctx);
    expect(l.low.kcal).toBe(Math.round(220 * SIZE_FACTORS.large));
    expect(l.high.kcal).toBe(Math.round(360 * SIZE_FACTORS.large));
  });

  it('library foods use their own size weights (large roti 55 g vs medium 40 g)', () => {
    const e = estimate({ libraryItemId: 'roti', portion: { kind: 'size', size: 'large' } }, ctx);
    expect(e.mid.kcal).toBe(Math.round((96 * 55) / 40));
  });

  it('counts multiply, and other units convert by weight', () => {
    expect(estimate({ ...base, portion: { kind: 'count', count: 2, unit: 'katori' } }, ctx).low.kcal).toBe(440);
    const plate = estimate({ ...base, portion: { kind: 'count', count: 1, unit: 'plate' } }, ctx);
    expect(plate.low.kcal).toBe(Math.round((220 * UNIT_GRAMS.plate) / UNIT_GRAMS.katori));
  });

  it('amount less/more scales the portion', () => {
    expect(estimate({ ...base, amount: 'less' }, ctx).high.kcal).toBe(Math.round(360 * AMOUNT_FACTORS.less));
    expect(estimate({ ...base, amount: 'more' }, ctx).high.kcal).toBe(Math.round(360 * AMOUNT_FACTORS.more));
  });

  it('records one step per control, ending at the final range', () => {
    const e = estimate({ ...base, portion: { kind: 'count', count: 2, unit: 'katori' }, amount: 'more', fatAdded: 'tsp' }, ctx);
    expect(e.steps.map((s) => s.key)).toEqual(['base', 'portion', 'amount', 'fat']);
    expect(e.steps.at(-1).kcal).toEqual([e.low.kcal, e.high.kcal]);
    expect(e.steps[3].label).toMatch(/\+45 kcal/);
  });

  it('a zero count gives zero food but keeps added fat', () => {
    const e = estimate({ ...base, portion: { kind: 'count', count: 0, unit: 'katori' }, fatAdded: 'tsp' }, ctx);
    expect(e.low.kcal).toBe(45);
  });

  it('ignores unknown control values', () => {
    const e = estimate({ ...base, amount: 'tons', fatAdded: 'bucket' }, ctx);
    expect(e.input).toMatchObject({ amount: 'normal', fatAdded: 'none' });
  });
});

describe('parseDescription', () => {
  it.each([
    ['2 katori paneer butter masala', { count: 2, unit: 'katori', name: 'paneer butter masala' }],
    ['small plate of biryani', { size: 'small', count: 1, unit: 'plate', name: 'biryani' }],
    ['half plate pav bhaji', { count: 0.5, unit: 'plate', name: 'pav bhaji' }],
    ['1.5 cups chai', { count: 1.5, unit: 'cup', name: 'chai' }],
    ['3 samosas', { count: 3, unit: 'piece', name: 'samosas' }],
    ['chicken 65', { count: null, unit: null, name: 'chicken 65' }],
    ['', { count: null, unit: null, name: '' }],
  ])('“%s”', (text, expected) => expect(parseDescription(text)).toMatchObject(expected));
});

describe('portion from the description', () => {
  it('uses "2 katori" from the text when no portion is picked', () => {
    expect(estimate({ text: '2 katori paneer lababdar' }, ctx).low.kcal).toBe(440);
  });
  it('"small plate" applies the size factor to the count', () => {
    const e = estimate({ text: 'small plate of veg biryani masala special' }, ctx);
    expect(e.quantity).toBe(SIZE_FACTORS.small);
  });
  it('a portion picked in the controls wins over the text', () => {
    const e = estimate({ text: '2 katori paneer lababdar', portion: { kind: 'count', count: 1, unit: 'katori' } }, ctx);
    expect(e.low.kcal).toBe(220);
  });
});

describe('corrections and entries', () => {
  it('makeCorrection validates', () => {
    expect(() => makeCorrection({ name: '', perServing: { kcal: 100 }, serving: {} })).toThrow();
    expect(() => makeCorrection({ name: 'x', perServing: { kcal: 0 }, serving: {} })).toThrow();
  });

  it('turns into a valid, clearly-labelled estimated entry that feeds the day totals', () => {
    const est = estimate({ text: '2 katori paneer lababdar', fatAdded: 'tsp' }, ctx);
    const entry = makeEntry({ ...entryFieldsFromEstimate(est), date: '2026-11-29', mealType: 'dinner' });
    expect(entry.isEstimate).toBe(true);
    expect(entry.amountLabel).toBe('≈ 2 katori');
    expect(entry.nutrition).toEqual(est.mid);
    const t = dayTotals([entry, makeEntry({ date: '2026-11-29', mealType: 'lunch', name: 'Roti', nutrition: { kcal: 100 } })]);
    expect(t.estimated.kcal).toBe(est.mid.kcal);
    expect(t.range.low.kcal).toBe(est.low.kcal + 100);
    expect(t.range.high.kcal).toBe(est.high.kcal + 100);
  });
});

describe('review fixes', () => {
  it('a count unit the dish has no weight for is read and labelled as its own unit', () => {
    const e = estimate({ text: 'paneer lababdar', portion: { kind: 'count', count: 3, unit: 'piece' } }, ctx);
    expect(e.unit).toBe('katori');
    expect(e.amountLabel).toBe('≈ 3 katori');
    expect(e.low.kcal).toBe(660);
  });
  it('corrections work for non-Latin names', () => {
    expect(correctionKey('2 katori रागी मुद्दे')).toBe('रागी मुद्दे');
  });
});
