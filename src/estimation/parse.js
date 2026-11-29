/**
 * Pull a portion out of a free-text description, e.g.
 *   "2 katori paneer butter masala" → { count: 2, unit: 'katori', name: 'paneer butter masala' }
 *   "small plate of biryani"        → { size: 'small', count: 1, unit: 'plate', name: 'biryani' }
 *   "half plate pav bhaji"          → { count: 0.5, unit: 'plate', name: 'pav bhaji' }
 *   "3 samosas"                     → { count: 3, unit: 'piece', name: 'samosas' }
 * Anything not recognised is left in `name`.
 */
import { normalizeText } from '../domain/library.js';
import { SIZE_FACTORS } from './settings.js';

const NUMBER_WORDS = { half: 0.5, one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, quarter: 0.25 };
const UNIT_WORDS = {
  katori: 'katori', katoris: 'katori', katoras: 'katori', bowl: 'bowl', bowls: 'bowl',
  plate: 'plate', plates: 'plate', piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', nos: 'piece',
  cup: 'cup', cups: 'cup', glass: 'glass', glasses: 'glass', handful: 'handful', handfuls: 'handful',
  tumbler: 'cup', mug: 'cup',
};
const SIZE_WORDS = { small: 'small', little: 'small', medium: 'medium', regular: 'medium', normal: 'medium', large: 'large', big: 'large', full: 'large' };
const FILLER = new Set(['of', 'some', 'with']);

export function parseDescription(text) {
  // keep decimals and ½ before normalising
  const raw = String(text ?? '').replace(/½/g, ' 0.5 ').replace(/(\d)\s*\/\s*2\b/g, (_, d) => ` ${Number(d) / 2} `);
  const words = normalizeText(raw.replace(/(\d+)\.(\d+)/g, '$1d$2')).split(' ').filter(Boolean);
  const out = { count: null, unit: null, size: null };
  const rest = [];
  let i = 0;
  // Only look at the leading words for portion info, so "chicken 65" keeps its 65.
  let inLead = true;
  for (; i < words.length; i++) {
    const w = /^\d+d\d+$/.test(words[i]) ? words[i].replace('d', '.') : words[i];
    if (inLead && out.count == null && /^\d+(\.\d+)?$/.test(w)) out.count = Number(w);
    else if (inLead && out.count == null && w in NUMBER_WORDS && (words[i + 1] ?? '') !== '') out.count = NUMBER_WORDS[w];
    else if (inLead && out.unit == null && w in UNIT_WORDS) out.unit = UNIT_WORDS[w];
    else if (inLead && out.size == null && w in SIZE_WORDS) out.size = SIZE_WORDS[w];
    else if (inLead && FILLER.has(w) && rest.length === 0) continue;
    else {
      inLead = false;
      rest.push(w);
    }
  }
  // A number without a unit ("3 samosa") means pieces.
  if (out.count != null && !out.unit) out.unit = 'piece';
  if (out.unit && out.count == null) out.count = 1;
  return { ...out, name: rest.join(' ') };
}

/** The portion described in the text, in the estimator's input format (or null). */
export function portionFromParse(p) {
  // "small plate" = 0.7 plate (size factor applied to the count)
  if (p.count != null && p.unit) return { kind: 'count', count: Math.round(p.count * (p.size ? SIZE_FACTORS[p.size] : 1) * 100) / 100, unit: p.unit };
  if (p.size) return { kind: 'size', size: p.size };
  return null;
}
