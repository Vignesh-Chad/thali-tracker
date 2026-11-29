import { useState } from 'react';
import MealPicker from './MealPicker.jsx';
import { fmtKcal } from '../lib/format.js';
import { macroKcal } from '../domain/nutrition.js';

export const UNITS = ['piece', 'katori', 'cup', 'plate', 'glass', 'bowl', 'handful', 'tbsp', 'tsp', 'g', 'ml'];

const toStr = (v) => (v == null || v === 0 ? '' : String(v));

/**
 * Enter a food by hand: name, amount, kcal and macros.
 * Used both for new entries and for editing an existing one.
 */
export default function ManualEntryForm({ initial, meal, hideMeal = false, allowSaveAsFood = false, onSubmit, onDelete, submitLabel = 'Add' }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [mealType, setMealType] = useState(initial?.mealType ?? meal);
  const [quantity, setQuantity] = useState(toStr(initial?.quantity));
  const [unit, setUnit] = useState(initial?.unit ?? 'piece');
  const [kcal, setKcal] = useState(toStr(initial?.nutrition?.kcal));
  const [protein, setProtein] = useState(toStr(initial?.nutrition?.protein));
  const [carbs, setCarbs] = useState(toStr(initial?.nutrition?.carbs));
  const [fat, setFat] = useState(toStr(initial?.nutrition?.fat));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveAsFood, setSaveAsFood] = useState(false);
  // While you haven't typed in the nutrition boxes, changing the amount of an
  // existing entry rescales its nutrition (2 roti → 3 roti = ×1.5).
  const [nutriTouched, setNutriTouched] = useState(false);
  const r1 = (v) => String(Math.round(v * 10) / 10);

  function changeQuantity(v) {
    setQuantity(v);
    const base = Number(initial?.quantity);
    const next = Number(v);
    if (!nutriTouched && base > 0 && next > 0 && initial?.nutrition) {
      const k = next / base;
      setKcal(String(Math.round(initial.nutrition.kcal * k)));
      setProtein(r1(initial.nutrition.protein * k));
      setCarbs(r1(initial.nutrition.carbs * k));
      setFat(r1(initial.nutrition.fat * k));
    }
  }
  const nutri = (setter) => (e) => {
    setNutriTouched(true);
    setter(e.target.value);
  };

  const num = (s) => (s === '' ? 0 : Number(s));
  const fromMacros = macroKcal({ protein: num(protein), carbs: num(carbs), fat: num(fat) }).total;
  const nums = [quantity, kcal, protein, carbs, fat];
  const badNumber = nums.some((s) => s !== '' && !(Number(s) >= 0));

  const sameAmount = initial != null && Number(quantity) === Number(initial.quantity) && unit === initial.unit;

  function gramsAfterEdit() {
    if (quantity === '') return null;
    if (unit === 'g' || unit === 'ml') return Number(quantity); // 1 ml ≈ 1 g for most drinks and curries
    if (sameAmount) return initial?.grams ?? null;
    const base = Number(initial?.quantity);
    if (initial?.grams && base > 0 && unit === initial.unit) return Math.round((initial.grams * Number(quantity)) / base);
    return null;
  }

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError('Give the food a name.');
    if (badNumber) return setError('Numbers must be zero or more.');
    if (kcal === '' && fromMacros === 0) return setError('Enter calories, or the macros so calories can be worked out.');
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        ...(initial ?? {}),
        name: name.trim(),
        mealType: hideMeal ? meal : mealType,
        quantity: quantity === '' ? null : Number(quantity),
        unit: quantity === '' ? null : unit,
        grams: gramsAfterEdit(),
        // The original label ("2 pieces (medium)") is only kept if the amount is unchanged.
        amountLabel: sameAmount ? (initial?.amountLabel ?? null) : null,
        source: initial?.source ?? 'manual',
        nutrition: {
          kcal: kcal === '' ? Math.round(fromMacros) : Number(kcal),
          protein: num(protein),
          carbs: num(carbs),
          fat: num(fat),
        },
      }, { saveAsFood });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Food</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Methi thepla" autoComplete="off" />
      </label>

      {!hideMeal && <MealPicker value={mealType} onChange={setMealType} name="edit-meal" />}

      <div className="row-2">
        <label className="field">
          <span>Amount (optional)</span>
          <input inputMode="decimal" value={quantity} onChange={(e) => changeQuantity(e.target.value)} placeholder="1" />
        </label>
        <label className="field">
          <span>Unit</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value)}>
            {[...new Set([...UNITS, ...(initial?.unit ? [initial.unit] : [])])].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="row-4">
        <label className="field">
          <span>kcal</span>
          <input inputMode="decimal" value={kcal} onChange={nutri(setKcal)} placeholder={fromMacros ? fmtKcal(fromMacros) : '0'} />
        </label>
        <label className="field">
          <span>Protein g</span>
          <input inputMode="decimal" value={protein} onChange={nutri(setProtein)} placeholder="0" />
        </label>
        <label className="field">
          <span>Carbs g</span>
          <input inputMode="decimal" value={carbs} onChange={nutri(setCarbs)} placeholder="0" />
        </label>
        <label className="field">
          <span>Fat g</span>
          <input inputMode="decimal" value={fat} onChange={nutri(setFat)} placeholder="0" />
        </label>
      </div>
      {fromMacros > 0 && (
        <p className="hint">
          Macros add up to {fmtKcal(fromMacros)} kcal{kcal === '' ? ', which will be used as calories.' : '.'}
        </p>
      )}

      {allowSaveAsFood && (
        <label className="check">
          <input type="checkbox" checked={saveAsFood} onChange={(e) => setSaveAsFood(e.target.checked)} />
          <span>Save to my foods for reuse</span>
        </label>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        {onDelete && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            Delete
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
