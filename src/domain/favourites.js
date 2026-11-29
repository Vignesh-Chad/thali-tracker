/** Favourite meals: save a meal's items, log them again later with one tap. */
import { newId } from '../lib/id.js';

const TEMPLATE_DROP = ['id', 'date', 'createdAt', 'mealType'];

export function makeFavourite(name, mealType, entries) {
  if (!String(name ?? '').trim()) throw new Error('Name is required');
  if (!entries.length) throw new Error('A favourite needs at least one food');
  return {
    id: newId('fav'),
    name: String(name).trim(),
    mealType,
    items: entries.map((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !TEMPLATE_DROP.includes(k)))),
  };
}

/** Entry fields to log a favourite into a date + meal. */
export function favouriteToEntries(fav, date, mealType) {
  const now = Date.now();
  return fav.items.map((item, i) => ({ ...item, date, mealType, createdAt: now + i, source: item.source }));
}
