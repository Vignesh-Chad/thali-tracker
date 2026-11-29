/**
 * Dal–rice–roti quick add: turn counts into several library entries at once.
 */
import { entryFieldsFromLibrary } from './library.js';
import { sum } from './nutrition.js';

export const COMBO_DEFAULTS = {
  rotiId: 'roti',
  rotiSize: 'medium',
  rotis: 2,
  riceKatori: 1,
  dalId: 'dal-toor',
  dalKatori: 1,
  sabziId: '',
  sabziKatori: 0,
  curdKatori: 0,
};

/**
 * @param {typeof COMBO_DEFAULTS} combo
 * @param {Map<string, object>|object[]} library
 * @returns {object[]} entry field objects (no date/meal)
 */
export function buildComboEntries(combo, library) {
  const byId = library instanceof Map ? library : new Map(library.map((i) => [i.id, i]));
  const parts = [];
  const add = (id, portionKey, qty) => {
    const item = byId.get(id);
    if (!item || !(qty > 0)) return;
    const portion = item.portions.some((p) => p.key === portionKey) ? portionKey : item.defaultPortion;
    parts.push({ ...entryFieldsFromLibrary(item, { portionKey: portion, quantity: qty }), source: 'combo' });
  };
  add(combo.rotiId, combo.rotiSize, combo.rotis);
  add('rice', 'katori', combo.riceKatori);
  add(combo.dalId, 'katori', combo.dalKatori);
  if (combo.sabziId) add(combo.sabziId, 'katori', combo.sabziKatori);
  add('curd', 'katori', combo.curdKatori);
  return parts;
}

export const comboTotal = (parts) => sum(parts.map((p) => p.nutrition));
