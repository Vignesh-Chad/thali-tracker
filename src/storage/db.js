/**
 * IndexedDB storage. All data stays in this browser, on this device.
 * Layout: see docs/DESIGN.md §3.7.
 */
import { openDB } from 'idb';

export const DB_NAME = 'thali-tracker';
export const DB_VERSION = 1;
export const STORES = ['entries', 'customFoods', 'libraryOverrides', 'favourites', 'corrections', 'targets'];

function upgrade(db) {
  if (!db.objectStoreNames.contains('entries')) {
    const s = db.createObjectStore('entries', { keyPath: 'id' });
    s.createIndex('date', 'date');
  }
  if (!db.objectStoreNames.contains('customFoods')) db.createObjectStore('customFoods', { keyPath: 'id' });
  if (!db.objectStoreNames.contains('libraryOverrides')) db.createObjectStore('libraryOverrides', { keyPath: 'id' });
  if (!db.objectStoreNames.contains('favourites')) db.createObjectStore('favourites', { keyPath: 'id' });
  if (!db.objectStoreNames.contains('corrections')) db.createObjectStore('corrections', { keyPath: 'matchKey' });
  if (!db.objectStoreNames.contains('targets')) db.createObjectStore('targets', { keyPath: 'effectiveFrom' });
}

/** Open the database. Pass a different name in tests. */
export function createStorage(name = DB_NAME) {
  const dbp = openDB(name, DB_VERSION, { upgrade });

  return {
    async entriesForDate(date) {
      return (await dbp).getAllFromIndex('entries', 'date', date);
    },
    /** Entries with from <= date <= to (inclusive ISO strings). */
    async entriesInRange(from, to) {
      return (await dbp).getAllFromIndex('entries', 'date', IDBKeyRange.bound(from, to));
    },
    async putEntry(entry) {
      await (await dbp).put('entries', entry);
      return entry;
    },
    async putEntries(entries) {
      const tx = (await dbp).transaction('entries', 'readwrite');
      await Promise.all([...entries.map((e) => tx.store.put(e)), tx.done]);
    },
    async deleteEntry(id) {
      await (await dbp).delete('entries', id);
    },

    // Generic helpers for the other stores.
    async getAll(store) {
      return (await dbp).getAll(store);
    },
    async put(store, value) {
      await (await dbp).put(store, value);
      return value;
    },
    async remove(store, key) {
      await (await dbp).delete(store, key);
    },
    async clear(store) {
      await (await dbp).clear(store);
    },
    /** Write many records across stores in ONE transaction (all or nothing). */
    async bulkWrite(dataByStore, { clearFirst = false } = {}) {
      const db = await dbp;
      const names = Object.keys(dataByStore);
      const tx = db.transaction(names, 'readwrite');
      const ops = [];
      for (const name of names) {
        const store = tx.objectStore(name);
        if (clearFirst) ops.push(store.clear());
        for (const rec of dataByStore[name]) ops.push(store.put(rec));
      }
      await Promise.all([...ops, tx.done]);
    },
    async close() {
      (await dbp).close();
    },
  };
}
