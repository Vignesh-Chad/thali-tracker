import { describe, it, expect } from 'vitest';
import { makeEntry, validateEntry, groupByMeal, defaultMealForHour } from '../src/domain/entries.js';
import { addDays, isValidISODate, toISODate, parseISODate } from '../src/lib/date.js';

const base = { date: '2026-11-29', mealType: 'lunch', name: 'Toor dal', nutrition: { kcal: 150 } };

describe('makeEntry', () => {
  it('fills defaults and normalises nutrition', () => {
    const e = makeEntry(base);
    expect(e.id).toMatch(/^e_/);
    expect(e.nutrition).toEqual({ kcal: 150, protein: 0, carbs: 0, fat: 0 });
    expect(e.isEstimate).toBe(false);
  });
  it('rejects a blank name, bad date or unknown meal', () => {
    expect(() => makeEntry({ ...base, name: '  ' })).toThrow(/name/);
    expect(() => makeEntry({ ...base, date: '2026-02-30' })).toThrow(/date/);
    expect(() => makeEntry({ ...base, mealType: 'brunch' })).toThrow(/meal/);
  });
  it('requires estimate details when marked as an estimate', () => {
    expect(validateEntry({ ...makeEntry(base), isEstimate: true, estimate: null })).toContain('estimate details missing');
  });
});

describe('groupByMeal', () => {
  it('groups in meal order and sorts by time logged', () => {
    const a = makeEntry({ ...base, mealType: 'dinner', createdAt: 2 });
    const b = makeEntry({ ...base, mealType: 'dinner', createdAt: 1 });
    const g = groupByMeal([a, b]);
    expect(Object.keys(g)).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
    expect(g.dinner.map((e) => e.createdAt)).toEqual([1, 2]);
  });
});

describe('defaultMealForHour', () => {
  it.each([
    [7, 'breakfast'], [10, 'breakfast'], [11, 'lunch'], [15, 'lunch'], [16, 'snack'], [19, 'dinner'], [23, 'dinner'],
  ])('hour %i → %s', (h, meal) => expect(defaultMealForHour(h)).toBe(meal));
});

describe('dates', () => {
  it('parses as local time and steps across month and year ends', () => {
    expect(toISODate(parseISODate('2026-11-29'))).toBe('2026-11-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });
  it('validates real calendar dates only', () => {
    expect(isValidISODate('2026-11-29')).toBe(true);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('29-11-2026')).toBe(false);
  });
});
