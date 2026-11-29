/**
 * JSON backup: export everything, validate a file, import it (replace or merge).
 * Format: { app: 'thali-tracker', schemaVersion: 1, exportedAt, data: { <store>: [...] } }
 */
import { STORES } from './db.js';
import { validateEntry } from '../domain/entries.js';
import { validateTargets } from '../domain/targets.js';
import { validateFood, mergeLibrary } from '../domain/library.js';
import { BUILT_IN_FOODS } from '../data/library.js';
import { MEAL_TYPES } from '../config.js';

const BUILT_IN_IDS = new Set(BUILT_IN_FOODS.map((f) => f.id));

/** Shape checks for the non-entry stores. Each returns a list of problems. */
const CHECK = {
  customFoods: (r) => [...validateFood(r), ...(BUILT_IN_IDS.has(r.id) ? ['id clashes with a built-in food'] : [])],
  libraryOverrides: (r) => {
    if (!BUILT_IN_IDS.has(r.id)) return ['refers to an unknown built-in food'];
    const merged = mergeLibrary(BUILT_IN_FOODS, [r]).find((f) => f.id === r.id);
    return merged.edited ? [] : ['edited values are invalid'];
  },
  favourites: (r) => {
    const e = [];
    if (typeof r.name !== 'string' || !r.name.trim()) e.push('missing name');
    if (!MEAL_TYPES.includes(r.mealType)) e.push('invalid meal type');
    if (!Array.isArray(r.items) || r.items.some((i) => !i || typeof i.name !== 'string' || !i.nutrition || typeof i.nutrition !== 'object'))
      e.push('items are invalid');
    return e;
  },
  corrections: (r) => {
    const e = [];
    if (typeof r.name !== 'string') e.push('missing name');
    if (!r.serving || !(r.serving.grams > 0) || typeof r.serving.unit !== 'string' || typeof r.serving.label !== 'string') e.push('serving is invalid');
    if (!r.perServing || !(r.perServing.kcal > 0)) e.push('calories are invalid');
    return e;
  },
  targets: (r) => validateTargets(r),
  entries: (r) => validateEntry(r),
};

/** True if a stored record has the shape the app needs (used on load to skip broken records). */
export const isValidRecord = (store, rec) => !!rec && typeof rec === 'object' && rec[KEY[store]] != null && CHECK[store](rec).length === 0;

export const APP_ID = 'thali-tracker';
export const SCHEMA_VERSION = 1;
const KEY = { entries: 'id', customFoods: 'id', libraryOverrides: 'id', favourites: 'id', corrections: 'matchKey', targets: 'effectiveFrom' };

export async function exportData(storage, now = new Date()) {
  const data = {};
  for (const s of STORES) data[s] = await storage.getAll(s);
  return { app: APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), data };
}

/** Returns a list of problems (empty if the backup can be imported). */
export function validateBackup(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return ['This is not a Thali Tracker backup file.'];
  if (b.app !== APP_ID) return ['This file was not exported from Thali Tracker.'];
  if (!Number.isInteger(b.schemaVersion) || b.schemaVersion < 1) return ['The backup has no valid version number.'];
  if (b.schemaVersion > SCHEMA_VERSION) return [`This backup is from a newer version (v${b.schemaVersion}) of the app.`];
  if (!b.data || typeof b.data !== 'object') return ['The backup has no data section.'];
  const errors = [];
  for (const s of STORES) {
    const list = b.data[s] ?? [];
    if (!Array.isArray(list)) {
      errors.push(`“${s}” should be a list.`);
      continue;
    }
    list.forEach((rec, i) => {
      if (!rec || typeof rec !== 'object' || rec[KEY[s]] == null || rec[KEY[s]] === '') errors.push(`${s} #${i + 1} has no ${KEY[s]}.`);
      else {
        const e = CHECK[s](rec);
        const what = s === 'entries' ? `Entry #${i + 1} (${rec.name ?? 'no name'}, ${rec.date ?? 'no date'})` : s === 'targets' ? `Targets from ${rec.effectiveFrom}` : `${s} #${i + 1} (${rec.name ?? rec[KEY[s]]})`;
        if (e.length) errors.push(`${what}: ${e.join(', ')}.`);
      }
    });
  }
  return errors.slice(0, 10); // enough to understand the problem
}

export function summarizeBackup(b) {
  return Object.fromEntries(STORES.map((s) => [s, (b.data?.[s] ?? []).length]));
}

/**
 * Import a validated backup.
 * mode 'replace': wipe everything first. 'merge': add, overwriting records with the same key.
 * Runs in one transaction, so a failure leaves your data unchanged.
 */
export async function importData(storage, backup, mode) {
  const errors = validateBackup(backup);
  if (errors.length) throw new Error(errors.join(' '));
  if (mode !== 'replace' && mode !== 'merge') throw new Error('Unknown import mode');
  const data = Object.fromEntries(STORES.map((s) => [s, backup.data[s] ?? []]));
  await storage.bulkWrite(data, { clearFirst: mode === 'replace' });
  return summarizeBackup(backup);
}

export function backupFileName(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `thali-tracker-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}
