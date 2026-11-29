import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createStorage } from '../src/storage/db.js';
import { exportData, importData, validateBackup, summarizeBackup, backupFileName } from '../src/storage/backup.js';
import { makeEntry } from '../src/domain/entries.js';

let n = 0;
let a;
let b;
const entry = (date, name) => makeEntry({ date, mealType: 'lunch', name, nutrition: { kcal: 100 } });

beforeEach(async () => {
  a = createStorage(`bk-a-${n}`);
  b = createStorage(`bk-b-${n++}`);
  await a.putEntry(entry('2026-11-28', 'Roti'));
  await a.put('favourites', { id: 'fav1', name: 'Usual', mealType: 'breakfast', items: [] });
  await a.put('corrections', { matchKey: 'thepla', name: 'Thepla', serving: { unit: 'piece', label: '1 piece', grams: 35 }, perServing: { kcal: 130, protein: 3, carbs: 16, fat: 6 } });
  await a.put('targets', { effectiveFrom: '2026-11-01', calories: 1800, calorieTolerancePct: 10, proteinMin: 100, proteinMax: 150 });
});

describe('backup round trip', () => {
  it('export → import (replace) reproduces every store', async () => {
    const backup = await exportData(a, new Date('2026-11-29T10:00:00Z'));
    expect(backup).toMatchObject({ app: 'thali-tracker', schemaVersion: 1, exportedAt: '2026-11-29T10:00:00.000Z' });
    expect(validateBackup(backup)).toEqual([]);
    await b.putEntry(entry('2026-11-20', 'Old stuff'));
    await importData(b, backup, 'replace');
    expect(await b.getAll('entries')).toEqual(await a.getAll('entries'));
    expect(await b.getAll('corrections')).toEqual(await a.getAll('corrections'));
    expect(await b.getAll('targets')).toHaveLength(1);
  });

  it('merge keeps existing records and overwrites same keys', async () => {
    const backup = await exportData(a);
    const existing = await b.putEntry(entry('2026-11-20', 'Keep me'));
    await b.put('favourites', { id: 'fav1', name: 'Old name', mealType: 'lunch', items: [] });
    await importData(b, backup, 'merge');
    const names = (await b.getAll('entries')).map((x) => x.name).sort();
    expect(names).toEqual(['Keep me', 'Roti']);
    expect((await b.getAll('favourites'))[0].name).toBe('Usual');
    expect(existing.id).toBeDefined();
  });

  it('summarizes counts per store', async () => {
    expect(summarizeBackup(await exportData(a))).toMatchObject({ entries: 1, favourites: 1, corrections: 1, targets: 1, customFoods: 0 });
  });
});

describe('validateBackup', () => {
  const good = { app: 'thali-tracker', schemaVersion: 1, data: { entries: [] } };
  it.each([
    [null, /not a Thali Tracker/],
    [[], /not a Thali Tracker/],
    [{ app: 'other', schemaVersion: 1, data: {} }, /not exported from Thali Tracker/],
    [{ ...good, schemaVersion: 99 }, /newer version/],
    [{ ...good, schemaVersion: '1' }, /version/],
    [{ ...good, data: null }, /no data/],
    [{ ...good, data: { entries: {} } }, /should be a list/],
    [{ ...good, data: { entries: [{ id: 'x', date: '2026-13-01', mealType: 'lunch', name: 'A', nutrition: {} }] } }, /invalid date/],
    [{ ...good, data: { corrections: [{ name: 'no key' }] } }, /no matchKey/],
    [{ ...good, data: { targets: [{ effectiveFrom: '2026-01-01', calories: 1900, calorieTolerancePct: 10, proteinMin: 200, proteinMax: 100 }] } }, /minimum/],
  ])('rejects bad input %#', (input, msg) => {
    expect(validateBackup(input).join(' ')).toMatch(msg);
  });

  it('accepts missing stores (treated as empty)', () => {
    expect(validateBackup(good)).toEqual([]);
  });

  it('importData refuses an invalid file and leaves data untouched', async () => {
    await expect(importData(a, { app: 'nope' }, 'replace')).rejects.toThrow();
    expect(await a.getAll('entries')).toHaveLength(1);
  });

  it('names the file with the date', () => {
    expect(backupFileName(new Date(2026, 10, 9))).toBe('thali-tracker-backup-2026-11-09.json');
  });
});

describe('backup shape checks (a bad file must never be able to break the app)', () => {
  const wrap = (data) => ({ app: 'thali-tracker', schemaVersion: 1, data });
  const food = { id: 'food_x', name: 'Ragi mudde', category: 'extra', portions: [{ key: 'serving', label: '1 ball', unit: 'piece', grams: 150 }], defaultPortion: 'serving', per: { grams: 150, kcal: 160, protein: 3.5, carbs: 34, fat: 0.6 } };
  it('accepts a valid custom food', () => {
    expect(validateBackup(wrap({ customFoods: [food] }))).toEqual([]);
  });
  it.each([
    ['custom food without portions', { customFoods: [{ ...food, portions: undefined }] }, /no portions/],
    ['custom food with negative kcal', { customFoods: [{ ...food, per: { ...food.per, kcal: -5 } }] }, /nutrition/],
    ['custom food reusing a built-in id', { customFoods: [{ ...food, id: 'roti' }] }, /clashes/],
    ['override for an unknown food', { libraryOverrides: [{ id: 'nope', note: 'x' }] }, /unknown built-in/],
    ['override with broken portions', { libraryOverrides: [{ id: 'roti', portions: [] }] }, /invalid/],
    ['favourite with bad items', { favourites: [{ id: 'f', name: 'X', mealType: 'lunch', items: [null] }] }, /items/],
    ['correction without serving', { corrections: [{ matchKey: 'x', name: 'X', perServing: { kcal: 100 } }] }, /serving/],
  ])('rejects %s', (_n, data, msg) => {
    expect(validateBackup(wrap(data)).join(' ')).toMatch(msg);
  });
});

describe('isValidRecord', () => {
  it('filters broken stored records', async () => {
    const { isValidRecord } = await import('../src/storage/backup.js');
    expect(isValidRecord('favourites', { id: 'f', name: 'X', mealType: 'lunch', items: 5 })).toBe(false);
    expect(isValidRecord('favourites', { id: 'f', name: 'X', mealType: 'lunch', items: [] })).toBe(true);
    expect(isValidRecord('targets', { effectiveFrom: '2026-01-01', calories: 1900, calorieTolerancePct: 10, proteinMin: 100, proteinMax: 150 })).toBe(true);
    expect(isValidRecord('corrections', null)).toBe(false);
  });
});
