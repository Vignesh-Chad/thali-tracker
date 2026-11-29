import { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { COMBO_DEFAULTS, buildComboEntries, comboTotal } from '../domain/combos.js';
import Stepper from './Stepper.jsx';
import NutritionLine from './NutritionLine.jsx';

const ROTI_IDS = ['roti', 'roti-ghee', 'phulka', 'paratha-plain'];

/** Dal + rice + roti (+ optional sabzi, curd) in one go. */
export default function ComboBuilder({ onAdd }) {
  const { library, libraryById } = useStore();
  const [c, setC] = useState(COMBO_DEFAULTS);
  const set = (k) => (v) => setC((prev) => ({ ...prev, [k]: v }));
  const dals = library.filter((i) => i.category === 'dal' || i.id === 'sambar');
  const sabzis = library.filter((i) => i.category === 'sabzi' || i.category === 'paneer');
  const parts = useMemo(() => buildComboEntries(c, libraryById), [c, libraryById]);
  const total = comboTotal(parts);
  const rotiItem = libraryById.get(c.rotiId);
  const [saving, setSaving] = useState(false);

  async function add() {
    setSaving(true);
    try {
      await onAdd(parts);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="combo">
      <div className="combo-row">
        <select aria-label="Roti type" value={c.rotiId} onChange={(e) => set('rotiId')(e.target.value)}>
          {ROTI_IDS.map((id) => libraryById.get(id)).filter(Boolean).map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <Stepper label="rotis" value={c.rotis} step={1} max={12} onChange={set('rotis')} />
      </div>
      {rotiItem?.portions.some((p) => p.key === 'medium') && (
        <div className="seg seg-3" role="radiogroup" aria-label="Roti size">
          {['small', 'medium', 'large'].map((s) => (
            <label key={s} className="seg-opt">
              <input type="radio" name="rotiSize" checked={c.rotiSize === s} onChange={() => set('rotiSize')(s)} />
              <span>{s[0].toUpperCase() + s.slice(1)}</span>
            </label>
          ))}
        </div>
      )}

      <div className="combo-row">
        <span className="combo-label">Rice (katori)</span>
        <Stepper label="rice katori" value={c.riceKatori} step={0.5} max={6} onChange={set('riceKatori')} />
      </div>

      <div className="combo-row">
        <select aria-label="Dal type" value={c.dalId} onChange={(e) => set('dalId')(e.target.value)}>
          {dals.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <Stepper label="dal katori" value={c.dalKatori} step={0.5} max={6} onChange={set('dalKatori')} />
      </div>

      <div className="combo-row">
        <select
          aria-label="Sabzi type"
          value={c.sabziId}
          onChange={(e) => setC((p) => ({ ...p, sabziId: e.target.value, sabziKatori: e.target.value ? Math.max(p.sabziKatori, 1) : 0 }))}
        >
          <option value="">No sabzi</option>
          {sabzis.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <Stepper label="sabzi katori" value={c.sabziKatori} step={0.5} max={6} onChange={set('sabziKatori')} />
      </div>

      <div className="combo-row">
        <span className="combo-label">Curd (katori)</span>
        <Stepper label="curd katori" value={c.curdKatori} step={0.5} max={4} onChange={set('curdKatori')} />
      </div>

      <div className="preview">
        <NutritionLine n={total} />
        <span className="hint">{parts.length} items</span>
      </div>
      <button type="button" className="btn btn-primary btn-block" onClick={add} disabled={saving || parts.length === 0}>
        Add thali
      </button>
    </div>
  );
}
