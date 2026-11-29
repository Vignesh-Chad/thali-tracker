import { useState } from 'react';
import { CATEGORIES } from '../data/library.js';
import { makeCustomFood } from '../domain/library.js';
import { macroKcal } from '../domain/nutrition.js';
import { fmtKcal } from '../lib/format.js';
import { UNITS } from './ManualEntryForm.jsx';

const str = (v) => (v == null ? '' : String(v));

/**
 * Edit a library food (built-in or custom), or create a new custom food (item = null).
 * Nutrition is entered for the DEFAULT portion. Changing that portion's weight
 * keeps the density, so the nutrition scales with it ("my roti is 50 g, not 40 g").
 */
export default function FoodEditor({ item, onSave, onReset, onDelete }) {
  const isNew = !item;
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState(item?.category ?? 'extra');
  const [aliases, setAliases] = useState((item?.aliases ?? []).join(', '));
  const [note, setNote] = useState(item?.note ?? '');
  const [portions, setPortions] = useState(
    item?.portions.map((p) => ({ ...p, grams: str(p.grams) })) ?? [{ key: 'serving', label: '1 piece', unit: 'piece', grams: '100' }],
  );
  const [defaultPortion, setDefaultPortion] = useState(item?.defaultPortion ?? 'serving');
  const [n, setN] = useState({
    kcal: str(item?.per.kcal),
    protein: str(item?.per.protein),
    carbs: str(item?.per.carbs),
    fat: str(item?.per.fat),
  });
  const [error, setError] = useState(null);

  const def = portions.find((p) => p.key === defaultPortion) ?? portions[0];
  const num = (s) => (s === '' ? 0 : Number(s));
  const fromMacros = macroKcal({ protein: num(n.protein), carbs: num(n.carbs), fat: num(n.fat) }).total;

  function setPortionField(key, field, value) {
    if (field === 'grams' && key === def.key) {
      // keep density: rescale nutrition to the new default weight
      const oldG = Number(def.grams);
      const newG = Number(value);
      if (oldG > 0 && newG > 0) {
        const k = newG / oldG;
        const r = (v) => (v === '' ? '' : String(Math.round(Number(v) * k * 10) / 10));
        setN((prev) => ({ kcal: prev.kcal === '' ? '' : String(Math.round(Number(prev.kcal) * k)), protein: r(prev.protein), carbs: r(prev.carbs), fat: r(prev.fat) }));
      }
    }
    setPortions((list) => list.map((p) => (p.key === key ? { ...p, [field]: value } : p)));
  }

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError('Name is required.');
    const cleanPortions = portions.map((p) => ({ ...p, label: p.label.trim() || p.key, grams: Number(p.grams) }));
    if (cleanPortions.some((p) => !(p.grams > 0))) return setError('Every portion needs a weight above 0 g.');
    if ([n.kcal, n.protein, n.carbs, n.fat].some((v) => v !== '' && !(Number(v) >= 0))) return setError('Nutrition must be zero or more.');
    const nutrition = { kcal: n.kcal === '' ? Math.round(fromMacros) : Number(n.kcal), protein: num(n.protein), carbs: num(n.carbs), fat: num(n.fat) };
    const aliasList = aliases.split(',').map((a) => a.trim()).filter(Boolean);
    const d = cleanPortions.find((p) => p.key === defaultPortion) ?? cleanPortions[0];

    if (isNew) {
      onSave(makeCustomFood({ name, category, servingLabel: d.label, unit: d.unit, grams: d.grams, nutrition, aliases: aliasList, note }));
    } else {
      onSave({ ...item, name: name.trim(), category, aliases: aliasList, note, portions: cleanPortions, defaultPortion: d.key, per: { grams: d.grams, ...nutrition } });
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ragi mudde" />
      </label>
      <div className="row-2">
        <label className="field">
          <span>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.entries(CATEGORIES).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Other names (comma-separated)</span>
          <input value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="mudde, ragi ball" />
        </label>
      </div>

      <fieldset className="field">
        <legend>Portions</legend>
        <div className="portion-edit">
          {portions.map((p) => (
            <div key={p.key} className="portion-edit-row">
              <label className="radio-inline" title="Default portion">
                <input type="radio" name="defaultPortion" checked={def.key === p.key} onChange={() => setDefaultPortion(p.key)} aria-label={`Default: ${p.label}`} />
              </label>
              <input aria-label="Portion label" value={p.label} onChange={(e) => setPortionField(p.key, 'label', e.target.value)} />
              {isNew && (
                <select aria-label="Unit" value={p.unit} onChange={(e) => setPortionField(p.key, 'unit', e.target.value)}>
                  {UNITS.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              )}
              <span className="with-suffix">
                <input aria-label={`${p.label} weight in grams`} inputMode="decimal" value={p.grams} onChange={(e) => setPortionField(p.key, 'grams', e.target.value)} />
                <small>g</small>
              </span>
            </div>
          ))}
        </div>
        <p className="hint">The dot marks the default portion. The nutrition below is for that portion.</p>
      </fieldset>

      <fieldset className="field">
        <legend>
          Nutrition per {def.label.toLowerCase()} ({def.grams || '?'} g)
        </legend>
        <div className="row-4">
          {[
            ['kcal', 'kcal'],
            ['protein', 'Protein g'],
            ['carbs', 'Carbs g'],
            ['fat', 'Fat g'],
          ].map(([k, label]) => (
            <label key={k} className="field">
              <span>{label}</span>
              <input inputMode="decimal" value={n[k]} placeholder={k === 'kcal' && fromMacros ? fmtKcal(fromMacros) : '0'} onChange={(e) => setN((prev) => ({ ...prev, [k]: e.target.value }))} />
            </label>
          ))}
        </div>
        {fromMacros > 0 && <p className="hint">Macros add up to {fmtKcal(fromMacros)} kcal.</p>}
      </fieldset>

      <label className="field">
        <span>Note</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Recipe, oil used, brand…" />
      </label>
      {item && <p className="hint">Source: {item.source}{item.edited ? ' · edited by you' : ''}</p>}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        {onReset && (
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            Reset to default
          </button>
        )}
        {onDelete && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            Delete
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          {isNew ? 'Add food' : 'Save'}
        </button>
      </div>
    </form>
  );
}
