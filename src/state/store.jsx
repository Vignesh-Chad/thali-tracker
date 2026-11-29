/**
 * App state: one context that wraps IndexedDB. Components call actions;
 * actions write to the DB first, then update React state.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createStorage } from '../storage/db.js';
import { today } from '../lib/date.js';
import { makeEntry } from '../domain/entries.js';
import { BUILT_IN_FOODS } from '../data/library.js';
import { mergeLibrary, diffOverride } from '../domain/library.js';
import { targetsFor, upsertVersion } from '../domain/targets.js';
import { isValidRecord } from '../storage/backup.js';

const StoreContext = createContext(null);

export function StoreProvider({ children, storage: injected }) {
  const [storage] = useState(() => injected ?? createStorage());
  const [date, setDate] = useState(today);
  // Entries are tagged with the date they were loaded for, so after switching days
  // we never show the previous day's food while the new day is loading.
  const [loaded, setLoaded] = useState({ date: null, list: [] });
  const entries = useMemo(() => (loaded.date === date ? loaded.list : []), [loaded, date]);
  const loading = loaded.date !== date;
  const setEntries = useCallback((fn) => setLoaded((l) => ({ ...l, list: fn(l.list) })), []);
  const [dayError, setDayError] = useState(null);
  const [metaError, setMetaError] = useState(null);
  const error = dayError ?? metaError;
  const [metaLoaded, setMetaLoaded] = useState(false);
  // Bumped when food is saved while a day is still loading, so the load re-runs
  // and can't overwrite the screen with a list read before the save.
  const [reloadTick, setReloadTick] = useState(0);
  const [overrides, setOverrides] = useState([]);
  const [customFoods, setCustomFoods] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [targetVersions, setTargetVersions] = useState([]);
  const [corrections, setCorrections] = useState([]);

  // Library edits, custom foods and favourites are small; load them once.
  useEffect(() => {
    Promise.all([
      storage.getAll('libraryOverrides'),
      storage.getAll('customFoods'),
      storage.getAll('favourites'),
      storage.getAll('targets'),
      storage.getAll('corrections'),
    ])
      .then(([o, c, f, tv, cr]) => {
        // Skip any record that is broken (e.g. edited by hand) instead of crashing the app.
        const ok = (store) => (rec) => isValidRecord(store, rec);
        setCorrections(cr.filter(ok('corrections')));
        setOverrides(o.filter(ok('libraryOverrides')));
        setCustomFoods(c.filter(ok('customFoods')));
        setFavourites(f.filter(ok('favourites')));
        setTargetVersions(tv.filter(ok('targets')));
        setMetaLoaded(true);
      })
      .catch(setMetaError);
  }, [storage]);

  const library = useMemo(() => mergeLibrary(BUILT_IN_FOODS, overrides, customFoods), [overrides, customFoods]);
  /** Your saved estimate corrections, keyed by food name. */
  const saveCorrection = useCallback(
    async (c) => {
      await storage.put('corrections', c);
      setCorrections((list) => [...list.filter((x) => x.matchKey !== c.matchKey), c]);
    },
    [storage],
  );
  const deleteCorrection = useCallback(
    async (matchKey) => {
      await storage.remove('corrections', matchKey);
      setCorrections((list) => list.filter((x) => x.matchKey !== matchKey));
    },
    [storage],
  );

  /** Targets in force on the selected date. */
  const targets = useMemo(() => targetsFor(date, targetVersions), [date, targetVersions]);

  /** Save new targets, effective from today. Earlier days keep their targets. */
  const saveTargets = useCallback(
    async (t) => {
      const from = today();
      const next = upsertVersion(targetVersions, from, t); // validates
      await storage.put('targets', next.find((v) => v.effectiveFrom === from));
      setTargetVersions(next);
    },
    [storage, targetVersions],
  );

  const libraryById = useMemo(() => new Map(library.map((i) => [i.id, i])), [library]);

  useEffect(() => {
    let cancelled = false;
    setDayError(null);
    storage
      .entriesForDate(date)
      .then((list) => !cancelled && setLoaded({ date, list }))
      .catch((e) => !cancelled && setDayError(e));
    return () => {
      cancelled = true;
    };
  }, [storage, date, reloadTick]);

  /** After a save: update the visible list, or re-load if the day is still loading. */
  const afterSave = useCallback(
    (made) => {
      const forDay = made.filter((e) => e.date === date);
      if (!forDay.length) return;
      if (loaded.date !== date) setReloadTick((t) => t + 1);
      else setLoaded((l) => (l.date === date ? { ...l, list: [...l.list, ...forDay] } : l));
    },
    [date, loaded.date],
  );

  const addEntry = useCallback(
    async (fields) => {
      const entry = makeEntry(fields);
      await storage.putEntry(entry);
      afterSave([entry]);
      return entry;
    },
    [storage, afterSave],
  );

  /** Add several entries in one go (combo, favourite). */
  const addEntries = useCallback(
    async (list) => {
      // Each entry gets its own increasing timestamp so they keep the order they were added in.
      const now = Date.now();
      const made = list.map((f, i) => makeEntry({ ...f, createdAt: now + i }));
      await storage.putEntries(made);
      afterSave(made);
      return made;
    },
    [storage, afterSave],
  );

  /** Save a library item. Built-ins store only the changed fields; custom foods store the whole item. */
  const saveFood = useCallback(
    async (item) => {
      const original = BUILT_IN_FOODS.find((b) => b.id === item.id);
      if (original) {
        const o = diffOverride(original, item);
        if (Object.keys(o).length === 1) {
          await storage.remove('libraryOverrides', item.id);
          setOverrides((list) => list.filter((x) => x.id !== item.id));
        } else {
          await storage.put('libraryOverrides', o);
          setOverrides((list) => [...list.filter((x) => x.id !== o.id), o]);
        }
      } else {
        const { edited, ...clean } = item;
        await storage.put('customFoods', { ...clean, builtIn: false });
        setCustomFoods((list) => [...list.filter((x) => x.id !== item.id), clean]);
      }
    },
    [storage],
  );

  const resetFood = useCallback(
    async (id) => {
      await storage.remove('libraryOverrides', id);
      setOverrides((list) => list.filter((x) => x.id !== id));
    },
    [storage],
  );

  const deleteCustomFood = useCallback(
    async (id) => {
      await storage.remove('customFoods', id);
      setCustomFoods((list) => list.filter((x) => x.id !== id));
    },
    [storage],
  );

  const saveFavourite = useCallback(
    async (fav) => {
      await storage.put('favourites', fav);
      setFavourites((list) => [...list.filter((x) => x.id !== fav.id), fav]);
    },
    [storage],
  );

  const deleteFavourite = useCallback(
    async (id) => {
      await storage.remove('favourites', id);
      setFavourites((list) => list.filter((x) => x.id !== id));
    },
    [storage],
  );

  const updateEntry = useCallback(
    async (entry) => {
      const next = makeEntry(entry); // re-validates
      await storage.putEntry(next);
      setEntries((list) =>
        next.date === date ? list.map((e) => (e.id === next.id ? next : e)) : list.filter((e) => e.id !== next.id),
      );
      return next;
    },
    [storage, date, setEntries],
  );

  const removeEntry = useCallback(
    async (id) => {
      await storage.deleteEntry(id);
      setEntries((list) => list.filter((e) => e.id !== id));
    },
    [storage, setEntries],
  );

  const value = useMemo(
    () => ({
      storage, date, setDate, entries, loading, error,
      addEntry, addEntries, updateEntry, removeEntry,
      library, libraryById, saveFood, resetFood, deleteCustomFood,
      favourites, saveFavourite, deleteFavourite,
      targets, targetVersions, saveTargets, metaLoaded,
      corrections, saveCorrection, deleteCorrection,
    }),
    [
      storage, date, entries, loading, error,
      addEntry, addEntries, updateEntry, removeEntry,
      library, libraryById, saveFood, resetFood, deleteCustomFood,
      favourites, saveFavourite, deleteFavourite,
      targets, targetVersions, saveTargets, metaLoaded,
      corrections, saveCorrection, deleteCorrection,
    ],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
