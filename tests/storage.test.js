import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createStorage } from '../src/storage/db.js';
import { makeEntry } from '../src/domain/entries.js';

let storage;
let n = 0;
beforeEach(() => {
  storage = createStorage(`test-${n++}`);
});

const entry = (date, name = 'Roti') => makeEntry({ date, mealType: 'lunch', name, nutrition: { kcal: 100 } });

describe('storage', () => {
  it('saves and reads entries by date', async () => {
    await storage.putEntry(entry('2026-11-29'));
    await storage.putEntry(entry('2026-11-28'));
    expect(await storage.entriesForDate('2026-11-29')).toHaveLength(1);
  });
  it('reads an inclusive date range', async () => {
    await storage.putEntries(['2026-11-22', '2026-11-23', '2026-11-29', '2026-11-30'].map((d) => entry(d)));
    const list = await storage.entriesInRange('2026-11-23', '2026-11-29');
    expect(list.map((e) => e.date).sort()).toEqual(['2026-11-23', '2026-11-29']);
  });
  it('updates in place and deletes', async () => {
    const e = await storage.putEntry(entry('2026-11-29'));
    await storage.putEntry({ ...e, name: 'Phulka' });
    expect((await storage.entriesForDate('2026-11-29'))[0].name).toBe('Phulka');
    await storage.deleteEntry(e.id);
    expect(await storage.entriesForDate('2026-11-29')).toHaveLength(0);
  });
});
